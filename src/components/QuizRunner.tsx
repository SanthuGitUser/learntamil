import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { QuizItem } from "../data/quizItems";
import { loadProgress, recordAnswer } from "../utils/progress";
import styles from "../pages/Quiz.module.css";

/**
 * read:   see Tamil → pick meaning (roman for letters, English for words)
 * listen: hear Tamil → pick the Tamil text
 * write:  see roman/English → pick the Tamil text
 */
export type QuizMode = "read" | "listen" | "write";

export const QUIZ_MODES: { mode: QuizMode; label: string }[] = [
  { mode: "read", label: "Read" },
  { mode: "listen", label: "Listen" },
  { mode: "write", label: "Recall" },
];

export function isQuizMode(v: string | null): v is QuizMode {
  return v === "read" || v === "listen" || v === "write";
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Due items first, then unseen, then the rest; random within each group. */
export function pickQuestions(pool: QuizItem[], count: number, now = Date.now()): QuizItem[] {
  const srs = loadProgress().srs;
  const due: QuizItem[] = [];
  const unseen: QuizItem[] = [];
  const rest: QuizItem[] = [];
  for (const item of pool) {
    const e = srs[item.id];
    if (!e) unseen.push(item);
    else if (e.due <= now) due.push(item);
    else rest.push(item);
  }
  return [...shuffle(due), ...shuffle(unseen), ...shuffle(rest)].slice(0, count);
}

function answerText(item: QuizItem, mode: QuizMode): string {
  if (mode === "read") return item.kind === "letter" ? item.roman : item.english;
  return item.tamil;
}

function promptText(item: QuizItem): string {
  return item.kind === "letter" ? item.roman : `${item.english} (${item.roman})`;
}

/** Three distractors whose answer text differs from the correct one and each other. */
function pickOptions(correct: QuizItem, pool: QuizItem[], mode: QuizMode): QuizItem[] {
  const seen = new Set([answerText(correct, mode)]);
  const others: QuizItem[] = [];
  for (const item of shuffle(pool)) {
    const t = answerText(item, mode);
    if (seen.has(t)) continue;
    seen.add(t);
    others.push(item);
    if (others.length === 3) break;
  }
  return shuffle([correct, ...others]);
}

type Props = {
  pool: QuizItem[];
  /** Distractor pool (defaults to pool). */
  optionPool?: QuizItem[];
  count: number;
  mode: QuizMode;
  /** Header content above the question. */
  header: (progress: { index: number; total: number; score: number }) => ReactNode;
  /** Result screen actions. */
  onDone?: (pct: number) => void;
  doneActions: ReactNode;
};

export default function QuizRunner({ pool, optionPool, count, mode, header, onDone, doneActions }: Props) {
  const questions = useMemo(() => pickQuestions(pool, count), [pool, count]);
  const total = questions.length;
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [missed, setMissed] = useState<QuizItem[]>([]);

  const current = questions[index];
  const options = useMemo(
    () => (current ? pickOptions(current, optionPool ?? pool, mode) : []),
    [current, optionPool, pool, mode],
  );

  useEffect(() => {
    if (current && mode === "listen") current.play();
  }, [current, mode]);

  if (total === 0) return <p className={styles.empty}>Nothing to quiz here yet.</p>;

  if (done) {
    const pct = Math.round((score / total) * 100);
    return (
      <div className={styles.result}>
        <h1>Quiz complete</h1>
        <p className={styles.score}>
          {score} / {total} ({pct}%)
        </p>
        {missed.length > 0 && (
          <div className={styles.missed}>
            <p>Review these:</p>
            <ul>
              {missed.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={m.play} className={styles.missedItem}>
                    <span className="tamil" lang="ta">{m.tamil}</span> — {promptText(m)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className={styles.actions}>{doneActions}</div>
      </div>
    );
  }

  const onPick = (id: string) => {
    if (picked || !current) return;
    setPicked(id);
    const correct = id === current.id;
    recordAnswer(current.id, correct);
    if (!correct) setMissed((m) => [...m, current]);
    else if (mode !== "listen") current.play();
    const nextScore = score + (correct ? 1 : 0);
    window.setTimeout(
      () => {
        setScore(nextScore);
        if (index + 1 >= total) {
          setDone(true);
          onDone?.(Math.round((nextScore / total) * 100));
        } else {
          setIndex((i) => i + 1);
          setPicked(null);
        }
      },
      correct ? 700 : 1400,
    );
  };

  const tamilOptions = mode !== "read";

  return (
    <>
      {header({ index, total, score })}
      <div className={styles.prompt}>
        {mode === "read" && (
          <>
            <p>{current.kind === "letter" ? "Which sound matches this letter?" : "What does this mean?"}</p>
            <span className={`${current.kind === "letter" ? styles.glyph : styles.glyphText} tamil`} lang="ta">
              {current.tamil}
            </span>
          </>
        )}
        {mode === "listen" && (
          <>
            <p>Listen, then pick what you heard</p>
            <button type="button" className={styles.replay} onClick={current.play}>
              🔊 Play again
            </button>
          </>
        )}
        {mode === "write" && (
          <>
            <p>Which Tamil matches?</p>
            <span className={styles.glyphText}>{promptText(current)}</span>
          </>
        )}
      </div>

      <div className={styles.options}>
        {options.map((opt) => {
          let state = "";
          if (picked) {
            if (opt.id === current.id) state = styles.correct;
            else if (opt.id === picked) state = styles.wrong;
          }
          return (
            <button
              key={opt.id}
              type="button"
              className={`${styles.option} ${state} ${tamilOptions ? "tamil" : ""}`}
              lang={tamilOptions ? "ta" : undefined}
              onClick={() => onPick(opt.id)}
              disabled={!!picked}
            >
              {answerText(opt, mode)}
            </button>
          );
        })}
      </div>
    </>
  );
}
