/**
 * Canonical serialization of style objects. Both the runtime engine and the
 * compile-time extractor call `styleSignature` so precompiled class maps and
 * dynamic compilation always agree on identity.
 */

import { hashString } from "./hash.ts";
import type { StyleObject } from "./types.ts";

export function stableStringify(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    return `{${keys
      .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Stable hash of a style sheet definition (slot -> style object). */
export function styleSignature(styles: unknown): string {
  return hashString(stableStringify(styles));
}
