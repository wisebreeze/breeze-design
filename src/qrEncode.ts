/**
 * Breeze Design — dependency-free QR Code encoder.
 *
 * Scope: what a UI QR component actually needs.
 *   - Byte mode only (UTF-8), which covers URLs, plain text, and CJK.
 *   - Versions 1–40, auto-selected from the payload length.
 *   - Error correction L / M / Q / H (that "纠错比例" knob).
 *   - All eight data masks, scored with the standard penalty rules.
 *
 * Deliberately omitted: numeric / alphanumeric / kanji modes and the ECI
 * header. Byte mode with UTF-8 is valid for every scanner people use today,
 * and it keeps this file auditable — the tables and the bit plumbing are the
 * whole implementation.
 *
 * The output is a plain boolean grid rather than an image, so the renderer can
 * draw SVG, canvas, or ASCII from the same matrix.
 *
 * Algorithm follows the QR Code Model 2 spec (§7–8): Reed–Solomon over GF(256)
 * with the 0x11D primitive polynomial, function-pattern placement, block
 * interleaving, format/version BCH bits, and the four penalty rules.
 */

export type QrErrorLevel = "L" | "M" | "Q" | "H";

export interface QrMatrix {
  /** Modules per side (17 + 4 × version). */
  size: number;
  version: number;
  errorLevel: QrErrorLevel;
  mask: number;
  /** `modules[y][x]` — true = dark. */
  modules: boolean[][];
}

// ── Capacity tables ───────────────────────────────────────────────────
//
// Both tables are indexed by version (1–40); index 0 is padding.

