import type { apply } from "../src/domain";
type Action = Parameters<typeof apply>[1];
export const example: Action = { type: "issue", sku: 0, units: 25 };
export const rejected: Action = { type: "issue", sku: 1, units: 50 };
