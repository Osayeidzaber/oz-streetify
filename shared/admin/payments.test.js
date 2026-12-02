import { test } from "node:test";
import assert from "node:assert/strict";
import { canUnverify, unverifyAmount } from "./payments.js";

test("unverifyAmount", () => {
  assert.equal(unverifyAmount(500, 300), 200);
  assert.equal(unverifyAmount(100, 300), 0);
});

test("canUnverify", () => {
  assert.equal(canUnverify({ status: "open", payment_status: "partially_paid", paid_amount: 300 }, 300), true);
  assert.equal(canUnverify({ status: "open", payment_status: "paid", paid_amount: 1290 }, 300), true);
  assert.equal(canUnverify({ status: "open", payment_status: "pending_verification", paid_amount: 0 }, 300), false);
  assert.equal(canUnverify({ status: "cancelled", payment_status: "paid", paid_amount: 300 }, 300), false);
  assert.equal(canUnverify({ status: "open", payment_status: "partially_paid", paid_amount: 100 }, 300), false);
});
