import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  DAILY_GOAL,
  dueIds,
  exportProgress,
  importProgress,
  loadProgress,
  streakDays,
  todayCount,
} from "../utils/progress";
import styles from "./TodayPanel.module.css";

export default function TodayPanel() {
  const [progress, setProgress] = useState(loadProgress);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const due = dueIds(progress).length;
  const today = todayCount(progress);
  const streak = streakDays(progress);
  const goalPct = Math.min(100, Math.round((today / DAILY_GOAL) * 100));

  const onExport = () => {
    const blob = new Blob([exportProgress()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "learn-tamil-progress.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      setProgress(importProgress(await file.text()));
      setMessage("Progress imported.");
    } catch {
      setMessage("That file isn't a Learn Tamil progress file.");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <section className={styles.panel} aria-label="Today">
      <div className={styles.stat}>
        <span className={styles.value}>🔥 {streak}</span>
        <span className={styles.label}>day streak</span>
      </div>
      <div className={styles.stat}>
        <span className={styles.value}>
          {today}/{DAILY_GOAL}
        </span>
        <span className={styles.label}>answers today</span>
        <div className={styles.bar} aria-hidden>
          <div className={styles.fill} style={{ width: `${goalPct}%` }} />
        </div>
      </div>
      <div className={styles.stat}>
        <span className={styles.value}>{due}</span>
        <span className={styles.label}>due for review</span>
        <Link to="/review" className={styles.review}>
          {due > 0 ? "Review now" : "Review"}
        </Link>
      </div>
      <div className={styles.tools}>
        <button type="button" onClick={onExport}>
          Export progress
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}>
          Import
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => void onImport(e.target.files?.[0])}
        />
        {message && <span role="status">{message}</span>}
      </div>
    </section>
  );
}
