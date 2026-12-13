// Minimal Chrome DevTools Protocol client and server/JPEG helpers using Node 22 standard library only.

import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export interface CdpClient {
  send(method: string, params?: Record<string, unknown>): Promise<Record<string, unknown>>;
  on(method: string, handler: (params: Record<string, unknown>) => void): void;
  off(method: string, handler: (params: Record<string, unknown>) => void): void;
  close(): Promise<void>;
}

export interface ServerHandle {
  port: number;
  close(): Promise<void>;
}

export function resolveChromePath(): string {
  const candidates = [
    process.env.CHROME_PATH,
    '/opt/meta-chromium/chrome',
    '/usr/local/bin/chromium',
  ].filter((v): v is string => Boolean(v));
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(
    `Chrome binary not found. Checked CHROME_PATH, /opt/meta-chromium/chrome, and /usr/local/bin/chromium.`,
  );
}

export async function startStaticServer(repoDir: string, port = 8137): Promise<ServerHandle> {
  const servePath = resolve(repoDir, 'serve.ts');
  const child = spawn(process.execPath, [servePath, '--port', String(port)], {
    cwd: repoDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const expected = `is on http://localhost:${port}`;
  let stdout = '';
  let stderr = '';

  await new Promise<void>((resolveReady, rejectReady) => {
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      rejectReady(new Error(`Timed out waiting for serve.ts on port ${port}.\nstdout: ${stdout}\nstderr: ${stderr}`));
    }, 10000);

    child.stdout?.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
      if (stdout.includes(expected)) {
        clearTimeout(timer);
        resolveReady();
      }
    });
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });
    child.on('exit', (code) => {
      clearTimeout(timer);
      rejectReady(new Error(`serve.ts exited early with code ${code}.\nstdout: ${stdout}\nstderr: ${stderr}`));
    });
  });

  return {
    port,
    async close() {
      if (child.exitCode !== null || child.killed) return;
      child.kill('SIGTERM');
      await new Promise<void>((done) => {
        const force = setTimeout(() => {
          child.kill('SIGKILL');
          done();
        }, 2000);
        child.once('exit', () => {
          clearTimeout(force);
          done();
        });
      });
    },
  };
}

