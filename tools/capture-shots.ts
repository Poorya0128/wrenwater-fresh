// Headless Chrome screenshot capture tool and judge contact-sheet builder (§8.2).

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchCdpBrowser, readJpegDimensions, startStaticServer, type CdpClient } from './cdp-client.ts';

interface ShotSpec {
  name: string;
  query: string;
}

interface CaptureResult {
  name: string;
  quality: number;
  bytes: number;
  width: number;
  height: number;
}

const repoDir = resolve(fileURLToPath(new URL('..', import.meta.url)));

function parseArgs(argv: string[]): {
  url: string | null;
  outFile: string | null;
  port: number;
  debugPort: number;
} {
  let url: string | null = null;
  let outFile: string | null = null;
  let port = 8137;
  let debugPort = 9334;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--url') url = argv[++i] ?? '';
    else if (arg === '--out') outFile = argv[++i] ?? null;
    else if (arg === '--port') port = Number(argv[++i] ?? 8137);
    else if (arg === '--debug-port') debugPort = Number(argv[++i] ?? 9334);
  }
  return { url, outFile, port, debugPort };
}

async function waitForLoad(cdp: CdpClient, navigateUrl: string): Promise<void> {
  let resolved = false;
  await new Promise<void>((resolveLoad, rejectLoad) => {
    const timer = setTimeout(() => {
      cdp.off('Page.loadEventFired', onLoad);
      if (!resolved) rejectLoad(new Error(`Timed out waiting for Page.loadEventFired on ${navigateUrl}`));
    }, 15000);
    const onLoad = () => {
      resolved = true;
      clearTimeout(timer);
      cdp.off('Page.loadEventFired', onLoad);
      resolveLoad();
    };
    cdp.on('Page.loadEventFired', onLoad);
    cdp.send('Page.navigate', { url: navigateUrl }).catch((err) => {
      clearTimeout(timer);
      cdp.off('Page.loadEventFired', onLoad);
      rejectLoad(err);
    });
  });
}

async function waitForSceneReady(cdp: CdpClient, isPhotoScene: boolean): Promise<void> {
  if (!isPhotoScene) {
    await new Promise((r) => setTimeout(r, 2500));
    await new Promise((r) => setTimeout(r, 300));
    return;
  }
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    const res = await cdp.send('Runtime.evaluate', {
      expression: 'document.documentElement.dataset.photoReady',
      returnByValue: true,
    });
    const val = (res.result as { value?: unknown } | undefined)?.value;
    if (val === 'yes') {
      await new Promise((r) => setTimeout(r, 300));
      return;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Timed out waiting for document.documentElement.dataset.photoReady === "yes"');
}

async function captureUnderCap(
  cdp: CdpClient,
  targetPath: string,
  name: string,
): Promise<CaptureResult> {
  let chosenBuf: Buffer | null = null;
  let chosenQuality = 90;

  for (let q = 90; q >= 50; q -= 5) {
    const res = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: q,
      captureBeyondViewport: false,
    });
    const b64 = String(res.data ?? '');
    const buf = Buffer.from(b64, 'base64');
    chosenBuf = buf;
    chosenQuality = q;
    if (buf.length <= 225000) break;
  }

  if (!chosenBuf) {
    throw new Error(`Failed to capture screenshot for ${name}`);
  }
  if (chosenBuf.length > 235000) {
    throw new Error(
      `Screenshot ${name} is ${chosenBuf.length} bytes even at quality 50 (limit 235,000 bytes)`,
    );
  }
  const dims = readJpegDimensions(chosenBuf);
  if (dims.width !== 1280 || dims.height !== 800) {
    throw new Error(`Screenshot ${name} is ${dims.width}x${dims.height}, expected 1280x800`);
  }

  mkdirSync(dirname(targetPath), { recursive: true });
  writeFileSync(targetPath, chosenBuf);
  return {
    name,
    quality: chosenQuality,
    bytes: chosenBuf.length,
    width: dims.width,
    height: dims.height,
  };
}

