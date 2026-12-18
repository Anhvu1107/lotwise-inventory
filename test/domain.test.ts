import { test } from "node:test";
import assert from "node:assert/strict";
import * as d from "../src/domain";

test("FEFO splits across two lots", () =>
  assert.deepEqual(d.allocate(d.initial, 0, 25).picks, [
    { code: "ES-18", units: 18 },
    { code: "ES-21", units: 7 },
  ]));
test("expired stock cannot fill a shortage", () => {
  assert.equal(d.allocate(d.initial, 1, 43).short, 1);
  assert.equal(d.report(d.initial)[1].usable, 42);
});
test("a duplicate lot never merges silently", () =>
  assert.throws(() =>
    d.apply(d.initial, { type: "receive", lot: d.initial.lots[0] }, 2),
  ));
test("stock is conserved across an issue", () => {
  const s = d.apply(d.initial, { type: "issue", sku: 0, units: 25 }, 1);
  assert.equal(d.report(s)[0].usable, 25);
  assert.equal(s.log.length, 1);
});
