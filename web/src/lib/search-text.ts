/** Shared by the build and the browser, so both normalise search text the same way. */
export function normaliseSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Splits a heading so that its last word can stay on one line with the
 * permanent-link marker that follows it. The head keeps its trailing space.
 */
export function splitLastWord(text: string): [string, string] {
  const trimmed = text.trim();
  const index = trimmed.lastIndexOf(' ');
  if (index === -1) return ['', trimmed];
  return [trimmed.slice(0, index + 1), trimmed.slice(index + 1)];
}
