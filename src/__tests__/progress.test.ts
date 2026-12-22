import { beforeEach, describe, expect, it } from "vitest";
import {
  dayKey,
  dueIds,
  importProgress,
  loadProgress,
  recordAnswer,
  saveProgress,
  streakDays,
  todayCount,
} from "../utils/progress";

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => localStorage.clear());

describe("spaced repetition", () => {
  it("moves an item up a box and schedules it later when correct", () => {
    const now = Date.UTC(2026, 0, 10);
    const p = recordAnswer("v-a", true, now);
    expect(p.srs["v-a"]).toEqual({ box: 1, due: now + DAY });
    const p2 = recordAnswer("v-a", true, now);
    expect(p2.srs["v-a"].box).toBe(2);
    expect(p2.srs["v-a"].due).toBe(now + 2 * DAY);
  });

  it("drops an item to box 0 and brings it back soon when wrong", () => {
    const now = Date.UTC(2026, 0, 10);
    recordAnswer("v-a", true, now);
    const p = recordAnswer("v-a", false, now);
    expect(p.srs["v-a"].box).toBe(0);
    expect(p.srs["v-a"].due).toBeLessThan(now + DAY);
  });

  it("lists due items oldest first", () => {
    const now = Date.UTC(2026, 0, 10);
    recordAnswer("a", false, now - 3 * DAY);
    recordAnswer("b", false, now - 5 * DAY);
    recordAnswer("c", true, now);
    expect(dueIds(loadProgress(), now)).toEqual(["b", "a"]);
  });
});

describe("activity and streaks", () => {
  it("counts answers today", () => {
    recordAnswer("x", true);
    recordAnswer("y", false);
    expect(todayCount(loadProgress())).toBe(2);
  });

  it("counts consecutive days, allowing today to be empty", () => {
    const today = new Date(2026, 5, 15, 12);
    const day = (n: number) => dayKey(new Date(2026, 5, 15 - n, 12));
    const p = loadProgress();
    p.activity = { [day(1)]: 3, [day(2)]: 1, [day(4)]: 5 };
    saveProgress(p);
    expect(streakDays(loadProgress(), today)).toBe(2);
    p.activity[day(0)] = 1;
    expect(streakDays(p, today)).toBe(3);
  });
});

describe("import", () => {
  it("rejects files that are not progress", () => {
    expect(() => importProgress('{"foo":1}')).toThrow();
    expect(() => importProgress("not json")).toThrow();
  });

  it("fills in missing fields from older exports", () => {
    const p = importProgress('{"studied":{"v-a":true},"quizBest":{}}');
    expect(p.studied["v-a"]).toBe(true);
    expect(p.srs).toEqual({});
  });
});
