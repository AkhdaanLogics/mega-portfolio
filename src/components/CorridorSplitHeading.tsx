/* =====================================================================
   FILE: src/components/CorridorSplitHeading.tsx
   Hero giant name — splits into corridor on scroll (CSS 3D transforms)
   Top word (MUHAMMAD) goes up/back, bottom word (AKHDAAN) goes down/back
   Driven by heroProgressRef (0 → 1) from useScene
   ===================================================================== */

import { useEffect, useRef, useState } from 'react';
import { useScene } from '@/hooks/useScene';

const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

interface CorridorSplitHeadingProps {
  topText: string;
  bottomText: string;
  className?: string;
}

export default function CorridorSplitHeading({ topText, bottomText, className }: CorridorSplitHeadingProps) {
  const { heroProgressRef, reduced } = useScene();
  const topRef = useRef<HTMLSpanElement>(null);
  const bottomRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number>(0);
  const [progress, setProgress] = useState(0);

  // Smooth progress interpolation for CSS transforms
  useEffect(() => {
    if (reduced) {
      setProgress(1);
      return;
    }

    const tick = () => {
      const target = heroProgressRef.current;
      setProgress((prev) => {
        const next = prev + (target - prev) * 0.12; // damping
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [heroProgressRef, reduced]);

  // Compute transforms based on eased progress
  const p = easeInOutCubic(progress);

  // Top word (MUHAMMAD) - moves up, back, rotates
  const topY = -35 * p; // vh
  const topZ = -800 * p; // px
  const topScale = 1 - 0.5 * p;
  const topRotX = 25 * p; // deg (rotate around X axis - tilts forward)
  const topOpacity = 1 - 0.8 * p;

  // Bottom word (AKHDAAN) - moves down, back, rotates
  const bottomY = 35 * p; // vh
  const bottomZ = -800 * p; // px
  const bottomScale = 1 - 0.5 * p;
  const bottomRotX = -25 * p; // deg
  const bottomOpacity = 1 - 0.8 * p;

  const topTransform = `translateY(${topY}vh) translateZ(${topZ}px) scale(${topScale}) rotateX(${topRotX}deg)`;
  const bottomTransform = `translateY(${bottomY}vh) translateZ(${bottomZ}px) scale(${bottomScale}) rotateX(${bottomRotX}deg)`;

  return (
    <div className={`hero__corridor-text ${className || ''}`} aria-hidden="true">
      <span
        ref={topRef}
        className="hero__split-word hero__split-word--top"
        style={{
          transform: topTransform,
          opacity: topOpacity,
        }}
      >
        {topText}
      </span>
      <span
        ref={bottomRef}
        className="hero__split-word hero__split-word--bottom"
        style={{
          transform: bottomTransform,
          opacity: bottomOpacity,
        }}
      >
        {bottomText}
      </span>
    </div>
  );
}