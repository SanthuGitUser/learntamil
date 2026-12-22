import { Link } from "react-router-dom";
import { QUIZ_MODES, type QuizMode } from "./QuizRunner";
import styles from "../pages/Quiz.module.css";

export default function QuizModeTabs({ base, mode }: { base: string; mode: QuizMode }) {
  return (
    <nav className={styles.modes} aria-label="Quiz type">
      {QUIZ_MODES.map((m) => (
        <Link
          key={m.mode}
          to={`${base}?mode=${m.mode}`}
          className={m.mode === mode ? styles.modeActive : ""}
          aria-current={m.mode === mode ? "page" : undefined}
        >
          {m.label}
        </Link>
      ))}
    </nav>
  );
}
