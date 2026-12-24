/**
 * Deterministic 32-bit FNV-1a hash used for class names, keyframe names and
 * style-sheet signatures. Identical input produces identical output in Node,
 * browsers, SSR workers and the compile-time extractor.
 */

export function hashString(input: string, seed = 0x811c9dc5): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

/** Short, CSS-safe identifier for an atomic rule. */
export function hashClassName(input: string, prefix = "b"): string {
  return `${prefix}-${hashString(input).padStart(7, "0")}`;
}
