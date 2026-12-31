// Safe client-side syllable splitter fallback.
// Once AI merges lib/ai/syllabify.js, swap callers to import { syllabify } from "@/lib/ai/syllabify".
export function splitWordIntoSyllables(word) {
  const clean = String(word || "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

  if (!clean) return [];
  if (clean.length <= 3) return [clean];

  const regex = /[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?/gi;
  const parts = clean.match(regex);
  if (!parts || parts.length === 0) return [clean];

  // Merge tiny trailing single consonant into previous syllable
  if (parts.length > 1 && !/[aeiouy]/i.test(parts[parts.length - 1])) {
    const last = parts.pop();
    parts[parts.length - 1] += last;
  }

  return parts;
}
