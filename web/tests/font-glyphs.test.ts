import fs from 'node:fs';
import path from 'node:path';
import { brotliDecompressSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { WEB_ROOT } from '../scripts/build-data.ts';

const FONTS_DIR = path.join(WEB_ROOT, 'public', 'fonts');
const DAGGER = 0x2020;

/** Glyph ids for the given code points, read from the (3,1) format 4 cmap of a WOFF2 file. */
function glyphIds(file: string, codePoints: readonly number[]): number[] {
  const font = fs.readFileSync(file);
  if (font.toString('latin1', 0, 4) !== 'wOF2') throw Error(`${file} is not WOFF2`);
  const numTables = font.readUInt16BE(12);
  let at = 48;
  const base128 = (): number => {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = font[at++]!;
      value = value * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
    throw Error('bad UIntBase128');
  };
  let offset = 0;
  let cmap: { offset: number; length: number } | null = null;
  for (let i = 0; i < numTables; i++) {
    const flags = font[at++]!;
    const tag = (flags & 0x3f) === 63 ? font.toString('latin1', at, (at += 4)) : flags & 0x3f;
    const transform = flags >> 6;
    const origLength = base128();
    const glyfOrLoca = tag === 10 || tag === 11;
    const transformed = glyfOrLoca ? transform === 0 : transform !== 0;
    const length = transformed ? base128() : origLength;
    if (tag === 0) cmap = { offset, length };
    offset += length;
  }
  if (!cmap) throw Error(`${file} has no cmap`);
  const tables = brotliDecompressSync(font.subarray(at));
  const t = tables.subarray(cmap.offset, cmap.offset + cmap.length);
  let sub = -1;
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const rec = 4 + i * 8;
    if (t.readUInt16BE(rec) === 3 && t.readUInt16BE(rec + 2) === 1) sub = t.readUInt32BE(rec + 4);
  }
  if (sub < 0 || t.readUInt16BE(sub) !== 4) throw Error(`${file} has no (3,1) format 4 cmap`);
  const segments = t.readUInt16BE(sub + 6) / 2;
  const ends = sub + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const rangeOffsets = deltas + segments * 2;
  return codePoints.map((cp) => {
    for (let s = 0; s < segments; s++) {
      if (cp > t.readUInt16BE(ends + s * 2)) continue;
      const start = t.readUInt16BE(starts + s * 2);
      if (cp < start) return 0;
      const delta = t.readInt16BE(deltas + s * 2);
      const where = rangeOffsets + s * 2;
      const rangeOffset = t.readUInt16BE(where);
      if (rangeOffset === 0) return (cp + delta) & 0xffff;
      const glyph = t.readUInt16BE(where + rangeOffset + (cp - start) * 2);
      return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
    }
    return 0;
  });
}

describe('the † of the report notes', () => {
  const latin = fs.readdirSync(FONTS_DIR).filter((f) => /-latin-\d+-normal\.woff2$/.test(f));

  it('is drawn by every latin font file (rerun scripts/add-dagger-glyph.py after replacing fonts)', () => {
    expect(latin).toHaveLength(6);
    for (const file of latin) {
      const [dagger, letter] = glyphIds(path.join(FONTS_DIR, file), [DAGGER, 0x41]);
      expect(letter, `${file} reads as a font`).toBeGreaterThan(0);
      expect(dagger, `${file} has a glyph for U+2020`).toBeGreaterThan(0);
    }
  });

  it('never pulls a latin-ext font file', () => {
    const css = fs.readFileSync(path.join(WEB_ROOT, 'src', 'styles', 'fonts.css'), 'utf8');
    const extBlocks = css.split('@font-face').filter((b) => b.includes('-latin-ext-'));
    expect(extBlocks).toHaveLength(6);
    for (const block of extBlocks) {
      const range = /unicode-range:([^;]+);/.exec(block)![1]!;
      for (const part of range.split(',')) {
        const [lo, hi = lo] = part.trim().replace('U+', '').split('-');
        const inside = parseInt(lo!, 16) <= DAGGER && DAGGER <= parseInt(hi!, 16);
        expect(inside, `latin-ext range ${part.trim()} covers U+2020`).toBe(false);
      }
    }
  });
});
