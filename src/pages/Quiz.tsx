import { useMemo } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import QuizRunner, { isQuizMode, type QuizMode } from "../components/QuizRunner";
import QuizModeTabs from "../components/QuizModeTabs";
import { letterItem } from "../data/quizItems";
import { CONSONANTS, CURRICULUM, UYIRMEI, VOWELS, type Letter } from "../data/tamilScript";
import { setQuizBest } from "../utils/progress";
import styles from "./Quiz.module.css";

type Section = "vowels" | "consonants" | "uyirmei";

const SECTIONS: readonly Section[] = ["vowels", "consonants", "uyirmei"];

const QUESTION_COUNTS: Record<Section, number> = {
  vowels: 10,
  consonants: 12,
  uyirmei: 15,
};

function isSection(value: string | undefined): value is Section {
  return SECTIONS.includes(value as Section);
}

function poolFor(section: Section): Letter[] {
  if (section === "vowels") return VOWELS;
  if (section === "consonants") return CONSONANTS;
  return UYIRMEI;
}

export default function QuizRoute() {
  const { section } = useParams();
  const [params] = useSearchParams();
  const rawMode = params.get("mode");
  const mode: QuizMode = isQuizMode(rawMode) ? rawMode : "read";
  if (!isSection(section)) return <Navigate to="/" replace />;
  // key remounts on section/mode change so each quiz starts fresh
  return <Quiz key={`${section}:${mode}`} section={section} mode={mode} />;
}

function Quiz({ section, mode }: { section: Section; mode: QuizMode }) {
  const meta = CURRICULUM.find((c) => c.slug === section) ?? CURRICULUM[0];
  const pool = useMemo(() => poolFor(section).map(letterItem), [section]);
  const bestKey = mode === "read" ? section : `${section}:${mode}`;

  return (
    <div className={styles.page}>
      <QuizRunner
        pool={pool}
        count={QUESTION_COUNTS[section]}
        mode={mode}
        onDone={(pct) => setQuizBest(bestKey, pct)}
        header={({ index, total, score }) => (
          <header className={styles.head}>
            <Link to={`/learn/${section}`} className={styles.back}>
              ← Back to lesson
            </Link>
            <h1>Quiz: {meta.subtitle}</h1>
            <p>
              Question {index + 1} of {total} · Score {score}
            </p>
            <QuizModeTabs base={`/quiz/${section}`} mode={mode} />
          </header>
        )}
        doneActions={
          <>
            <Link to={`/learn/${section}`} className={styles.primary}>
              Review letters
            </Link>
            <Link to="/" className={styles.secondary}>
              Home
            </Link>
          </>
        }
      />
    </div>
  );
}
