import { test } from "node:test";
import assert from "node:assert/strict";
import { computeTotals, discountProblem, unitPrice } from "./pricing.js";

const payments = { advance_percent: 30, advance_includes_shipping: false, cod_upfront: "shipping" };
const zone = { id: "inside", name: "Inside Dhaka", rate: 80 };
const lines = [
  { product_id: "a", collection_ids: ["tees"], unit_price: 1290, qty: 1 },
  { product_id: "b", collection_ids: ["pants"], unit_price: 1500, qty: 2 },
];

test("unit price falls back variant → color → product", () => {
  const p = { price: 1000, colors: [{ id: "blk", price: 1200 }, { id: "wht" }] };
  assert.equal(unitPrice(p, { color_id: "blk", price: 1300 }), 1300);
  assert.equal(unitPrice(p, { color_id: "blk", price: null }), 1200);
  assert.equal(unitPrice(p, { color_id: "wht" }), 1000);
  assert.equal(unitPrice({ colors: [] }, { color_id: "x" }), null);
});

test("full payment, no discount", () => {
  const t = computeTotals({ lines, zone, payments, plan: "full" });
  assert.equal(t.subtotal, 4290);
  assert.equal(t.shippingTotal, 80);
  assert.equal(t.total, 4370);
  assert.equal(t.upfront, 4370);
  assert.equal(t.dueOnDelivery, 0);
});

test("advance = 30% of products after discount (matches old site)", () => {
  const t = computeTotals({ lines: [lines[0]], zone, payments, plan: "advance", discount: { type: "percent", value: 10, scope: "all" } });
  assert.equal(t.discountTotal, 129);
  assert.equal(t.total, 1241);
  assert.equal(t.upfront, 348);
  assert.equal(t.dueOnDelivery, 893);
});

test("cod upfront rules", () => {
  assert.equal(computeTotals({ lines, zone, payments, plan: "cod" }).upfront, 80);
  assert.equal(computeTotals({ lines, zone, payments: { ...payments, cod_upfront: "none" }, plan: "cod" }).upfront, 0);
});

test("discount scoped to a collection only discounts those lines", () => {
  const d = { type: "percent", value: 50, scope: "collections", collection_ids: ["pants"] };
  assert.equal(computeTotals({ lines, zone, payments, discount: d }).discountTotal, 1500);
});

test("fixed discount never exceeds eligible amount", () => {
  const d = { type: "fixed", value: 99999, scope: "products", product_ids: ["a"] };
  assert.equal(computeTotals({ lines, zone, payments, discount: d }).discountTotal, 1290);
});

test("free shipping code and threshold", () => {
  assert.equal(computeTotals({ lines, zone, payments, discount: { type: "free_shipping", scope: "all" } }).shippingTotal, 0);
  assert.equal(computeTotals({ lines, zone, payments, shipping: { free_shipping_over: 4000 } }).shippingTotal, 0);
  assert.equal(computeTotals({ lines, zone, payments, shipping: { free_shipping_over: 5000 } }).shippingTotal, 80);
});

test("discount validation", () => {
  const base = { active: true, used_count: 0 };
  assert.equal(discountProblem({ ...base, active: false }, { subtotal: 100 }), "This code is not active.");
  assert.match(discountProblem({ ...base, ends_at: "2000-01-01" }, { subtotal: 100 }), /expired/);
  assert.match(discountProblem({ ...base, usage_limit: 1, used_count: 1 }, { subtotal: 100 }), /limit/);
  assert.match(discountProblem({ ...base, min_subtotal: 500 }, { subtotal: 100 }), /at least/);
  assert.equal(discountProblem(base, { subtotal: 100 }), null);
});
