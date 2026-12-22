import type { Letter } from "../data/tamilScript";
import phraseManifest from "../data/phraseAudioManifest.json";
import { phraseKey } from "./phraseKey";

const PHRASE_AUDIO = new Set(phraseManifest as string[]);

/** Fired on window when Tamil audio could not be played on this device. */
export const AUDIO_UNAVAILABLE_EVENT = "tamil-audio-unavailable";

function reportUnavailable(): void {
  window.dispatchEvent(new Event(AUDIO_UNAVAILABLE_EVENT));
}

function hasTamilVoice(): boolean | undefined {
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return undefined; // not loaded yet: try anyway
  return voices.some((v) => v.lang.toLowerCase().startsWith("ta"));
}

let currentAudio: HTMLAudioElement | null = null;

/** Bundled MP3 path when we have pre-generated Tamil speech. */
export function getLetterAudioUrl(letter: Pick<Letter, "id">): string | undefined {
  const base = import.meta.env.BASE_URL;
  // Uyirmei ids ("c-ka-v-aa") also start with "c-", so check them first.
  if (letter.id.includes("-v-")) return `${base}audio/uyirmei/${letter.id}.mp3`;
  if (letter.id.startsWith("v-")) return `${base}audio/vowels/${letter.id}.mp3`;
  if (letter.id.startsWith("c-")) return `${base}audio/consonants/${letter.id}.mp3`;
  return undefined;
}

export function speakTamil(text: string): void {
  if (!("speechSynthesis" in window) || hasTamilVoice() === false) {
    reportUnavailable();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ta-IN";
  utterance.rate = 0.8;
  window.speechSynthesis.speak(utterance);
}

function stopAudio(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
}

async function playAudioFile(url: string, fallbackText: string): Promise<void> {
  stopAudio();
  window.speechSynthesis?.cancel();

  const audio = new Audio(url);
  audio.volume = 1;
  currentAudio = audio;

  const fallback = () => speakTamil(fallbackText);
  audio.addEventListener("error", fallback, { once: true });

  try {
    await audio.play();
  } catch {
    fallback();
  }
}

function fallbackTextFor(letter: Letter): string {
  return letter.speakText ?? letter.glyph;
}

/** Play recorded letter audio when available; otherwise browser TTS. */
export function playLetterSound(letter: Letter): void {
  const url = getLetterAudioUrl(letter);
  const fallback = fallbackTextFor(letter);
  if (url) {
    void playAudioFile(`${url}?v=4`, fallback);
    return;
  }
  speakTamil(fallback);
}

/** Bundled MP3 path for a phrase, if one was generated. */
export function getPhraseAudioUrl(text: string): string | undefined {
  const key = phraseKey(text);
  return PHRASE_AUDIO.has(key) ? `${import.meta.env.BASE_URL}audio/phrases/${key}.mp3` : undefined;
}

/** Play a Tamil word or sentence: bundled audio when available, else browser TTS. */
export function playTamilPhrase(text: string): void {
  const url = getPhraseAudioUrl(text);
  if (url) {
    void playAudioFile(url, text);
    return;
  }
  speakTamil(text);
}
