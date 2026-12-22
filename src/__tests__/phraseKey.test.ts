import { describe, expect, it } from "vitest";
import { grammarExampleSpeech, phraseKey } from "../utils/phraseKey";
import { scoreTrace } from "../components/TraceCanvas";

describe("phraseKey", () => {
  it("is stable and ignores whitespace differences", () => {
    expect(phraseKey("வணக்கம்")).toMatch(/^[0-9a-f]{8}$/);
    expect(phraseKey(" வணக்கம்  நண்பா ")).toBe(phraseKey("வணக்கம் நண்பா"));
    expect(phraseKey("நன்றி")).not.toBe(phraseKey("வணக்கம்"));
  });

  it("speaks only the left side of grammar arrows", () => {
    expect(grammarExampleSpeech("மரம் → மரங்கள்")).toBe("மரம்");
  });
});

describe("scoreTrace", () => {
  const mask = (on: number[]) => {
    const a = new Uint8ClampedArray(10 * 4);
    for (const i of on) a[i * 4 + 3] = 255;
    return a;
  };

  it("scores a perfect trace as 1", () => {
    const g = mask([1, 2, 3]);
    expect(scoreTrace(g, mask([0, 1, 2, 3, 4]), g).score).toBe(1);
  });

  it("scores ink far from the glyph as 0", () => {
    expect(scoreTrace(mask([1, 2]), mask([1, 2]), mask([8, 9])).score).toBe(0);
  });

  it("penalises partial coverage", () => {
    const r = scoreTrace(mask([1, 2, 3, 4]), mask([1, 2, 3, 4]), mask([1, 2]));
    expect(r.coverage).toBe(0.5);
    expect(r.precision).toBe(1);
  });
});
