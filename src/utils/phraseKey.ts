/**
 * Stable filename key for a spoken Tamil phrase. Shared by the app and
 * scripts/collect-phrases.mjs so generated MP3s line up with runtime lookups.
 */
export function normalizePhrase(text: string): string {
  return text.normalize("NFC").replace(/\s+/g, " ").trim();
}

/** FNV-1a 32-bit hash of the normalized text, as 8 hex chars. */
export function phraseKey(text: string): string {
  const s = normalizePhrase(text);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/** Grammar examples like "மரம் → மரங்கள்" speak only the part before the arrow. */
export function grammarExampleSpeech(tamil: string): string {
  return tamil.replace(/ → .*/, "");
}
