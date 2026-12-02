import { test } from "node:test";
import assert from "node:assert/strict";
import { unverifyAmount } from "./payments.js";

test("unverifyAmount", () => {
  assert.equal(unverifyAmount(500, 300), 200);
  assert.equal(unverifyAmount(100, 300), 0);
});
