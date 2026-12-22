"""Generate Tamil letter audio with Microsoft Edge TTS (run: python scripts/generate-audio.py)."""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path

try:
    import edge_tts
except ImportError:
    print("Install edge-tts: pip install edge-tts", file=sys.stderr)
    sys.exit(1)

VOICE = "ta-IN-PallaviNeural"
VOWEL_RATE = "-20%"
PHRASE_RATE = "-15%"
ROOT = Path(__file__).resolve().parent.parent / "public" / "audio"
DATA_PATH = Path(__file__).resolve().parent.parent / "src" / "data" / "pronunciation.json"
PHRASES_PATH = Path(__file__).resolve().parent / "phrases.json"
PHRASE_MANIFEST = Path(__file__).resolve().parent.parent / "src" / "data" / "phraseAudioManifest.json"

VOWELS = [
    ("v-a", "அ", "அ. அருவி."),
    ("v-aa", "ஆ", "ஆ. ஆடு."),
    ("v-i", "இ", "இ. இலை."),
    ("v-ii", "ஈ", "ஈ. ஈ."),
    ("v-u", "உ", "உ. உரல்."),
    ("v-uu", "ஊ", "ஊ. ஊஞ்சல்."),
    ("v-e", "எ", "எ. எலி."),
    ("v-ee", "ஏ", "ஏ. ஏணி."),
    ("v-ai", "ஐ", "ஐ. ஐவர்."),
    ("v-o", "ஒ", "ஒ. ஒரு."),
    ("v-oo", "ஓ", "ஓ. ஓடம்."),
    ("v-au", "ஔ", "ஔ. ஔவை."),
]

VOWEL_SIGNS = ["", "ா", "ி", "ீ", "ு", "ூ", "ெ", "ே", "ை", "ொ", "ோ", "ௌ"]

CONSONANT_ORDER = [
    "c-ka",
    "c-nga",
    "c-cha",
    "c-nya",
    "c-ta",
    "c-na-r",
    "c-tha",
    "c-na",
    "c-pa",
    "c-ma",
    "c-ya",
    "c-ra",
    "c-la",
    "c-va",
    "c-zha",
    "c-la-r",
    "c-rra",
    "c-nn",
]

CONSONANT_GLYPHS = {
    "c-ka": "க",
    "c-nga": "ங",
    "c-cha": "ச",
    "c-nya": "ஞ",
    "c-ta": "ட",
    "c-na-r": "ண",
    "c-tha": "த",
    "c-na": "ந",
    "c-pa": "ப",
    "c-ma": "ம",
    "c-ya": "ய",
    "c-ra": "ர",
    "c-la": "ல",
    "c-va": "வ",
    "c-zha": "ழ",
    "c-la-r": "ள",
    "c-rra": "ற",
    "c-nn": "ன",
}


def load_pronunciation() -> dict:
    return json.loads(DATA_PATH.read_text(encoding="utf-8"))


def uyirmei_glyph(consonant: str, vowel_index: int) -> str:
    if vowel_index == 0:
        return consonant
    if vowel_index == 9:
        return consonant + "ொ"
    if vowel_index == 10:
        return consonant + "ோ"
    if vowel_index == 11:
        return consonant + "ௌ"
    return consonant + VOWEL_SIGNS[vowel_index]


def phrase_for_glyph(glyph: str, word: str) -> str:
    return f"{glyph}. {word}."


async def write_one(text: str, out: Path, rate: str = PHRASE_RATE) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    communicate = edge_tts.Communicate(text, VOICE, rate=rate)
    # Write to a temp file and keep it only if audio arrived, so a throttled
    # or failed request never leaves an empty .mp3 that later runs would skip.
    tmp = out.with_suffix(".part")
    await communicate.save(str(tmp))
    if tmp.stat().st_size < 1024:
        tmp.unlink(missing_ok=True)
        raise RuntimeError("empty audio (service throttled?)")
    tmp.replace(out)
    print(f"  {out.relative_to(ROOT.parent.parent)}")


