import { CONSONANTS, UYIRMEI, VOWELS, type Letter } from "./tamilScript";
import { VOCAB_DECKS, type VocabDeck } from "./vocabulary";
import { PHRASE_DECKS } from "./phrases";
import { playLetterSound, playTamilPhrase } from "../utils/speech";

/** Anything that can be quizzed: a letter, a word or a phrase. */
export type QuizItem = {
  id: string;
  kind: "letter" | "word" | "phrase";
  tamil: string;
  roman: string;
  english: string;
  play: () => void;
};

export function letterItem(l: Letter): QuizItem {
  return {
    id: l.id,
    kind: "letter",
    tamil: l.glyph,
    roman: l.roman,
    english: l.roman,
    play: () => playLetterSound(l),
  };
}

export function deckItems(deck: VocabDeck, kind: "word" | "phrase"): QuizItem[] {
  return deck.groups.flatMap((g) =>
    g.items.map((it) => ({
      id: it.id,
      kind,
      tamil: it.tamil,
      roman: it.roman,
      english: it.english,
      play: () => playTamilPhrase(it.tamil),
    })),
  );
}

let registry: Map<string, QuizItem> | undefined;

/** Every quizzable item by id, for mixed review sessions. */
export function allQuizItems(): Map<string, QuizItem> {
  if (!registry) {
    const items = [
      ...[...VOWELS, ...CONSONANTS, ...UYIRMEI].map(letterItem),
      ...VOCAB_DECKS.flatMap((d) => deckItems(d, "word")),
      ...PHRASE_DECKS.flatMap((d) => deckItems(d, "phrase")),
    ];
    registry = new Map(items.map((i) => [i.id, i]));
  }
  return registry;
}
