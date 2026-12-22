const STORAGE_KEY = "learn-tamil-progress";

/** Leitner box state for one item (letter, word or phrase id). */
export type SrsEntry = { box: number; due: number };

export type Progress = {
  studied: Record<string, boolean>;
  quizBest: Record<string, number>;
  /** Spaced-repetition state per item id. */
  srs: Record<string, SrsEntry>;
  /** Answers given per local day, keyed YYYY-MM-DD. */
  activity: Record<string, number>;
};

export const DAILY_GOAL = 20;

/** Days until the next review for each Leitner box. */
const BOX_DAYS = [0, 1, 2, 4, 8, 16, 32];
const DAY = 24 * 60 * 60 * 1000;
const RETRY_AFTER_MISS = 10 * 60 * 1000;

const defaultProgress = (): Progress => ({
  studied: {},
  quizBest: {},
  srs: {},
  activity: {},
});

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    return { ...defaultProgress(), ...JSON.parse(raw) };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage full or unavailable (private mode): progress just isn't kept.
  }
}

export function markStudied(id: string): Progress {
  const p = loadProgress();
  p.studied[id] = true;
  saveProgress(p);
  return p;
}

export function setQuizBest(section: string, score: number): Progress {
  const p = loadProgress();
  const prev = p.quizBest[section] ?? 0;
  if (score > prev) p.quizBest[section] = score;
  saveProgress(p);
  return p;
}

export function countStudied(ids: string[]): number {
  const p = loadProgress();
  return ids.filter((id) => p.studied[id]).length;
}

export function dayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Record one quiz answer: updates the item's Leitner box and today's activity. */
export function recordAnswer(id: string, correct: boolean, now = Date.now()): Progress {
  const p = loadProgress();
  const prev = p.srs[id];
  if (correct) {
    const box = Math.min((prev?.box ?? 0) + 1, BOX_DAYS.length - 1);
    p.srs[id] = { box, due: now + BOX_DAYS[box] * DAY };
  } else {
    p.srs[id] = { box: 0, due: now + RETRY_AFTER_MISS };
  }
  p.studied[id] = true;
  const today = dayKey(new Date(now));
  p.activity[today] = (p.activity[today] ?? 0) + 1;
  saveProgress(p);
  return p;
}

export function dueIds(p: Progress, now = Date.now()): string[] {
  return Object.entries(p.srs)
    .filter(([, e]) => e.due <= now)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id]) => id);
}

/** Consecutive days with activity, ending today (or yesterday if today has none yet). */
export function streakDays(p: Progress, now = new Date()): number {
  const day = new Date(now);
  if (!p.activity[dayKey(day)]) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (p.activity[dayKey(day)]) {
    streak++;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}

export function todayCount(p: Progress, now = new Date()): number {
  return p.activity[dayKey(now)] ?? 0;
}

/** Download-friendly snapshot of all progress. */
export function exportProgress(): string {
  return JSON.stringify(loadProgress(), null, 2);
}

/** Replace progress with an exported snapshot. Throws on invalid input. */
export function importProgress(json: string): Progress {
  const data = JSON.parse(json);
  if (!data || typeof data !== "object" || typeof data.studied !== "object") {
    throw new Error("Not a Learn Tamil progress file");
  }
  const p = { ...defaultProgress(), ...data } as Progress;
  saveProgress(p);
  return p;
}
