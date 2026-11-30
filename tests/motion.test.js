import test from "node:test";
import assert from "node:assert/strict";
import {
  releaseVelocity,
  limitDepth,
  softenLimit,
  wrapOffset,
  stepVortex,
  stepReturn,
  returnSettled,
} from "../motion.js";
test("depth limit stops outward drift but allows movement back into range", () => {
  assert.deepEqual(limitDepth(2, 1, 0), { position: 1.5, velocity: 0 });
  assert.deepEqual(limitDepth(1.5, -1, 0), { position: 1.5, velocity: -1 });
  assert.deepEqual(limitDepth(-2, -1, 0), { position: -1.5, velocity: 0 });
  assert.deepEqual(limitDepth(-1.5, 1, 0), { position: -1.5, velocity: 1 });
  assert.deepEqual(limitDepth(-1, 0.5, -2), { position: -1, velocity: 0.5 });
});
test("impulse damping approaches the speed limit smoothly at any frame rate", () => {
  assert.equal(softenLimit(1, 2, 1), 1);
  const oneFrame = softenLimit(8, 2, 0.016);
  assert.ok(oneFrame < 8 && oneFrame > 2);
  let value = 8;
  for (let i = 0; i < 60; i++) value = softenLimit(value, 2, 1 / 60);
  assert.ok(Math.abs(value - softenLimit(8, 2, 1)) < 1e-10);
  assert.ok(softenLimit(-8, 2, 0.016) < -2);
});
test("release retains drag velocity", () => {
  assert.equal(releaseVelocity(0.5, 3, 20), 3.5);
  assert.equal(releaseVelocity(0.5, 3, 150), 0.5);
});
test("wrap waits until fully outside and does not bounce back", () => {
  assert.equal(wrapOffset(0.9, 1.4, 1), 0);
  for (const [min, max, v] of [
    [1.1, 2.2, 1],
    [-2.2, -1.1, -1],
  ]) {
    const offset = wrapOffset(min, max, v);
    assert.notEqual(offset, 0);
    assert.equal(wrapOffset(min + offset, max + offset, v), 0);
  }
});
const fresh = () => ({
  x: 2,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  spin: 0,
});
test("tangential force ramps up instead of starting at full speed", () => {
  let early = fresh(),
    late = fresh();
  stepVortex(early, 0.01, 0, 1, 3);
  stepVortex(late, 0.01, 3, 1, 3);
  assert.equal(early.vz, 0);
  assert.ok(late.vz > 0);
});
test("forces remain finite and respect increased speed limit", () => {
  let o = { ...fresh(), x: 0 },
    peak = 0;
  for (let i = 0; i < 960; i++) {
    stepVortex(o, 1 / 120, i / 120, 0, 5);
    peak = Math.max(peak, Math.hypot(o.vx, o.vy, o.vz));
  }
  assert.ok(Object.values(o).every(Number.isFinite));
  assert.ok(peak > 4);
  assert.ok(peak <= 24.000001);
});
test("force integration remains stable across small timesteps", () => {
  function simulate(step) {
    let o = fresh();
    for (let t = 0; t < 3 - 1e-8; t += step) stepVortex(o, step, t, 2, 5);
    return o;
  }
  let a = simulate(1 / 120),
    b = simulate(1 / 240);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.2);
});
test("spring return retains velocity initially and settles at saved position", () => {
  let o = { ...fresh(), x: 5, vx: 3, rz: 2, spin: 2 },
    start = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
  stepReturn(o, start, 1 / 120);
  assert.ok(o.vx > 0);
  for (let i = 0; i < 960; i++) stepReturn(o, start, 1 / 120);
  assert.ok(returnSettled(o, start));
});
test("higher-speed wind stays near the original funnel radius", () => {
  for (let index = 0; index < 7; index++) {
    let o = { ...fresh(), x: 3, y: 1 };
    let peak = 0;
    for (let i = 0; i < 960; i++) {
      stepVortex(o, 1 / 120, i / 120, index, 7);
      peak = Math.max(peak, Math.hypot(o.x, o.z));
    }
    assert.ok(peak < 4, `orbit escaped: ${peak}`);
  }
});

test("vortex wind peaks in the middle", () => {
  let mid = fresh(),
    late = fresh();
  stepVortex(mid, 0.01, 4, 1, 3);
  stepVortex(late, 0.01, 8, 1, 3);
  assert.ok(mid.vz > late.vz);
});
