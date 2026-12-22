import { useMemo } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import QuizRunner, { isQuizMode, type QuizMode } from "../components/QuizRunner";
import QuizModeTabs from "../components/QuizModeTabs";
import { deckItems } from "../data/quizItems";
import { getVocabDeck, type VocabDeck } from "../data/vocabulary";
import { getPhraseDeck } from "../data/phrases";
import { setQuizBest } from "../utils/progress";
import styles from "./Quiz.module.css";

type Props = { kind: "word" | "phrase" };

export default function DeckQuizRoute({ kind }: Props) {
  const { deckId } = useParams();
  const [params] = useSearchParams();
  const rawMode = params.get("mode");
  const mode: QuizMode = isQuizMode(rawMode) ? rawMode : "read";
  const deck = deckId ? (kind === "word" ? getVocabDeck(deckId) : getPhraseDeck(deckId)) : undefined;
  const listPath = kind === "word" ? "/words" : "/phrases";
  if (!deck) return <Navigate to={listPath} replace />;
  return <DeckQuiz key={`${deck.id}:${mode}`} deck={deck} kind={kind} mode={mode} listPath={listPath} />;
}

function DeckQuiz({
  deck,
  kind,
  mode,
  listPath,
}: Props & { deck: VocabDeck; mode: QuizMode; listPath: string }) {
  const pool = useMemo(() => deckItems(deck, kind), [deck, kind]);
  const deckPath = `${listPath}/${deck.id}`;

  return (
    <div className={styles.page}>
      <QuizRunner
        pool={pool}
        count={10}
        mode={mode}
        onDone={(pct) => setQuizBest(`${kind}:${deck.id}:${mode}`, pct)}
        header={({ index, total, score }) => (
          <header className={styles.head}>
            <Link to={deckPath} className={styles.back}>
              ← Back to {deck.titleEnglish}
            </Link>
            <h1>
              Quiz: <span className="tamil" lang="ta">{deck.titleTamil}</span>
            </h1>
            <p>
              Question {index + 1} of {total} · Score {score}
            </p>
            <QuizModeTabs base={`${deckPath}/quiz`} mode={mode} />
          </header>
        )}
        doneActions={
          <>
            <Link to={deckPath} className={styles.primary}>
              Back to set
            </Link>
            <Link to="/review" className={styles.secondary}>
              Review due items
            </Link>
          </>
        }
      />
    </div>
  );
}
