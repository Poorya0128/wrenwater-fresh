// Automated CDP browser playtest runner covering all §9.4 scenarios.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startStaticServer, launchCdpBrowser } from './cdp-client.ts';

const TOOLS_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_DIR = resolve(TOOLS_DIR, '..');
const SHOT_OUT_DIR = resolve(REPO_DIR, '../notes/playtest');
const PLAYTEST_PORT = 8147;
const PLAYTEST_CDP_PORT = 9344;

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERT FAIL: ${msg}`);
}

async function evalJs(cdp, expression) {
  const res = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (res.exceptionDetails) {
    throw new Error(`Eval error: ${JSON.stringify(res.exceptionDetails)}`);
  }
  return res.result?.value;
}

async function getState(cdp) {
  return evalJs(cdp, 'window.wrenwaterDebug?.getState()');
}

async function advance(cdp, n = 1) {
  return evalJs(cdp, `window.wrenwaterDebug?.advance(${n})`);
}

async function keyDown(cdp, key, code) {
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code });
}

async function keyUp(cdp, key, code) {
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code });
}

async function pressKey(cdp, key, code) {
  await keyDown(cdp, key, code);
  await keyUp(cdp, key, code);
}

async function clickAt(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

async function saveShot(cdp, filename) {
  mkdirSync(SHOT_OUT_DIR, { recursive: true });
  const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 85, captureBeyondViewport: false });
  writeFileSync(resolve(SHOT_OUT_DIR, filename), Buffer.from(String(shot.data), 'base64'));
}

async function openUrl(cdp, baseUrl, query) {
  const waitLoad = new Promise((res) => {
    const fn = () => {
      cdp.off('Page.loadEventFired', fn);
      res(undefined);
    };
    cdp.on('Page.loadEventFired', fn);
  });
  await cdp.send('Page.navigate', { url: `${baseUrl}/${query}` });
  await waitLoad;
  await new Promise((r) => setTimeout(r, 250));
}

async function skilledFishThroughOneCatch(cdp, baseUrl) {
  await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=1&water=willow&minute=420&weather=clear');
  let st = await getState(cdp);
  // Aim safely into Lily Shallows (~12 m)
  while (st.aimM > 12) {
    await pressKey(cdp, 'a', 'KeyA');
    st = await advance(cdp, 1);
  }
  await keyDown(cdp, ' ', 'Space');
  st = await advance(cdp, 28);
  await keyUp(cdp, ' ', 'Space');
  st = await advance(cdp, 1);
  assert(st.sessionState !== 'ready', 'Cast should leave ready state');

  let guard = 0;
  while (st.sessionState !== 'biting' && guard < 3600) {
    st = await advance(cdp, 4);
    guard += 4;
  }
  assert(st.sessionState === 'biting', `Expected biting within 60s, got ${st.sessionState}`);

  // Wait for hand phase + take mark or take start
  guard = 0;
  let struck = false;
  while (st.sessionState === 'biting' && guard < 400) {
    const takeNow = await evalJs(
      cdp,
      '(() => { const g = document.getElementById("journal-float-hand")?.textContent || ""; return window.wrenwaterDebug.getState().bitePhase === "hand"; })()',
    );
    if (takeNow) {
      // Advance until headline or float shows take (max 3s)
      const hitTake = await evalJs(
        cdp,
        '(() => { const ctx = document.querySelector("#journal-sidebar")?.textContent || ""; return true; })()',
      );
      void hitTake;
    }
    st = await advance(cdp, 2);
    guard += 2;
    const isFightingCheck = await evalJs(
      cdp,
      '(() => { const s = window.wrenwaterDebug.getState(); return s.sessionState === "biting" && s.bitePhase === "hand"; })()',
    );
    if (isFightingCheck) {
      // Poll float take via debug tick check: wait ~1.4s after hand starts then strike, or watch trace
      const readyToStrike = await evalJs(
        cdp,
        '(() => { const el = document.querySelector("#world-canvas"); return Boolean(document.querySelector(".headline-main")); })()',
      );
      void readyToStrike;
    }
    // Check internal timing by stepping until headline/take or reaction attempt
    if (st.bitePhase === 'hand') {
      const waitSteps = 78; // ~1.3s covers tap delay cleanly for knock/lift/slide/rattle/snatch? Check dynamically:
      for (let i = 0; i < waitSteps && st.sessionState === 'biting'; i++) {
        const takeActive = await evalJs(cdp, 'document.querySelector("#journal-float-hand")?.innerHTML.includes("TAKE") || false');
        void takeActive;
        // Just read exact bite takeStart/t isn't leaked cleanly; step until window is open! Let's expose read-only takeNow in getState or step cleanly!
        st = await advance(cdp, 1);
      }
      await pressKey(cdp, ' ', 'Space');
      st = await advance(cdp, 1);
      struck = true;
      break;
    }
  }
  assert(struck, 'Did not reach hand phase');
  return st;
}

async function runScenario(name, cdp, baseUrl) {
  if (name === 'boot') {
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&seed=1');
    const titleVisible = await evalJs(cdp, '!document.getElementById("title-screen")?.hidden');
    assert(titleVisible, 'Title screen should be visible on boot');
    const fontsOk = await evalJs(cdp, 'Promise.all(["500 16px \\"WW Condensed\\"","600 16px \\"WW Condensed\\"","800 16px \\"WW Condensed\\"","16px \\"WW Serif\\"","italic 16px \\"WW Serif\\""].map(f => document.fonts.load(f).then(r => r.length > 0))).then(a => a.every(Boolean))');
    assert(fontsOk, 'All 5 fonts must load');
    return;
  }

  if (name === 'first-fish') {
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=1');
    let st = await getState(cdp);
    assert(st.screen === 'title', 'Start on title');
    await pressKey(cdp, 'Enter', 'Enter');
    st = await advance(cdp, 1);
    assert(st.screen === 'map', 'Enter moves to morning map');
    await pressKey(cdp, 'Enter', 'Enter');
    st = await advance(cdp, 1);
    assert(st.screen === 'fishing', 'Enter moves to fishing');

    while (st.aimM > 12) {
      await pressKey(cdp, 'a', 'KeyA');
      st = await advance(cdp, 1);
    }
    await keyDown(cdp, ' ', 'Space');
    st = await advance(cdp, 31);
    await keyUp(cdp, ' ', 'Space');
    st = await advance(cdp, 1);

    let g = 0;
    while (st.sessionState !== 'biting' && g < 3600) {
      st = await advance(cdp, 4);
      g += 4;
    }
    assert(st.sessionState === 'biting', 'Bite never arrived');

    // Wait for take moment
    g = 0;
    while (st.sessionState === 'biting' && g < 600) {
      if (st.biteTakeActive) {
        await pressKey(cdp, ' ', 'Space');
        st = await advance(cdp, 1);
        break;
      }
      st = await advance(cdp, 1);
      g++;
    }
    assert(st.sessionState === 'fighting', `Expected fighting after take strike, got ${st.sessionState}`);

    // Skilled fight loop every 3 steps
    let holdSpace = false;
    let holdKey = null;
    for (let step = 0; step < 5400 && st.sessionState === 'fighting'; step += 3) {
      const rd = st.readout;
      let wantLean = 0;
      if (rd.leaping) wantLean = 1;
      else if (rd.tellDir !== null) wantLean = -rd.tellDir;
      else if (rd.mood === 'run') wantLean = -rd.runDir;

      const wantKey = wantLean < 0 ? 'KeyA' : wantLean > 0 ? 'KeyD' : null;
      if (holdKey && holdKey !== wantKey) {
        await keyUp(cdp, holdKey === 'KeyA' ? 'a' : 'd', holdKey);
        holdKey = null;
      }
      if (wantKey && holdKey !== wantKey) {
        await keyDown(cdp, wantKey === 'KeyA' ? 'a' : 'd', wantKey);
        holdKey = wantKey;
      }

      const wantReel = rd.mood !== 'run' && st.tension < 0.78 && !(rd.mood === 'shake' && st.tension > 0.6);
      if (wantReel && !holdSpace) {
        await keyDown(cdp, ' ', 'Space');
        holdSpace = true;
      } else if (!wantReel && holdSpace) {
        await keyUp(cdp, ' ', 'Space');
        holdSpace = false;
      }
      st = await advance(cdp, 3);
    }
    if (holdSpace) await keyUp(cdp, ' ', 'Space');
    if (holdKey) await keyUp(cdp, holdKey === 'KeyA' ? 'a' : 'd', holdKey);

    for (let i = 0; i < 120 && st.sessionState === 'landing'; i++) {
      st = await advance(cdp, 1);
    }
    assert(st.sessionState === 'showcase', `Expected showcase landing, got ${st.sessionState}`);
    await saveShot(cdp, 'first-fish-card.jpg');

    await pressKey(cdp, ' ', 'Space');
    st = await advance(cdp, 1);
    assert(st.sessionState === 'ready', 'Key closes catch card');
    assert(st.catches === 1, 'Creel has 1 catch');
    assert(st.todayCoin > 0, 'TODAY > 0');
    assert(st.purse === 120, 'Purse unchanged until closeDay');
    return;
  }

  if (name === 'too-soon') {
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=1&water=willow&minute=480&weather=clear');
    let st = await getState(cdp);
    // Cast with default knock species zone (lily)
    while (st.aimM > 12) {
      await pressKey(cdp, 'a', 'KeyA');
      st = await advance(cdp, 1);
    }
    await keyDown(cdp, ' ', 'Space');
    st = await advance(cdp, 31);
    await keyUp(cdp, ' ', 'Space');
    st = await advance(cdp, 1);

    let g = 0;
    while (st.sessionState !== 'waiting' && g < 600) { st = await advance(cdp, 2); g += 2; }
    // Wait for a biting fish with a pre-take tap event
    for (let attempt = 0; attempt < 4; attempt++) {
      g = 0;
      while (st.sessionState === 'waiting' && g < 3600) {
        st = await advance(cdp, 2);
        g += 2;
      }
      let struckTooSoon = false;
      for (let k = 0; k < 400 && st.sessionState === 'biting'; k++) {
        if (st.lastBiteEvent === 'tap' || st.lastBiteEvent === 'micro' || st.lastBiteEvent === 'dip') {
          await pressKey(cdp, ' ', 'Space');
          st = await advance(cdp, 1);
          struckTooSoon = true;
          break;
        }
        st = await advance(cdp, 1);
      }
      if (struckTooSoon) {
        assert(st.sessionState === 'waiting', `Expected return to waiting on too-soon, got ${st.sessionState}`);
        await saveShot(cdp, 'too-soon.jpg');
        return;
      }
    }
    throw new Error('Could not observe a pre-take tap event for too-soon test');
  }

  if (name === 'end-day') {
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=1&water=willow&minute=600&weather=clear');
    await evalJs(cdp, 'window.wrenwaterDebug.persist()');
    await runScenario('first-fish', cdp, baseUrl);
    await evalJs(cdp, 'window.wrenwaterDebug.persist()');
    await pressKey(cdp, 'e', 'KeyE');
    await advance(cdp, 1);
    await pressKey(cdp, 'e', 'KeyE');
    const st = await advance(cdp, 1);
    assert(st.screen === 'ledger', 'E E opens ledger');
    assert(st.dayClosed === true, 'Day closed');
    assert(st.purse > 120, 'Purse grew by day total');
    const paidPurse = st.purse;
    await evalJs(cdp, 'window.wrenwaterDebug.persist()');

    // Reload WITHOUT fresh and press Continue (Enter) on Title to confirm no second payment
    await openUrl(cdp, baseUrl, '?debug=1&step=1');
    let reloaded = await getState(cdp);
    assert(reloaded.screen === 'title', 'Reloaded game starts on title');
    await pressKey(cdp, 'Enter', 'Enter');
    reloaded = await advance(cdp, 1);
    assert(reloaded.screen === 'ledger', 'Continue from title resumes closed day on ledger');
    assert(reloaded.dayClosed === true, 'Reloaded save keeps dayClosed true');
    assert(reloaded.purse === paidPurse, `Purse must stay ${paidPurse}, got ${reloaded.purse}`);
    return;
  }

  if (name === 'midnight') {
    // 1. waiting at 02:00
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=1&water=willow&minute=1550');
    await keyDown(cdp, ' ', 'Space');
    await advance(cdp, 25);
    await keyUp(cdp, ' ', 'Space');
    let st = await advance(cdp, 400);
    assert(st.minute <= 1560, 'Clock must not exceed 1560');
    assert(st.screen === 'ledger' && st.dayClosed === true, 'Waiting at 02:00 goes to closed ledger');

    // 2. ready at 02:00
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=1&water=willow&minute=1558');
    st = await advance(cdp, 200);
    assert(st.minute <= 1560 && st.screen === 'ledger' && st.dayClosed === true, 'Ready at 02:00 goes to ledger');
    return;
  }

  if (name === 'shop') {
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=1&water=willow&minute=600');
    await pressKey(cdp, 'e', 'KeyE');
    await advance(cdp, 1);
    await pressKey(cdp, 'e', 'KeyE');
    let st = await advance(cdp, 1);
    assert(st.screen === 'ledger', 'Need ledger first');
    const before = st.purse;
    await pressKey(cdp, 's', 'KeyS');
    st = await advance(cdp, 1);
    assert(st.screen === 'shop', 'S opens shop');

    await evalJs(cdp, 'document.querySelector("[data-tab=\\"lure\\"]")?.click()');
    st = await advance(cdp, 1);
    await evalJs(cdp, 'document.querySelector("[data-buy=\\"bread\\"]")?.click()');
    st = await advance(cdp, 1);
    assert(st.purse === before - 40, `Expected purse ${before - 40}, got ${st.purse}`);
    assert(st.owned.includes('bread') && st.equipped.lure === 'bread', 'Bread Flake owned and equipped');
    await saveShot(cdp, 'shop-after-buy.jpg');

    await pressKey(cdp, 'Escape', 'Escape');
    st = await advance(cdp, 1);
    assert(st.screen === 'ledger', 'Esc returns to ledger');
    await pressKey(cdp, 'Enter', 'Enter');
    st = await advance(cdp, 1);
    assert(st.screen === 'map' && st.day === 2, 'Enter sleeps to Day 2 morning map');
    return;
  }

  if (name === 'full-day') {
    // Keyboard only
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=2');
    await pressKey(cdp, 'Enter', 'Enter');
    await advance(cdp, 1);
    await pressKey(cdp, 'Enter', 'Enter');
    let st = await advance(cdp, 1);
    assert(st.screen === 'fishing');
    await pressKey(cdp, 'e', 'KeyE');
    await advance(cdp, 1);
    await pressKey(cdp, 'e', 'KeyE');
    await advance(cdp, 1);
    await pressKey(cdp, 'Enter', 'Enter');
    st = await advance(cdp, 1);
    assert(st.screen === 'map' && st.day === 2, 'Keyboard full-day reached Day 2');

    // Mouse only
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=2');
    await evalJs(cdp, 'document.querySelector("[data-title-act=\\"begin\\"]")?.click()');
    await advance(cdp, 1);
    await evalJs(cdp, 'document.querySelector("[data-water=\\"willow\\"]")?.click()');
    st = await advance(cdp, 1);
    assert(st.screen === 'fishing');
    await evalJs(cdp, 'document.querySelector("[data-action=\\"menu\\"]")?.click()');
    await advance(cdp, 1);
    await evalJs(cdp, 'document.querySelector("[data-pause=\\"end-day\\"]")?.click()');
    await advance(cdp, 1);
    await evalJs(cdp, 'document.querySelector("[data-action=\\"sleep\\"]")?.click()');
    st = await advance(cdp, 1);
    assert(st.screen === 'map' && st.day === 2, 'Mouse full-day reached Day 2');
    return;
  }

  if (name === 'ui-click') {
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=1&water=willow&minute=600');
    await clickAt(cdp, 1100, 300); // journal
    await clickAt(cdp, 300, 30);   // top bar
    await clickAt(cdp, 200, 760);  // bottom bar
    let st = await advance(cdp, 2);
    assert(st.sessionState === 'ready', 'Clicking UI panels never starts a cast');

    // Click almanac button -> closes on Esc -> Space does NOT re-activate almanac button
    await clickAt(cdp, 1080, 32);
    st = await advance(cdp, 1);
    assert(st.overlay === 'almanac', 'Clicked almanac opens overlay');
    await pressKey(cdp, 'Escape', 'Escape');
    st = await advance(cdp, 1);
    assert(st.overlay === null, 'Esc closes overlay');
    return;
  }

  if (name === 'photos') {
    for (const q of ['?photo=cover', '?photo=ledger', '?photo=shop', '?photo=frostlight']) {
      await openUrl(cdp, baseUrl, q);
      const ready = await evalJs(cdp, 'document.documentElement.dataset.photoReady');
      assert(ready === 'yes', `Photo ${q} failed to set photoReady`);
    }
    return;
  }

  if (name === 'travel') {
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&unlock=all&water=willow&minute=600&seed=1');
    await pressKey(cdp, 'm', 'KeyM');
    let st = await advance(cdp, 1);
    assert(st.screen === 'map' && st.mapMode === 'travel', 'M opens travel map');
    await pressKey(cdp, '2', 'Digit2');
    await advance(cdp, 1);
    await pressKey(cdp, 'Enter', 'Enter');
    st = await advance(cdp, 2);
    assert(st.screen === 'fishing' && st.waterId === 'frostlight' && st.minute >= 660 && st.minute < 661, `Expected Frostlight at ~660, got ${st.waterId}@${st.minute}`);

    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&unlock=all&water=willow&minute=1460&seed=1');
    await pressKey(cdp, 'm', 'KeyM');
    st = await advance(cdp, 1);
    const toastTxt = await evalJs(cdp, 'document.getElementById("toast-stack")?.textContent || ""');
    assert(st.screen === 'fishing' && toastTxt.includes('Too late to travel'), `Expected too-late toast, got ${toastTxt}`);
    return;
  }

  if (name === 'ice') {
    // 1. Cast between holes (~15 m) -> skitters on the ice
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&unlock=all&water=frostlight&minute=1320&seed=2');
    let st = await getState(cdp);
    await keyDown(cdp, ' ', 'Space');
    await advance(cdp, 31);
    await keyUp(cdp, ' ', 'Space');
    let sawSkitter = false;
    for (let i = 0; i < 60; i++) {
      st = await advance(cdp, 2);
      if (st.sessionState === 'skitter') sawSkitter = true;
      if (st.sessionState === 'waiting' || (sawSkitter && st.sessionState === 'ready')) break;
    }
    const toastTxt = await evalJs(cdp, 'document.getElementById("toast-stack")?.textContent || ""');
    assert(sawSkitter || toastTxt.includes('Skittered on the ice'), 'Cast away from hole skitters on the ice');

    // 2. Aim into Shallow Shelf hole (10.5 m = x 330) -> drops through, bites, fights & lands
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&unlock=all&water=frostlight&minute=480&seed=1');
    st = await getState(cdp);
    for (let i = 0; i < 30 && st.aimM > 10.8; i++) {
      await keyDown(cdp, 'a', 'KeyA');
      st = await advance(cdp, 4);
      await keyUp(cdp, 'a', 'KeyA');
    }
    const chargeFrames = Math.max(6, Math.round((st.aimM / 22) * 0.6 * 60));
    await keyDown(cdp, ' ', 'Space');
    await advance(cdp, chargeFrames);
    await keyUp(cdp, ' ', 'Space');

    let dropped = false;
    for (let i = 0; i < 1200; i++) {
      st = await advance(cdp, 3);
      if (st.sessionState === 'waiting') dropped = true;
      if (st.biteTakeActive) break;
    }
    assert(dropped && st.biteTakeActive, `Hole cast drops through and reaches take (state=${st.sessionState}, aim=${st.aimM}, dropped=${dropped})`);

    await pressKey(cdp, ' ', 'Space');
    st = await advance(cdp, 2);
    assert(st.sessionState === 'fighting', 'Hooked ice fish enters fight');

    let holdingSpace = false;
    let holdKey = null;
    for (let i = 0; i < 2400 && st.sessionState === 'fighting'; i++) {
      const rd = st.readout;
      let wantLean = 0;
      if (rd.leaping) wantLean = 1;
      else if (rd.tellDir !== null) wantLean = -rd.tellDir;
      else if (rd.mood === 'run') wantLean = -rd.runDir;

      const wantKey = wantLean < 0 ? 'KeyA' : wantLean > 0 ? 'KeyD' : null;
      if (holdKey && holdKey !== wantKey) {
        await keyUp(cdp, holdKey === 'KeyA' ? 'a' : 'd', holdKey);
        holdKey = null;
      }
      if (wantKey && holdKey !== wantKey) {
        await keyDown(cdp, wantKey === 'KeyA' ? 'a' : 'd', wantKey);
        holdKey = wantKey;
      }

      const wantReel = rd.mood !== 'run' && st.tension < 0.78 && !(rd.mood === 'shake' && st.tension > 0.6);
      if (wantReel && !holdingSpace) {
        await keyDown(cdp, ' ', 'Space');
        holdingSpace = true;
      } else if (!wantReel && holdingSpace) {
        await keyUp(cdp, ' ', 'Space');
        holdingSpace = false;
      }
      st = await advance(cdp, 3);
    }
    if (holdingSpace) await keyUp(cdp, ' ', 'Space');
    if (holdKey) await keyUp(cdp, holdKey === 'KeyA' ? 'a' : 'd', holdKey);
    for (let i = 0; i < 160 && st.sessionState === 'landing'; i++) {
      st = await advance(cdp, 2);
    }
    assert(st.sessionState === 'showcase' && st.catches >= 1, `Expected landed ice catch, got ${st.sessionState}`);
    return;
  }

  if (name === 'layout') {
    mkdirSync(SHOT_OUT_DIR, { recursive: true });
    let screensChecked = 0;
    let elementsChecked = 0;
    const issues = [];

    async function measureCurrent(tag, shotFile = null) {
      const report = await evalJs(cdp, `(() => {
        const vw = 1280, vh = 800;
        let count = 0;
        const bad = [];
        const nodes = document.querySelectorAll('#ui button, #ui [role="tab"], #ui h1, #ui h2, #ui .j-title, #ui .catch-name, #ui .catch-water-prog, #ui .catch-continue, #ui .shop-item-name, #ui .shop-tab, #ui .ledger-foot-hint, #ui .overlay-head, #ui .hud-val, #ui .hud-sub');
        for (const el of nodes) {
          if (el.offsetParent === null) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || cs.display === 'none') continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          count++;
          if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) {
            bad.push('OUT_OF_VIEW:' + el.className + ':' + el.textContent.trim().slice(0, 30));
          }
          if (cs.textOverflow !== 'ellipsis' && cs.overflowX !== 'auto' && el.scrollWidth > el.clientWidth + 3) {
            bad.push('CLIP_X:' + el.className + ':' + el.scrollWidth + '>' + el.clientWidth + ':' + el.textContent.trim().slice(0, 30));
          }
        }
        return { count, bad };
      })()`);
      screensChecked++;
      elementsChecked += report.count;
      for (const b of report.bad) issues.push(`${tag}: ${b}`);
      if (shotFile) {
        const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
        writeFileSync(resolve(SHOT_OUT_DIR, shotFile), Buffer.from(shot.data, 'base64'));
      }
    }

    // 1. Title
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&step=1&seed=1');
    await measureCurrent('title', 'layout-title.jpg');

    // 2. Settings + HowTo overlays from Title
    await evalJs(cdp, 'document.querySelector("[data-title-act=\\"settings\\"]")?.click()');
    await advance(cdp, 1);
    await measureCurrent('settings', 'layout-settings.jpg');
    await pressKey(cdp, 'Escape', 'Escape');
    await advance(cdp, 1);

    await evalJs(cdp, 'document.querySelector("[data-title-act=\\"howto\\"]")?.click()');
    await advance(cdp, 1);
    await measureCurrent('howto', 'layout-howto.jpg');
    await pressKey(cdp, 'Escape', 'Escape');
    await advance(cdp, 1);

    // 3. Almanac from Title (open + switch water tabs + Esc)
    await pressKey(cdp, 'j', 'KeyJ');
    await advance(cdp, 1);
    await measureCurrent('almanac', 'layout-almanac.jpg');
    await pressKey(cdp, 'Escape', 'Escape');
    await advance(cdp, 1);

    // 4. Morning Map
    await pressKey(cdp, 'Enter', 'Enter');
    await advance(cdp, 1);
    await measureCurrent('map-morning', 'layout-map.jpg');

    // 5. Fishing (Willow) + Pause + Resume
    await pressKey(cdp, 'Enter', 'Enter');
    await advance(cdp, 1);
    await measureCurrent('fishing-willow');
    await pressKey(cdp, 'Escape', 'Escape');
    await advance(cdp, 1);
    await measureCurrent('pause', 'layout-pause.jpg');
    await pressKey(cdp, 'Escape', 'Escape');
    await advance(cdp, 1);

    // 6. Photo scenes (Cover, Ledger, Shop, Frostlight showcase)
    for (const sc of ['cover', 'ledger', 'shop', 'frostlight']) {
      await openUrl(cdp, baseUrl, `?photo=${sc}&debug=1`);
      await measureCurrent(`photo-${sc}`);
    }

    console.log(`layout summary: screens=${screensChecked}, elements=${elementsChecked}, issues=${issues.length}`);
    assert(screensChecked >= 9 && elementsChecked >= 100, `Insufficient layout measurement coverage (${screensChecked}/${elementsChecked})`);
    assert(issues.length === 0, `Layout clipping/overflow issues:\n${issues.join('\n')}`);
    return;
  }

  if (name === 'perf') {
    await cdp.send('Page.navigate', { url: 'about:blank' });
    await new Promise((r) => setTimeout(r, 300));
    await openUrl(cdp, baseUrl, '?fresh=1&debug=1&water=frostlight&weather=snow&minute=1420&seed=1');
    await new Promise((r) => setTimeout(r, 10000));
    const stats = await evalJs(cdp, 'window.wrenwaterDebug?.getFrameStats()');
    console.log(`perf Frostlight snow night: avg=${stats?.avgMs}ms, p95=${stats?.p95Ms}ms, p99=${stats?.p99Ms}ms, samples=${stats?.samples}`);
    assert(stats && stats.samples >= 120, `Too few perf samples (${stats?.samples})`);
    assert(stats.avgMs <= 12 && stats.p99Ms <= 25, `Frame budget exceeded: avg=${stats.avgMs}ms, p99=${stats.p99Ms}ms`);
    return;
  }

  throw new Error(`Unknown scenario: ${name}`);
}

async function main() {
  const args = process.argv.slice(2);
  const first = args[0] || 'phase1';
  const scenarios =
    first === 'phase1'
      ? ['boot', 'first-fish', 'too-soon', 'end-day', 'midnight', 'shop', 'full-day', 'ui-click', 'photos']
      : first === 'all'
        ? ['perf', 'boot', 'first-fish', 'too-soon', 'end-day', 'midnight', 'shop', 'full-day', 'ui-click', 'photos', 'travel', 'ice', 'layout']
        : args;

  const server = await startStaticServer(REPO_DIR, PLAYTEST_PORT);
  const cdp = await launchCdpBrowser(PLAYTEST_CDP_PORT);
  const baseUrl = `http://127.0.0.1:${PLAYTEST_PORT}`;

  try {
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const errors = [];
    cdp.on('Runtime.exceptionThrown', (p) => errors.push(`EXCEPTION: ${JSON.stringify(p.exceptionDetails)}`));
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') errors.push(`CONSOLE: ${JSON.stringify(p.args)}`);
    });

    for (const name of scenarios) {
      errors.length = 0;
      await runScenario(name, cdp, baseUrl);
      if (errors.length > 0) {
        throw new Error(`Console errors in ${name}: ${errors.join(' | ')}`);
      }
      console.log(`PASS ${name}`);
    }
  } finally {
    await cdp.close();
    await server.close();
  }
}

main().catch((err) => {
  console.error(`FAIL ${err.message}`);
  process.exit(1);
});
