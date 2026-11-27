/**
 * Normalizes a riddle answer so differences in casing, leading/trailing spaces,
 * repeated spaces, or trailing punctuation do not cause unfair rejections.
 */
export function normalizeAnswer(raw: string): string {
  return raw
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"()]+/g, '')
    .replace(/\s+/g, ' ');
}