async def generate_vowels() -> None:
    print("Generating vowels…")
    for letter_id, _glyph, phrase in VOWELS:
        await write_one(phrase, ROOT / "vowels" / f"{letter_id}.mp3", rate=VOWEL_RATE)


async def generate_consonants(data: dict) -> None:
    print("Generating consonants (letter + word)…")
    phrases = data["consonantPhrases"]
    for c_id in CONSONANT_ORDER:
        phrase = phrases[c_id]
        await write_one(phrase, ROOT / "consonants" / f"{c_id}.mp3")


async def generate_uyirmei(data: dict) -> None:
    print("Generating 216 uyirmei (letter + word)…")
    rows = data["uyirmeiRows"]
    for ci, c_id in enumerate(CONSONANT_ORDER):
        c_glyph = CONSONANT_GLYPHS[c_id]
        row = rows[ci]
        for vi, (v_id, _, _phrase) in enumerate(VOWELS):
            letter_id = f"{c_id}-{v_id}"
            glyph = uyirmei_glyph(c_glyph, vi)
            word = row[vi]
            phrase = phrase_for_glyph(glyph, word)
            await write_one(phrase, ROOT / "uyirmei" / f"{letter_id}.mp3")


def _has_audio(path: Path) -> bool:
    return path.exists() and path.stat().st_size >= 1024


def write_phrase_manifest(phrases: dict[str, str]) -> None:
    out_dir = ROOT / "phrases"
    present = sorted(k for k in phrases if _has_audio(out_dir / f"{k}.mp3"))
    PHRASE_MANIFEST.write_text(json.dumps(present, indent=0) + "\n", encoding="utf-8")
    missing = len(phrases) - len(present)
    print(f"Manifest: {len(present)} phrases" + (f", {missing} missing (rerun to fill in)" if missing else ""))


async def generate_phrases(force: bool) -> None:
    """Words, phrases, dialogues and grammar examples (run collect-phrases first)."""
    if not PHRASES_PATH.exists():
        print("Run: node scripts/collect-phrases.mjs", file=sys.stderr)
        sys.exit(1)
    phrases: dict[str, str] = json.loads(PHRASES_PATH.read_text(encoding="utf-8"))
    out_dir = ROOT / "phrases"
    todo = [(k, t) for k, t in phrases.items() if force or not _has_audio(out_dir / f"{k}.mp3")]
    print(f"Generating {len(todo)} of {len(phrases)} phrases…")
    sem = asyncio.Semaphore(2)

    async def one(key: str, text: str) -> None:
        async with sem:
            for attempt in range(5):
                try:
                    await write_one(text, out_dir / f"{key}.mp3")
                    return
                except Exception as exc:  # network hiccups from the TTS service
                    print(f"  retry {key} ({exc})", file=sys.stderr)
                    await asyncio.sleep(5 * (attempt + 1))

    await asyncio.gather(*(one(k, t) for k, t in todo))
    # Manifest lists only keys that are current and present on disk.
    write_phrase_manifest(phrases)


async def main(target: str, force: bool = False) -> None:
    data = load_pronunciation()
    if target in ("vowels", "all"):
        await generate_vowels()
    if target in ("consonants", "all"):
        await generate_consonants(data)
    if target in ("uyirmei", "all"):
        await generate_uyirmei(data)
    if target == "manifest":
        write_phrase_manifest(json.loads(PHRASES_PATH.read_text(encoding="utf-8")))
    if target in ("phrases", "all"):
        await generate_phrases(force)
    print("Done.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--only",
        choices=("vowels", "consonants", "uyirmei", "phrases", "manifest", "all"),
        default="all",
    )
    parser.add_argument("--force", action="store_true", help="regenerate existing phrase files")
    args = parser.parse_args()
    asyncio.run(main(args.only, args.force))
