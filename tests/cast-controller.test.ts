import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { powerAt, resolveCast, castFlightPoint } from '../game/js/fishing/cast-controller.js';
import { clampDepthStop, defaultDepthFor } from '../game/js/fishing/depth-rig.js';
import { rodGeometry, lineCurve, tensionColor } from '../game/js/fishing/line-rig.js';
import { waterById } from '../game/js/data/waters.js';
import { itemById } from '../game/js/data/tackle-catalog.js';

describe('cast-controller', () => {
  it('computes triangle wave power and resolves perfect vs off-mark casts', () => {
    assert.equal(powerAt(0, 1.2), 0);
    assert.ok(Math.abs(powerAt(0.6, 1.2) - 1) < 1e-9);
    assert.ok(Math.abs(powerAt(1.2, 1.2) - 0) < 1e-9);

    const willow = waterById('willow');
    const onMark = resolveCast({
      aimM: 18,
      power: 18 / 26 + 0.02,
      reachM: 26,
      markWidth: 0.16,
      windDriftM: 1.2,
      water: willow,
    });
    assert.equal(onMark.perfect, true);
    assert.ok(Math.abs(onMark.landingM - 19.2) < 1e-6);
    assert.equal(onMark.skitter, false);

    const offMark = resolveCast({
      aimM: 18,
      power: 0.95,
      reachM: 26,
      markWidth: 0.14,
      windDriftM: 4,
      water: willow,
    });
    assert.equal(offMark.perfect, false);
    assert.equal(offMark.landingM, 26); // never passes reach
  });

  it('snaps to Frostlight ice holes within 30 px and skitters elsewhere', () => {
    const frost = waterById('frostlight');
    // Weed Ledge hole is at x 560 (22 m). 21 m = x 540 (20 px away -> snaps)
    const snap = resolveCast({
      aimM: 21,
      power: 21 / 35,
      reachM: 35,
      markWidth: 0.22,
      windDriftM: 0,
      water: frost,
    });
    assert.equal(snap.skitter, false);
    assert.equal(snap.holeX, 560);
    assert.equal(snap.landingM, 22);

    // 16 m = x 440 (120 px from any hole -> skitters)
    const skitter = resolveCast({
      aimM: 16,
      power: 16 / 35,
      reachM: 35,
      markWidth: 0.22,
      windDriftM: 0,
      water: frost,
    });
    assert.equal(skitter.skitter, true);
    assert.equal(skitter.holeX, null);

    const mid = castFlightPoint({ x: 100, y: 200 }, { x: 500, y: 280 }, 80, 0.5);
    assert.equal(mid.x, 300);
    assert.equal(mid.y, 160);
  });
});

describe('depth-rig and line-rig', () => {
  it('clamps depth stop between 0.2 m and floor and reports tooShallow in 0.8 m water', () => {
    const corn = itemById('corn'); // minDepthM 0.5, default 3.0
    const spoon = itemById('spoon'); // minDepthM 1.0
    const cricket = itemById('cricket'); // surfaceOnly 0.2
    const shrimp = itemById('shrimp'); // bottomOnly

    const shallowSpoon = clampDepthStop(2.0, spoon, 0.8);
    assert.equal(shallowSpoon.depthM, 0.6);
    assert.equal(shallowSpoon.tooShallow, true);

    assert.equal(clampDepthStop(3.0, cricket, 5.0).depthM, 0.2);
    assert.equal(clampDepthStop(1.0, shrimp, 4.0).depthM, 3.95);
    assert.equal(defaultDepthFor(corn, 5.0), 3.0);
  });

  it('computes rodGeometry, lineCurve, and tensionColor', () => {
    const geom = rodGeometry({ x: 124, y: 224 }, -42, 0.5, { x: 400, y: 280 }, 20);
    assert.ok(geom.tip.x > 124 && geom.control.x > 124);
    const ctrl = lineCurve({ x: 200, y: 150 }, { x: 400, y: 280 }, 20);
    assert.equal(ctrl.x, 300);
    assert.equal(ctrl.y, 235);
    assert.equal(tensionColor(0.1, '#CFE8FF'), '#CFE8FF');
    assert.equal(tensionColor(1.0, '#CFE8FF').toLowerCase(), '#ff5a4e');
  });
});