const ECC_CODEWORDS_PER_BLOCK: Record<QrErrorLevel, number[]> = {
  L: [
    0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28,
    28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  M: [
    0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26,
    26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  ],
  Q: [
    0, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26,
    30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  H: [
    0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26,
    28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
};

const NUM_ERROR_CORRECTION_BLOCKS: Record<QrErrorLevel, number[]> = {
  L: [
    0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7,
    8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
  ],
  M: [
    0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14,
    16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
  ],
  Q: [
    0, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21,
    20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68,
  ],
  H: [
    0, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25,
    25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81,
  ],
};

// ── Bit helpers ───────────────────────────────────────────────────────

class BitBuffer {
  readonly bits: number[] = [];

  appendBits(value: number, length: number): void {
    for (let i = length - 1; i >= 0; i--) {
      this.bits.push((value >>> i) & 1);
    }
  }

  get length(): number {
    return this.bits.length;
  }
}

/** Total data modules (excluding function patterns) for a version. */
function numRawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

/** Data codewords available for user payload at a version + level. */
export function numDataCodewords(version: number, errorLevel: QrErrorLevel): number {
  return (
    Math.floor(numRawDataModules(version) / 8) -
    ECC_CODEWORDS_PER_BLOCK[errorLevel][version] *
      NUM_ERROR_CORRECTION_BLOCKS[errorLevel][version]
  );
}

/** Bytes that fit in byte mode at a version + level. */
export function byteCapacity(version: number, errorLevel: QrErrorLevel): number {
  const countBits = version <= 9 ? 8 : 16;
  return Math.max(
    0,
    Math.floor((numDataCodewords(version, errorLevel) * 8 - 4 - countBits) / 8),
  );
}

// ── Reed–Solomon (GF(256), primitive polynomial 0x11D) ────────────────

function gfMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

/** Generator polynomial ∏(x − α^i) for i in 0..degree-1, high term dropped. */
function reedSolomonDivisor(degree: number): number[] {
  const result: number[] = new Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = gfMultiply(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = gfMultiply(root, 0x02);
  }
  return result;
}

function reedSolomonRemainder(data: number[], divisor: number[]): number[] {
  const result: number[] = new Array(divisor.length).fill(0);
  for (const b of data) {
    const factor = b ^ (result.shift() as number);
    result.push(0);
    for (let i = 0; i < divisor.length; i++) {
      result[i] ^= gfMultiply(divisor[i], factor);
    }
  }
  return result;
}

// ── Matrix construction ───────────────────────────────────────────────

const MAX_VERSION = 40;

function alignmentPositions(version: number, size: number): number[] {
  if (version === 1) return [];
  const numAlign = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (numAlign * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < numAlign; pos -= step) {
    result.splice(1, 0, pos);
  }
  return result;
}

/** 15-bit format information with its BCH error-correction bits. */
function formatBits(errorLevel: QrErrorLevel, mask: number): number {
  const levelBits: Record<QrErrorLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };
  const data = (levelBits[errorLevel] << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) {
    rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

/** 18-bit version information (versions 7+). */
function versionBits(version: number): number {
  let rem = version;
  for (let i = 0; i < 12; i++) {
    rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  }
  return (version << 12) | rem;
}

function maskApplies(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
    default: throw new RangeError("Invalid mask");
  }
}

class MatrixBuilder {
  readonly version: number;
  readonly size: number;
  readonly modules: boolean[][];
  private readonly isFunction: boolean[][];

  constructor(version: number) {
    this.version = version;
    this.size = version * 4 + 17;
    this.modules = Array.from({ length: this.size }, () => new Array(this.size).fill(false));
    this.isFunction = Array.from({ length: this.size }, () => new Array(this.size).fill(false));
  }

  private setFunction(x: number, y: number, dark: boolean): void {
    this.modules[y][x] = dark;
    this.isFunction[y][x] = true;
  }

  /** Draws a 9×9 finder pattern so the centre is (x, y); clipped at edges. */
  private drawFinder(x: number, y: number): void {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && xx < this.size && yy >= 0 && yy < this.size) {
          this.setFunction(xx, yy, dist !== 2 && dist !== 4);
        }
      }
    }
  }

  private drawAlignment(x: number, y: number): void {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        this.setFunction(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
  }

  drawFunctionPatterns(errorLevel: QrErrorLevel): void {
    const { size } = this;

    // Timing patterns.
    for (let i = 0; i < size; i++) {
      this.setFunction(6, i, i % 2 === 0);
      this.setFunction(i, 6, i % 2 === 0);
    }

    // Finders (including separators via the 9×9 footprint).
    this.drawFinder(3, 3);
    this.drawFinder(size - 4, 3);
    this.drawFinder(3, size - 4);

    // Alignment patterns, skipping the three finder corners.
    const align = alignmentPositions(this.version, size);
    const last = align.length - 1;
    for (let i = 0; i < align.length; i++) {
      for (let j = 0; j < align.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) {
          continue;
        }
        this.drawAlignment(align[i], align[j]);
      }
    }

    // Reserve the format areas (real bits are written after masking).
    this.drawFormatBits(formatBits(errorLevel, 0));

    // Version information for 7+.
    if (this.version >= 7) {
      const bits = versionBits(this.version);
      for (let i = 0; i < 18; i++) {
        const bit = ((bits >>> i) & 1) !== 0;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        this.setFunction(a, b, bit);
        this.setFunction(b, a, bit);
      }
    }
  }

  drawFormatBits(bits: number): void {
    const { size } = this;
    for (let i = 0; i <= 5; i++) {
      this.setFunction(8, i, ((bits >>> i) & 1) !== 0);
    }
    this.setFunction(8, 7, ((bits >>> 6) & 1) !== 0);
    this.setFunction(8, 8, ((bits >>> 7) & 1) !== 0);
    this.setFunction(7, 8, ((bits >>> 8) & 1) !== 0);
    for (let i = 9; i < 15; i++) {
      this.setFunction(14 - i, 8, ((bits >>> i) & 1) !== 0);
    }
    for (let i = 0; i < 8; i++) {
      this.setFunction(size - 1 - i, 8, ((bits >>> i) & 1) !== 0);
    }
    for (let i = 8; i < 15; i++) {
      this.setFunction(8, size - 15 + i, ((bits >>> i) & 1) !== 0);
    }
    // Always dark.
    this.setFunction(8, size - 8, true);
  }

  /** Zigzag data placement (right to left, two columns at a time). */
  drawCodewords(data: number[]): void {
    const { size } = this;
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!this.isFunction[y][x] && i < data.length * 8) {
            this.modules[y][x] = ((data[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
            i++;
          }
        }
      }
    }
  }

  applyMask(mask: number): void {
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        if (!this.isFunction[y][x] && maskApplies(mask, x, y)) {
          this.modules[y][x] = !this.modules[y][x];
        }
      }
    }
  }

  /** Standard four penalty rules; lower is better. */
  penalty(): number {
    const { size, modules } = this;
    let result = 0;

    // Rule 1: runs of 5+ same-color modules in a row or column.
    for (let y = 0; y < size; y++) {
      let run = 1;
      for (let x = 1; x < size; x++) {
        if (modules[y][x] === modules[y][x - 1]) {
          run++;
        } else {
          if (run >= 5) result += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) result += 3 + (run - 5);
    }
    for (let x = 0; x < size; x++) {
      let run = 1;
      for (let y = 1; y < size; y++) {
        if (modules[y][x] === modules[y - 1][x]) {
          run++;
        } else {
          if (run >= 5) result += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) result += 3 + (run - 5);
    }

    // Rule 2: 2×2 blocks of one color.
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const c = modules[y][x];
        if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) {
          result += 3;
        }
      }
    }

    // Rule 3: finder-like 1:1:3:1:1 patterns with 4 light modules beside.
    const pattern = [true, false, true, true, true, false, true];
    const matches = (get: (i: number) => boolean, start: number): boolean => {
      for (let k = 0; k < 7; k++) {
        if (get(start + k) !== pattern[k]) return false;
      }
      let light = 0;
      for (let k = 1; k <= 4; k++) {
        const idx = start - k;
        if (idx < 0 || get(idx)) break;
        light++;
      }
      if (light === 4) return true;
      light = 0;
      for (let k = 7; k < 11; k++) {
        const idx = start + k;
        if (idx >= size || get(idx)) break;
        light++;
      }
      return light === 4;
    };
    for (let y = 0; y < size; y++) {
      for (let x = 0; x <= size - 7; x++) {
        if (matches((i) => modules[y][i], x)) result += 40;
      }
    }
    for (let x = 0; x < size; x++) {
      for (let y = 0; y <= size - 7; y++) {
        if (matches((i) => modules[i][x], y)) result += 40;
      }
    }

    // Rule 4: deviation from 50% dark.
    let dark = 0;
    for (const row of modules) {
      for (const cell of row) if (cell) dark++;
    }
    const total = size * size;
    const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    result += Math.max(0, k) * 10;

    return result;
  }
}

