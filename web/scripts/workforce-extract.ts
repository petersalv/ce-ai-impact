/**
 * The 2024 workforce archive (English/data/workforce-2024.zip, 169 MB) lives in
 * Git LFS, and data:build reads only a sliver of it: the "All sizes" rows of
 * each territory file, six columns of every row and the occupation mix of
 * section J. This module derives a small extract with exactly those values
 * (web/data/workforce-2024-extract.zip), so a host that clones without LFS can
 * still build, and data:build always reads the extract:
 *
 * - With the full archive (local QA), it checks the archive's SHA-256 against
 *   English/SHA256SUMS.txt, derives the extract again and fails if the
 *   committed one holds different rows.
 * - With only the LFS pointer (Vercel), it checks that the pointer names the
 *   same SHA-256 and that the extract's own hash matches its manifest.
 *
 * Run `npm run data:extract` after the archive or the read columns change.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

const WEB_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const WORKFORCE_ARCHIVE = 'data/workforce-2024.zip';
export const ARCHIVE_PATH = path.join(WEB_ROOT, '..', 'English', WORKFORCE_ARCHIVE);
export const EXTRACT_PATH = path.join(WEB_ROOT, 'data', 'workforce-2024-extract.zip');
export const EXTRACT_MANIFEST_PATH = path.join(WEB_ROOT, 'data', 'workforce-2024-extract.json');

/** Columns data:build reads from every "All sizes" row. Section J keeps all of them. */
export const READ_COLUMNS = [
  'nace',
  'activity',
  'enterprises',
  'persons_employed',
  'size',
  'geo',
] as const;

interface ExtractManifest {
  source: string;
  sourceSha256: string;
  sha256: string;
  rule: string;
}

/** Documentation entries of the archive, which data:build does not read. */
const DOC_ENTRIES = new Set(['README.md', 'columns.csv']);

const RULE =
  'Each 2024_<geo>.csv keeps its header and its "All sizes" rows. The section J row is kept verbatim; other rows keep nace, activity, enterprises, persons_employed, size and geo, with every other field left blank. README.md and columns.csv are left out.';

function splitLine(line: string): string[] {
  const fields: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ';') {
      fields.push(field);
      field = '';
    } else {
      field += ch;
    }
  }
  fields.push(field);
  return fields;
}

function joinLine(fields: string[]): string {
  return fields.map((f) => (/[";\r\n]/.test(f) ? `"${f.replace(/"/g, '""')}"` : f)).join(';');
}

/** The rows of one territory file that data:build reads, selected the way it selects them. */
export function reduceWorkforceCsv(text: string): string {
  const lines = text.split('\n');
  const header = lines[0] ?? '';
  const names = splitLine(header.replace(/\r$/, '')).map((n) => n.replace(/^\uFEFF/, '').trim());
  const keep = new Set<number>(
    READ_COLUMNS.map((column) => {
      const index = names.indexOf(column);
      if (index < 0) throw new Error(`Workforce file has no ${column} column`);
      return index;
    }),
  );
  const rows = lines.filter((line) => line.includes(';All sizes;'));
  const reduced = rows.map((line) => {
    if (line.includes(';J;')) return line;
    const cr = line.endsWith('\r') ? '\r' : '';
    const fields = splitLine(cr ? line.slice(0, -1) : line);
    return joinLine(fields.map((value, index) => (keep.has(index) ? value : ''))) + cr;
  });
  return [header, ...reduced].join('\n');
}

export function deriveExtract(archive: Uint8Array): Record<string, string> {
  const entries = unzipSync(archive);
  const extract: Record<string, string> = {};
  for (const name of Object.keys(entries).sort()) {
    if (DOC_ENTRIES.has(name)) continue;
    if (!/^2024_[A-Z0-9_]+\.csv$/.test(name)) throw new Error(`Unexpected entry ${name}`);
    extract[name] = reduceWorkforceCsv(strFromU8(entries[name]!));
  }
  return extract;
}

function sha256(bytes: Uint8Array): string {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

/** `oid sha256:` of a Git LFS pointer, or null when the file is the real archive. */
export function lfsPointerOid(head: string): string | null {
  if (!head.startsWith('version https://git-lfs.github.com/spec/v1')) return null;
  const match = /^oid sha256:([a-f0-9]{64})$/m.exec(head);
  if (!match) throw new Error('Git LFS pointer without a sha256 oid');
  return match[1]!;
}

/**
 * Bytes of the committed extract, after checking it against the archive's
 * expected SHA-256 from English/SHA256SUMS.txt (see the module comment).
 */
export function loadWorkforceExtract(expectedSha256: string): Uint8Array {
  const manifest = JSON.parse(fs.readFileSync(EXTRACT_MANIFEST_PATH, 'utf8')) as ExtractManifest;
  if (manifest.sourceSha256 !== expectedSha256) {
    throw new Error(
      `The workforce extract was made from another archive. Run npm run data:extract with the full ${WORKFORCE_ARCHIVE}.`,
    );
  }
  const extract = new Uint8Array(fs.readFileSync(EXTRACT_PATH));
  if (sha256(extract) !== manifest.sha256) {
    throw new Error('web/data/workforce-2024-extract.zip does not match its manifest.');
  }

  const archive = fs.readFileSync(ARCHIVE_PATH);
  const oid = lfsPointerOid(archive.subarray(0, 200).toString('utf8'));
  if (oid !== null) {
    if (oid !== expectedSha256) {
      throw new Error(`The Git LFS pointer for ${WORKFORCE_ARCHIVE} names another file.`);
    }
    return extract;
  }

  const actual = sha256(archive);
  if (actual !== expectedSha256) {
    throw new Error(
      `SHA-256 mismatch for ${WORKFORCE_ARCHIVE}: expected ${expectedSha256}, got ${actual}`,
    );
  }
  const derived = deriveExtract(archive);
  const committed = unzipSync(extract);
  const names = Object.keys(derived);
  const same =
    names.length === Object.keys(committed).length &&
    names.every((name) => committed[name] && strFromU8(committed[name]!) === derived[name]);
  if (!same) {
    throw new Error('The workforce extract is out of date. Run npm run data:extract.');
  }
  return extract;
}

export function writeWorkforceExtract(): ExtractManifest {
  const archive = new Uint8Array(fs.readFileSync(ARCHIVE_PATH));
  if (lfsPointerOid(Buffer.from(archive.subarray(0, 200)).toString('utf8')) !== null) {
    throw new Error(`${WORKFORCE_ARCHIVE} is a Git LFS pointer. Run git lfs pull first.`);
  }
  const derived = deriveExtract(archive);
  const files = Object.fromEntries(
    Object.entries(derived).map(([name, text]) => [name, strToU8(text)]),
  );
  const zip = zipSync(files, { level: 9, mtime: new Date('2026-12-18T00:00:00Z') });
  fs.mkdirSync(path.dirname(EXTRACT_PATH), { recursive: true });
  fs.writeFileSync(EXTRACT_PATH, zip);
  const manifest: ExtractManifest = {
    source: `English/${WORKFORCE_ARCHIVE}`,
    sourceSha256: sha256(archive),
    sha256: sha256(zip),
    rule: RULE,
  };
  fs.writeFileSync(EXTRACT_MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const manifest = writeWorkforceExtract();
  console.log(
    `[data:extract] Wrote web/data/workforce-2024-extract.zip (${(fs.statSync(EXTRACT_PATH).size / 1024).toFixed(0)} KB, sha256 ${manifest.sha256.slice(0, 12)}…) from ${manifest.source}.`,
  );
}
