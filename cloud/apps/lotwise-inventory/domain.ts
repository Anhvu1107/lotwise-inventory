import { z } from "zod";

export const products = [
  "Espresso blend",
  "Oat drink",
  "Cocoa powder",
  "Jasmine tea",
];
export const asOf = "2026-12-18";
const lot = z.strictObject({
  sku: z.int().min(0).max(3),
  code: z.string().regex(/^[A-Z0-9-]{2,14}$/),
  expiry: z.iso.date(),
  units: z.int().positive().max(9999),
});
type Lot = z.infer<typeof lot> & { held?: boolean };
export type State = {
  lots: Lot[];
  log: { id: number; detail: string; codes?: string[] }[];
};
export const initial: State = {
  lots: [
    { sku: 0, code: "ES-21", expiry: "2027-01-08", units: 32 },
    { sku: 0, code: "ES-18", expiry: "2026-12-22", units: 18 },
    { sku: 1, code: "OT-08", expiry: "2026-12-17", units: 24 },
    { sku: 1, code: "OT-13", expiry: "2026-12-20", units: 42 },
    { sku: 2, code: "CC-66", expiry: "2027-02-14", units: 65 },
    { sku: 3, code: "JT-84", expiry: "2027-03-20", units: 37 },
  ],
  log: [],
};
export const schema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("receive"), lot }),
  z.strictObject({
    type: z.literal("quality"),
    code: lot.shape.code,
    held: z.boolean(),
  }),
  z.strictObject({
    type: z.literal("issue"),
    sku: lot.shape.sku,
    units: lot.shape.units,
  }),
]);
export const canIssue = (l: Lot) => l.expiry >= asOf && l.units > 0 && !l.held;
export function allocate(s: State, sku: number, units: number) {
  const picks: { code: string; units: number }[] = [];
  for (const l of s.lots
    .filter((l) => l.sku === sku && canIssue(l))
    .sort(
      (a, b) =>
        a.expiry.localeCompare(b.expiry) || a.code.localeCompare(b.code),
    )) {
    const take = Math.min(l.units, units);
    if (!take) break;
    picks.push({ code: l.code, units: take });
    units -= take;
  }
  return { picks, short: units };
}
export function apply(
  s: State,
  a: z.infer<typeof schema>,
  revision: number,
): State {
  const next = structuredClone(s);
  let detail = "";
  let codes: string[] = [];
  if (a.type === "quality") {
    const batch = next.lots.find((l) => l.code === a.code);
    if (
      !batch ||
      !batch.units ||
      batch.expiry < asOf ||
      Boolean(batch.held) === a.held
    )
      throw new RangeError(
        "Select a stocked, current lot and change its hold status.",
      );
    batch.held = a.held;
    codes = [a.code];
    detail =
      (a.held ? "Quarantined " : "Released ") +
      a.code +
      " · " +
      batch.units +
      " units";
  } else if (a.type === "receive") {
    codes = [a.lot.code];
    if (s.lots.some((l) => l.code === a.lot.code) || !canIssue(a.lot))
      throw new RangeError("Use a new lot code and an unexpired date.");
    next.lots.push(a.lot);
    detail = "Received " + a.lot.units + " × " + a.lot.code;
  } else {
    const { picks, short } = allocate(s, a.sku, a.units);
    if (short)
      throw new RangeError("Insufficient usable stock. No units issued.");
    codes = picks.map((p) => p.code);
    for (const p of picks)
      next.lots.find((l) => l.code === p.code)!.units -= p.units;
    detail = "Issued " + picks.map((p) => p.units + " × " + p.code).join(" + ");
  }
  next.log.unshift({ id: revision, detail, codes });
  return next;
}
export const report = (s: State) =>
  products.map((name, sku) => ({
    name,
    usable: s.lots
      .filter((l) => l.sku === sku && canIssue(l))
      .reduce((n, l) => n + l.units, 0),
  }));

// Validate persisted data before it reaches a view.
export const savedState = z.object({
  lots: z.array(
    lot.extend({ held: z.boolean().optional(), units: z.int().nonnegative() }),
  ),
  log: z.array(
    z.object({
      id: z.int(),
      detail: z.string(),
      codes: z.array(z.string()).optional(),
    }),
  ),
});
