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

test("stored snapshots reject malformed state", () => {
  assert.ok(d.savedState.safeParse(d.initial).success);
  assert.equal(d.savedState.safeParse({}).success, false);
});

test("quality hold excludes a batch without changing physical stock, release restores FEFO", () => {
  const held = d.apply(
    d.initial,
    { type: "quality", code: "ES-18", held: true },
    1,
  );
  assert.equal(d.report(held)[0].usable, 32);
  assert.deepEqual(d.allocate(held, 0, 18).picks, [
    { code: "ES-21", units: 18 },
  ]);
  const released = d.apply(
    held,
    { type: "quality", code: "ES-18", held: false },
    2,
  );
  assert.equal(d.allocate(released, 0, 18).picks[0].code, "ES-18");
  assert.throws(() =>
    d.apply(held, { type: "quality", code: "OT-08", held: true }, 3),
  );
});
test("a split issue preserves both batch identifiers in its history", () => {
  const s = d.apply(d.initial, { type: "issue", sku: 0, units: 25 }, 1);
  assert.deepEqual(s.log[0].codes, ["ES-18", "ES-21"]);
});