function buildJudgeSheetHtml(shots: ShotSpec[]): string {
  const cover = shots[0];
  const rest = shots.slice(1, 4);
  const coverSrc = pathToFileURL(join(repoDir, 'screenshots', cover.name)).href;
  const restImgs = rest
    .map((s) => {
      const src = pathToFileURL(join(repoDir, 'screenshots', s.name)).href;
      return `<div class="small"><img src="${src}" alt="${s.name}"></div>`;
    })
    .join('\n      ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 768px; height: 640px; background: #FFFFFF; overflow: hidden; }
    .cover { width: 768px; height: 480px; display: flex; align-items: center; justify-content: center; background: #FFFFFF; }
    .cover img { max-width: 768px; max-height: 480px; display: block; }
    .row { width: 768px; height: 160px; display: flex; align-items: center; justify-content: center; background: #FFFFFF; }
    .small { width: 256px; height: 160px; display: flex; align-items: center; justify-content: center; }
    .small img { max-width: 256px; max-height: 160px; display: block; }
  </style>
</head>
<body>
  <div class="cover"><img src="${coverSrc}" alt="${cover.name}"></div>
  <div class="row">
      ${restImgs}
  </div>
</body>
</html>`;
}

async function run(): Promise<void> {
  const { url, outFile, port, debugPort } = parseArgs(process.argv.slice(2));
  const singleMode = url !== null;
  if (singleMode && !outFile) {
    throw new Error('--out <file> is required when --url is provided');
  }

  const server = await startStaticServer(repoDir, port);
  const cdp = await launchCdpBrowser(debugPort);
  const errors: string[] = [];

  cdp.on('Runtime.consoleAPICalled', (params) => {
    if (params.type === 'error') {
      errors.push(`console.error: ${JSON.stringify(params.args ?? [])}`);
    }
  });
  cdp.on('Runtime.exceptionThrown', (params) => {
    errors.push(`exception: ${JSON.stringify(params.exceptionDetails ?? {})}`);
  });

  try {
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });

    if (singleMode) {
      const normalized = url === '' ? '' : url.startsWith('?') || url.startsWith('/') ? url : `?${url}`;
      const targetUrl = `http://127.0.0.1:${port}/${normalized.startsWith('/') ? normalized.slice(1) : normalized}`;
      await waitForLoad(cdp, targetUrl);
      await waitForSceneReady(cdp, normalized.includes('photo='));
      const result = await captureUnderCap(cdp, resolve(outFile!), outFile!);
      console.log(`${result.name} | q=${result.quality} | ${result.bytes} bytes | ${result.width}x${result.height}`);
    } else {
      const shots = JSON.parse(readFileSync(join(repoDir, 'shots.json'), 'utf8')) as ShotSpec[];
      const results: CaptureResult[] = [];
      for (const shot of shots) {
        const query = shot.query.startsWith('?') ? shot.query : `?${shot.query}`;
        const targetUrl = `http://127.0.0.1:${port}/${query}`;
        await waitForLoad(cdp, targetUrl);
        await waitForSceneReady(cdp, query.includes('photo='));
        const res = await captureUnderCap(cdp, join(repoDir, 'screenshots', shot.name), shot.name);
        results.push(res);
      }

      const totalBytes = results.reduce((acc, r) => acc + r.bytes, 0);
      console.log('File                 | Quality | Bytes   | Size');
      console.log('---------------------+---------+---------+----------');
      for (const r of results) {
        console.log(`${r.name.padEnd(20)} | ${String(r.quality).padStart(7)} | ${String(r.bytes).padStart(7)} | ${r.width}x${r.height}`);
      }
      console.log(`Total bytes: ${totalBytes}`);

      if (totalBytes > 900000) {
        throw new Error(`Total screenshot bytes (${totalBytes}) exceeds 900,000 limit`);
      }

      const outDir = join(repoDir, 'out');
      mkdirSync(outDir, { recursive: true });
      const sheetHtmlPath = join(outDir, 'judge-sheet.html');
      const sheetJpgPath = join(outDir, 'judge-sheet.jpg');
      writeFileSync(sheetHtmlPath, buildJudgeSheetHtml(shots), 'utf8');

      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: 768,
        height: 640,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await waitForLoad(cdp, pathToFileURL(sheetHtmlPath).href);
      await new Promise((r) => setTimeout(r, 300));
      const sheetRes = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 90,
        captureBeyondViewport: false,
      });
      writeFileSync(sheetJpgPath, Buffer.from(String(sheetRes.data ?? ''), 'base64'));
      console.log(`Judge sheet written to ${sheetJpgPath}`);
    }

    if (errors.length > 0) {
      throw new Error(`Browser console/runtime errors during capture:\n${errors.join('\n')}`);
    }
  } finally {
    await cdp.close();
    await server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