async function pollJson<T>(url: string, timeoutMs: number): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  let lastErr: unknown = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        return (await res.json()) as T;
      }
    } catch (err) {
      lastErr = err;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out polling ${url}: ${String(lastErr)}`);
}

export async function launchCdpBrowser(debugPort = 9334): Promise<CdpClient> {
  const chromePath = resolveChromePath();
  const userDataDir = mkdtempSync(join(tmpdir(), 'wrenwater-chrome-'));
  const args = [
    '--headless=new',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1280,800',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--mute-audio',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-timer-throttling',
  ];
  if (typeof process.getuid === 'function' && process.getuid() === 0) {
    args.push('--no-sandbox');
  }
  args.push('about:blank');

  const chrome: ChildProcess = spawn(chromePath, args, {
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let chromeStderr = '';
  chrome.stderr?.on('data', (chunk: Buffer) => {
    if (chromeStderr.length < 4096) chromeStderr += chunk.toString('utf8');
  });

  let ws: WebSocket | null = null;
  const cleanupDir = () => {
    try {
      rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // Best-effort cleanup of temp profile
    }
  };

  try {
    await pollJson(`http://127.0.0.1:${debugPort}/json/version`, 15000);
    let pageTarget: { type: string; webSocketDebuggerUrl?: string } | undefined;
    const targetDeadline = Date.now() + 8000;
    while (Date.now() < targetDeadline) {
      const targets = await pollJson<Array<{ type: string; webSocketDebuggerUrl?: string }>>(
        `http://127.0.0.1:${debugPort}/json/list`,
        5000,
      );
      pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (pageTarget?.webSocketDebuggerUrl) break;
      await new Promise((r) => setTimeout(r, 120));
    }
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error(`No page target found in Chrome /json/list. stderr: ${chromeStderr}`);
    }

    ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise<void>((resolveOpen, rejectOpen) => {
      const timer = setTimeout(() => rejectOpen(new Error('WebSocket connect timeout')), 5000);
      ws!.addEventListener('open', () => {
        clearTimeout(timer);
        resolveOpen();
      }, { once: true });
      ws!.addEventListener('error', (ev) => {
        clearTimeout(timer);
        rejectOpen(new Error(`WebSocket error: ${String(ev)}`));
      }, { once: true });
    });
  } catch (err) {
    chrome.kill('SIGKILL');
    cleanupDir();
    throw err;
  }

  let nextId = 1;
  const pending = new Map<number, { resolve: (v: Record<string, unknown>) => void; reject: (e: Error) => void }>();
  const listeners = new Map<string, Set<(params: Record<string, unknown>) => void>>();

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(String(event.data)) as {
      id?: number;
      method?: string;
      params?: Record<string, unknown>;
      result?: Record<string, unknown>;
      error?: { message?: string; code?: number };
    };
    if (typeof msg.id === 'number') {
      const entry = pending.get(msg.id);
      if (entry) {
        pending.delete(msg.id);
        if (msg.error) {
          entry.reject(new Error(`CDP error ${msg.error.code ?? ''}: ${msg.error.message ?? 'unknown'}`));
        } else {
          entry.resolve(msg.result ?? {});
        }
      }
      return;
    }
    if (msg.method) {
      const handlers = listeners.get(msg.method);
      if (handlers) {
        for (const fn of handlers) {
          fn(msg.params ?? {});
        }
      }
    }
  });

  ws.addEventListener('close', () => {
    for (const entry of pending.values()) {
      entry.reject(new Error('CDP WebSocket closed'));
    }
    pending.clear();
  });

  const client: CdpClient = {
    send(method, params = {}) {
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        return Promise.reject(new Error(`CDP socket not open for ${method}`));
      }
      const id = nextId++;
      return new Promise((resolveCmd, rejectCmd) => {
        pending.set(id, { resolve: resolveCmd, reject: rejectCmd });
        ws!.send(JSON.stringify({ id, method, params }));
      });
    },
    on(method, handler) {
      let set = listeners.get(method);
      if (!set) {
        set = new Set();
        listeners.set(method, set);
      }
      set.add(handler);
    },
    off(method, handler) {
      listeners.get(method)?.delete(handler);
    },
    async close() {
      try {
        if (ws && ws.readyState === WebSocket.OPEN) {
          await Promise.race([
            client.send('Browser.close'),
            new Promise((r) => setTimeout(r, 1500)),
          ]);
        }
      } catch {
        // Ignore close failure if browser already exited
      }
      try {
        ws?.close();
      } catch {
        // Ignore
      }
      if (chrome.exitCode === null && !chrome.killed) {
        chrome.kill('SIGTERM');
        await new Promise<void>((done) => {
          const timer = setTimeout(() => {
            chrome.kill('SIGKILL');
            done();
          }, 1500);
          chrome.once('exit', () => {
            clearTimeout(timer);
            done();
          });
        });
      }
      cleanupDir();
    },
  };

  return client;
}

export function readJpegDimensions(buf: Buffer): { width: number; height: number } {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new Error('Buffer is not a valid JPEG (missing SOI marker)');
  }
  let offset = 2;
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff) {
      throw new Error(`Invalid JPEG marker alignment at offset ${offset}`);
    }
    while (offset < buf.length && buf[offset] === 0xff) {
      offset++;
    }
    if (offset >= buf.length) break;
    const marker = buf[offset];
    offset++;

    if (marker === 0xd9 || marker === 0xda) break; // EOI or SOS
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue; // standalone markers
    if (offset + 2 > buf.length) break;

    const segLen = buf.readUInt16BE(offset);
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (offset + 7 > buf.length) break;
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return { width, height };
    }
    offset += segLen;
  }
  throw new Error('JPEG SOF0/SOF1/SOF2 marker not found');
}
