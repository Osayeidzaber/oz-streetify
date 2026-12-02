import { test } from "node:test";
import assert from "node:assert/strict";
import { applyPrice, applyStock, parsePriceOp, snapshot } from "./bulk.js";

const p = () => ({ id: "a", price: 1000, colors: [{ id: "c", price: 1200 }], product_variants: [{ id: "v", price: null, stock: 3 }] });

test("set clears overrides", () => {
  assert.deepEqual(applyPrice(p(), { mode: "set", value: 900 }),
    { price: 900, colors: [{ id: "c", price: null }], variants: [{ id: "v", price: null, stock: 3 }] });
});
test("pct hits every level, stays >=1", () => {
  const r = applyPrice({ ...p(), price: 99 }, { mode: "pct", value: -20 });
  assert.equal(r.price, 79);
  assert.equal(r.colors[0].price, 960);
  assert.equal(r.variants[0].price, null);
  assert.equal(applyPrice({ ...p(), price: 1 }, { mode: "add", value: -50 }).price, 1);
});
test("stock only touches existing rows", () => {
  assert.deepEqual(applyStock(p(), 5), [{ id: "v", price: null, stock: 5 }]);
  assert.deepEqual(applyStock(p(), null), [{ id: "v", price: null, stock: null }]);
});
test("snapshot is a deep copy", () => {
  const src = p();
  const s = snapshot([src]);
  src.colors[0].price = 1;
  assert.equal(s[0].colors[0].price, 1200);
});

test("parsePriceOp rejects junk", () => {
  assert.equal(parsePriceOp("set", "-"), null);
  assert.equal(parsePriceOp("set", "."), null);
  assert.equal(parsePriceOp("set", "0"), null);
  assert.deepEqual(parsePriceOp("set", "1290"), { mode: "set", value: 1290 });
  assert.deepEqual(parsePriceOp("pct", "-10"), { mode: "pct", value: -10 });
  assert.equal(parsePriceOp("pct", "0"), null);
});
