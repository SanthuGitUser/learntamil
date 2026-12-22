import { existsSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";
import { CONSONANTS, UYIRMEI, VOWELS } from "../data/tamilScript";
import { VOCAB_DECKS } from "../data/vocabulary";
import { PHRASE_DECKS } from "../data/phrases";
import { DIALOGUES } from "../data/dialogues";
import { GRAMMAR_TOPICS } from "../data/tamilGrammar";
import { allQuizItems } from "../data/quizItems";
import phraseManifest from "../data/phraseAudioManifest.json";
import { getLetterAudioUrl } from "../utils/speech";

const PUBLIC = resolve(process.cwd(), "public");

describe("script data", () => {
  it("has 12 vowels, 18 consonants, 216 uyirmei", () => {
    expect(VOWELS).toHaveLength(12);
    expect(CONSONANTS).toHaveLength(18);
    expect(UYIRMEI).toHaveLength(216);
  });

  it("covers every consonant × vowel pair exactly once", () => {
    const pairs = new Set(UYIRMEI.map((l) => `${l.consonantId}|${l.vowelId}`));
    expect(pairs.size).toBe(216);
  });

  it("has a bundled audio file for every letter", () => {
    const missing = [...VOWELS, ...CONSONANTS, ...UYIRMEI]
      .map((l) => getLetterAudioUrl(l)!.replace(/^\//, ""))
      .filter((rel) => !existsSync(resolve(PUBLIC, rel)));
    expect(missing).toEqual([]);
  });
});

describe("content ids", () => {
  it("are unique across letters, words, phrases and dialogue lines", () => {
    const ids = [
      ...[...VOWELS, ...CONSONANTS, ...UYIRMEI].map((l) => l.id),
      ...[...VOCAB_DECKS, ...PHRASE_DECKS].flatMap((d) => d.groups.flatMap((g) => g.items.map((i) => i.id))),
      ...DIALOGUES.flatMap((d) => d.lines.map((l) => l.id)),
    ];
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dupes).toEqual([]);
  });

  it("registers every letter, word and phrase for review", () => {
    expect(allQuizItems().size).toBeGreaterThan(246);
  });

  it("has no empty Tamil text", () => {
    const texts = [
      ...[...VOCAB_DECKS, ...PHRASE_DECKS].flatMap((d) => d.groups.flatMap((g) => g.items.map((i) => i.tamil))),
      ...DIALOGUES.flatMap((d) => d.lines.map((l) => l.tamil)),
      ...GRAMMAR_TOPICS.flatMap((t) => t.sections.flatMap((s) => (s.examples ?? []).map((e) => e.tamil))),
    ];
    expect(texts.filter((t) => !t.trim())).toEqual([]);
  });
});

describe("phrase audio manifest", () => {
  it("lists only files that exist", () => {
    const missing = (phraseManifest as string[]).filter(
      (k) => !existsSync(resolve(PUBLIC, "audio/phrases", `${k}.mp3`)),
    );
    expect(missing).toEqual([]);
  });
});
