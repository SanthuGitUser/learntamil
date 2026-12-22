import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./TraceCanvas.module.css";

const SIZE = 280;
const PEN = 14;
const FONT = `600 ${Math.round(SIZE * 0.62)}px "Noto Sans Tamil", "Latha", sans-serif`;

/** Draw the glyph centered into ctx (used for the guide and for scoring masks). */
function drawGlyph(ctx: CanvasRenderingContext2D, glyph: string, style: string, outline = 0) {
  ctx.font = FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = style;
  ctx.fillText(glyph, SIZE / 2, SIZE / 2);
  if (outline > 0) {
    ctx.strokeStyle = style;
    ctx.lineWidth = outline;
    ctx.lineJoin = "round";
    ctx.strokeText(glyph, SIZE / 2, SIZE / 2);
  }
}

function alphaMask(draw: (ctx: CanvasRenderingContext2D) => void): Uint8ClampedArray {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const ctx = c.getContext("2d")!;
  draw(ctx);
  return ctx.getImageData(0, 0, SIZE, SIZE).data;
}

/**
 * Score a tracing: coverage = share of the glyph the ink covers,
 * precision = share of the ink that stays near the glyph.
 */
export function scoreTrace(glyph: Uint8ClampedArray, near: Uint8ClampedArray, ink: Uint8ClampedArray) {
  let glyphPx = 0;
  let covered = 0;
  let inkPx = 0;
  let inside = 0;
  for (let i = 3; i < glyph.length; i += 4) {
    const g = glyph[i] > 128;
    const k = ink[i] > 128;
    if (g) glyphPx++;
    if (g && k) covered++;
    if (k) {
      inkPx++;
      if (near[i] > 128) inside++;
    }
  }
  const coverage = glyphPx ? covered / glyphPx : 0;
  const precision = inkPx ? inside / inkPx : 0;
  return { coverage, precision, score: coverage + precision ? (2 * coverage * precision) / (coverage + precision) : 0 };
}

export default function TraceCanvas({ glyph }: { glyph: string }) {
  const guideRef = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const clear = useCallback(() => {
    const ink = inkRef.current?.getContext("2d");
    ink?.clearRect(0, 0, SIZE, SIZE);
    setResult(null);
  }, []);

  useEffect(() => {
    const ctx = guideRef.current?.getContext("2d");
    if (!ctx) return;
    const paint = () => {
      ctx.clearRect(0, 0, SIZE, SIZE);
      drawGlyph(ctx, glyph, "rgba(148, 163, 184, 0.28)");
    };
    paint();
    // Repaint once the web font is ready so the guide uses Noto Sans Tamil.
    void document.fonts?.ready.then(paint);
    clear();
  }, [glyph, clear]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = point(e);
    onMove(e);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = inkRef.current?.getContext("2d");
    if (!ctx || !last.current) return;
    const p = point(e);
    ctx.strokeStyle = "#e8a838";
    ctx.lineWidth = PEN;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };

  const onUp = () => {
    drawing.current = false;
    last.current = null;
  };

  const check = () => {
    const inkCtx = inkRef.current?.getContext("2d");
    if (!inkCtx) return;
    const ink = inkCtx.getImageData(0, 0, SIZE, SIZE).data;
    const glyphMask = alphaMask((c) => drawGlyph(c, glyph, "#000"));
    const nearMask = alphaMask((c) => drawGlyph(c, glyph, "#000", PEN * 1.6));
    const { coverage, precision, score } = scoreTrace(glyphMask, nearMask, ink);
    const pct = Math.round(score * 100);
    let tip = "Great tracing!";
    if (coverage < 0.6) tip = "Try to cover the whole letter.";
    else if (precision < 0.7) tip = "Stay closer to the guide lines.";
    setResult(`${pct}% match — ${tip}`);
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.stack}>
        <canvas ref={guideRef} width={SIZE} height={SIZE} className={styles.canvas} aria-hidden />
        <canvas
          ref={inkRef}
          width={SIZE}
          height={SIZE}
          className={`${styles.canvas} ${styles.ink}`}
          aria-label={`Trace the letter ${glyph}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
      </div>
      <div className={styles.controls}>
        <button type="button" onClick={check}>
          Check
        </button>
        <button type="button" onClick={clear}>
          Clear
        </button>
      </div>
      {result && (
        <p className={styles.result} role="status">
          {result}
        </p>
      )}
    </div>
  );
}
