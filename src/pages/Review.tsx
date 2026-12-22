import { useMemo } from "react";
import { Link } from "react-router-dom";
import QuizRunner from "../components/QuizRunner";
import { allQuizItems } from "../data/quizItems";
import { dueIds, loadProgress } from "../utils/progress";
import styles from "./Quiz.module.css";

const SESSION_SIZE = 20;

/** Mixed spaced-repetition session over everything that is due. */
export default function Review() {
  const pool = useMemo(() => {
    const items = allQuizItems();
    return dueIds(loadProgress())
      .map((id) => items.get(id))
      .filter((i) => i !== undefined);
  }, []);

  // Distractors come from items of the same kind so options look alike.
  const optionPool = useMemo(() => {
    const kinds = new Set(pool.map((i) => i.kind));
    return [...allQuizItems().values()].filter((i) => kinds.has(i.kind));
  }, [pool]);

  if (pool.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.result}>
          <h1>All caught up</h1>
          <p>
            Nothing is due for review. Take a quiz on letters, words or phrases — items you answer
            come back here on a spaced schedule.
          </p>
          <div className={styles.actions}>
            <Link to="/quiz/vowels" className={styles.primary}>
              Vowel quiz
            </Link>
            <Link to="/words" className={styles.secondary}>
              Word sets
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <QuizRunner
        pool={pool}
        optionPool={optionPool}
        count={SESSION_SIZE}
        mode="read"
        header={({ index, total, score }) => (
          <header className={styles.head}>
            <Link to="/" className={styles.back}>
              ← Home
            </Link>
            <h1>Review</h1>
            <p>
              Question {index + 1} of {total} · Score {score} · {pool.length} due
            </p>
          </header>
        )}
        doneActions={
          <>
            <Link to="/review" reloadDocument className={styles.primary}>
              Next batch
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