// ── Public entry point ────────────────────────────────────────────────

/**
 * Encode `text` as a byte-mode QR matrix.
 *
 * Throws when the payload exceeds version 40 capacity at the given level
 * (2953 bytes at L, 1273 at H).
 */
export function encodeQr(text: string, errorLevel: QrErrorLevel = "M"): QrMatrix {
  const bytes = new TextEncoder().encode(text);

  let version = 0;
  for (let v = 1; v <= MAX_VERSION; v++) {
    if (bytes.length <= byteCapacity(v, errorLevel)) {
      version = v;
      break;
    }
  }
  if (version === 0) {
    throw new RangeError(
      `QR payload is ${bytes.length} bytes; the limit at level ${errorLevel} is ${byteCapacity(MAX_VERSION, errorLevel)}.`,
    );
  }

  // ── Bit stream: mode (0100) + length + payload ──
  const buffer = new BitBuffer();
  buffer.appendBits(0b0100, 4);
  buffer.appendBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) buffer.appendBits(b, 8);

  const dataCapacityBits = numDataCodewords(version, errorLevel) * 8;
  buffer.appendBits(0, Math.min(4, dataCapacityBits - buffer.length)); // terminator
  buffer.appendBits(0, (8 - (buffer.length % 8)) % 8); // pad to byte boundary
  for (let pad = 0xec; buffer.length < dataCapacityBits; pad ^= 0xec ^ 0x11) {
    buffer.appendBits(pad, 8);
  }

  // ── Split into codewords, add ECC, interleave ──
  const dataCodewords: number[] = [];
  for (let i = 0; i < buffer.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | buffer.bits[i + j];
    dataCodewords.push(byte);
  }

  const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[errorLevel][version];
  const blockEccLen = ECC_CODEWORDS_PER_BLOCK[errorLevel][version];
  const rawCodewords = Math.floor(numRawDataModules(version) / 8);
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
  const shortBlockLen = Math.floor(rawCodewords / numBlocks);

  const divisor = reedSolomonDivisor(blockEccLen);
  const blocks: { data: number[]; ecc: number[] }[] = [];
  for (let i = 0, k = 0; i < numBlocks; i++) {
    const len = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
    const chunk = dataCodewords.slice(k, k + len);
    k += len;
    blocks.push({ data: chunk, ecc: reedSolomonRemainder(chunk, divisor) });
  }

  const interleaved: number[] = [];
  for (let i = 0; i < shortBlockLen + 1; i++) {
    for (let j = 0; j < blocks.length; j++) {
      // Short blocks have one fewer data codeword; skip the gap.
      if (i < blocks[j].data.length) interleaved.push(blocks[j].data[i]);
    }
  }
  for (let i = 0; i < blockEccLen; i++) {
    for (const block of blocks) interleaved.push(block.ecc[i]);
  }

  // ── Place modules, try every mask, keep the lowest penalty ──
  const builder = new MatrixBuilder(version);
  builder.drawFunctionPatterns(errorLevel);
  builder.drawCodewords(interleaved);

  let bestMask = 0;
  let bestPenalty = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    builder.applyMask(mask);
    builder.drawFormatBits(formatBits(errorLevel, mask));
    const penalty = builder.penalty();
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
    }
    builder.applyMask(mask); // XOR is its own inverse
  }

  builder.applyMask(bestMask);
  builder.drawFormatBits(formatBits(errorLevel, bestMask));

  return {
    size: builder.size,
    version,
    errorLevel,
    mask: bestMask,
    modules: builder.modules,
  };
}
