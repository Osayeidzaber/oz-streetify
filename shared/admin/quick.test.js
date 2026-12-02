import { test } from "node:test";
import assert from "node:assert/strict";
import { colorHex, fitWithin, uniqueHandle } from "./quick.js";

test("uniqueHandle", () => {
  assert.equal(uniqueHandle("Flywin Tee", new Set()), "flywin-tee");
  assert.equal(uniqueHandle("Flywin Tee", new Set(["flywin-tee", "flywin-tee-2"])), "flywin-tee-3");
  assert.match(uniqueHandle("টাফ 🔥", new Set()), /^product-[a-z0-9]{6}$/);
});
test("colorHex", () => {
  assert.equal(colorHex("Black"), "#111111");
  assert.equal(colorHex("washed black"), "#111111");
  assert.equal(colorHex("Mauve"), "#8a8d91");
});
test("fitWithin", () => {
  assert.deepEqual(fitWithin(4032, 3024), { w: 1600, h: 1200 });
  assert.deepEqual(fitWithin(3024, 4032), { w: 1200, h: 1600 });
  assert.deepEqual(fitWithin(800, 600), { w: 800, h: 600 });
});
