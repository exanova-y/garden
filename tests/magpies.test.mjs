import assert from "node:assert/strict";
import test from "node:test";
import { passage } from "../src/js/magpies/passages.js";
import { pulse, pulseCount } from "../src/js/magpies/score.js";

test("the film cues and recorded tempo changes stay on the same clock", () => {
  assert.equal(pulse(106.665), 0);
  assert.equal(pulse(137.651), 32);
  assert.equal(pulse(536.72) - pulse(535.37), 1);
  const duration = 685.137;
  assert.ok(Math.abs(pulse(duration, duration) - pulse(0, duration) - pulseCount) < 1e-8);
});

test("the five formations appear in film order and repeat after 32 bass pulses", () => {
  for (const [beat, count, plumage] of [
    [3.85, 3, undefined],
    [14.5, 2, "emerald"],
    [19, 1, "solo"],
    [25, 7, "gold"],
    [29.5, 2, "gold"],
  ]) {
    for (const time of [beat, beat + 32]) {
      const visible = passage(time).filter((p) => p.x > 0 && p.x < 1024);
      assert.equal(visible.length, count);
      assert.ok(visible.every((p) => p.plumage === plumage));
    }
  }
});

test("seeking through the cycle preserves valid poses and wing phases", () => {
  const opening = passage(3.85);
  for (let i = 3200; i >= 0; i--) {
    for (const bird of passage(i / 100)) {
      for (const key of ["x", "y", "angle", "bank", "phase", "size", "glide"]) {
        assert.ok(Number.isFinite(bird[key]), key);
      }
      assert.ok(bird.glide >= 0 && bird.glide <= 1);
      assert.ok(bird.size > 0);
    }
  }
  assert.deepEqual(passage(3.85), opening);
});
