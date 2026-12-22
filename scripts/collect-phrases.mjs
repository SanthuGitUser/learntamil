/**
 * Collect every Tamil phrase the app speaks (vocab, phrases, dialogues,
 * grammar examples) into scripts/phrases.json as { key: text }, for
 * scripts/generate-audio.py --only phrases.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "vite";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const server = await createServer({ root, logLevel: "error", server: { middlewareMode: true }, appType: "custom" });
try {
  const load = (p) => server.ssrLoadModule(p);
  const { phraseKey, grammarExampleSpeech } = await load("/src/utils/phraseKey.ts");
  const { VOCAB_DECKS } = await load("/src/data/vocabulary.ts");
  const { PHRASE_DECKS } = await load("/src/data/phrases.ts");
  const { DIALOGUES } = await load("/src/data/dialogues.ts");
  const { GRAMMAR_TOPICS } = await load("/src/data/tamilGrammar.ts");

  const texts = [];
  for (const deck of [...VOCAB_DECKS, ...PHRASE_DECKS])
    for (const g of deck.groups) for (const item of g.items) texts.push(item.tamil);
  for (const d of DIALOGUES) for (const line of d.lines) texts.push(line.tamil);
  for (const t of GRAMMAR_TOPICS)
    for (const s of t.sections) for (const ex of s.examples ?? []) texts.push(grammarExampleSpeech(ex.tamil));

  const out = {};
  for (const text of texts) {
    const key = phraseKey(text);
    if (out[key] && out[key] !== text.trim()) throw new Error(`Hash collision: ${key}`);
    out[key] = text.trim();
  }
  const dest = path.join(root, "scripts", "phrases.json");
  fs.writeFileSync(dest, JSON.stringify(out, null, 2) + "\n");
  console.log(`collect-phrases: ${Object.keys(out).length} unique phrases → scripts/phrases.json`);
} finally {
  await server.close();
}
