import { useEffect, useRef, useState } from 'react';
import { siteName } from '@/content';
import { useScene } from '@/hooks/useScene';

const STAGES = [
  { at: 0, label: 'FORGING CHASSIS & CRANIUM' },
  { at: 30, label: 'CALIBRATING OPTIC VISOR' },
  { at: 62, label: 'BOOTING NEURAL CORTEX' },
  { at: 90, label: 'SYSTEMS ONLINE' },
];

/**
 * Robot Blueprint Assembly Loader:
 * Animates the schematic assembly of the robot bust while giving the browser
 * time to load fonts, compile shaders, and build the procedural 3D geometry.
 */
export default function Loader() {
  const { reduced, palette } = useScene();
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [hidden, setHidden] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (reduced) {
      setProgress(100);
      setExiting(true);
      const t = window.setTimeout(() => setHidden(true), 120);
      return () => window.clearTimeout(t);
    }

    let fontsReady = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        fontsReady = true;
      });
    } else {
      fontsReady = true;
    }

    const start = performance.now();
    const minDuration = 1900;
    let raf = 0;
    let exitTimer = 0;

    const tick = () => {
      const elapsed = performance.now() - start;
      const raw = Math.min(1, elapsed / minDuration);
      const capped = fontsReady ? raw : Math.min(0.92, raw);
      const pct = Math.round(capped * 100);
      setProgress(pct);

      if (capped < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setExiting(true);
        exitTimer = window.setTimeout(() => setHidden(true), 600);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(exitTimer);
    };
  }, [reduced]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduced) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 220;
    const h = 220;
    canvas.width = w;
    canvas.height = h;
    const cx = w / 2;
    const cy = h / 2 - 6;

    let raf = 0;
    const start = performance.now();

    const draw = () => {
      const t = (performance.now() - start) / 1000;
      const p = Math.min(1, t / 1.85);
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = palette.fg;
      ctx.fillStyle = palette.fg;

      // Blueprint measurement crosshairs
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, 12);
      ctx.lineTo(cx, h - 12);
      ctx.moveTo(18, cy);
      ctx.lineTo(w - 18, cy);
      ctx.stroke();
      ctx.restore();

      // Stage 1: Outer cranium & jaw blueprint (0.0 -> 0.4)
      const s1 = Math.min(1, p / 0.35);
      ctx.save();
      ctx.globalAlpha = 0.75 * s1;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(cx - 38 * s1, cy - 48, 76 * s1, 84, [32, 32, 16, 16]);
      ctx.stroke();

      // Shoulders & neck struts
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 36);
      ctx.lineTo(cx - 22, cy + 60);
      ctx.lineTo(cx - 56 * s1, cy + 74);
      ctx.moveTo(cx + 16, cy + 36);
      ctx.lineTo(cx + 22, cy + 60);
      ctx.lineTo(cx + 56 * s1, cy + 74);
      ctx.stroke();
      ctx.restore();

      // Stage 2: Optic visor & side sensor pods (0.3 -> 0.65)
      if (p > 0.28) {
        const s2 = Math.min(1, (p - 0.28) / 0.32);
        ctx.save();
        ctx.globalAlpha = 0.9 * s2;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - 28 * s2, cy - 16, 56 * s2, 14);
        // Glowing visor slit
        ctx.fillRect(cx - 22 * s2, cy - 11, 44 * s2, 4);
        // Side ear sensor pods
        ctx.strokeRect(cx - 46, cy - 22, 8, 28 * s2);
        ctx.strokeRect(cx + 38, cy - 22, 8, 28 * s2);
        ctx.restore();
      }

      // Stage 3: Rotating gyroscopic halo + neural core (0.58 -> 1.0)
      if (p > 0.55) {
        const s3 = Math.min(1, (p - 0.55) / 0.35);
        ctx.save();
        ctx.translate(cx, cy - 4);
        ctx.rotate(t * 1.4);
        ctx.globalAlpha = 0.45 * s3;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 68 * s3, 22 * s3, 0.3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-t * 2.4);
        ctx.beginPath();
        ctx.ellipse(0, 0, 62 * s3, 20 * s3, -0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (!exiting) raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [exiting, palette.fg, reduced]);

  if (hidden) return null;

  const activeStage =
    [...STAGES].reverse().find((s) => progress >= s.at)?.label || STAGES[0].label;

  return (
    <div
      className={`loader ${exiting ? 'loader--exit' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Assembling robot architecture"
    >
      <canvas ref={canvasRef} width={220} height={220} aria-hidden="true" />
      <div className="loader__title">{siteName}</div>
      <div className="loader__bar" aria-hidden="true">
        <div className="loader__fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="loader__meta">
        {activeStage} · {progress}%
      </div>
    </div>
  );
}
