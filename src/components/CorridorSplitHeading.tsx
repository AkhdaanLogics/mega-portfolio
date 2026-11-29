/* =====================================================================
   FILE: src/components/CorridorSplitHeading.tsx
   Hero giant name — splits horizontally into corridor on scroll
   Left word (MUHAMMAD) goes left/back, right word (AKHDAAN) goes right/back
   Text is vertically stretched (tall, narrow letters)
   Driven by heroProgressRef (0 → 1) from useScene
   ===================================================================== */

import { useEffect, useRef, useState } from 'react';
import { useScene } from '@/hooks/useScene';

const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

interface CorridorSplitHeadingProps {
  leftText: string;
  rightText: string;
  className?: string;
}

export default function CorridorSplitHeading({ leftText, rightText, className }: CorridorSplitHeadingProps) {
  const { heroProgressRef, reduced } = useScene();
  const leftRef = useRef<HTMLSpanElement>(null);
  const rightRef = useRef<HTMLSpanElement>(null);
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

  // Vertical stretch factor (constant - tall narrow letters)
  const stretchY = 2.8;
  const stretchX = 0.45;

  // Left word (MUHAMMAD) - moves left, back, rotates
  const leftX = -55 * p; // vw
  const leftZ = -800 * p; // px
  const leftScale = 1 - 0.5 * p;
  const leftRotY = 35 * p; // deg
  const leftOpacity = 1 - 0.8 * p;

  // Right word (AKHDAAN) - moves right, back, rotates
  const rightX = 55 * p;
  const rightZ = -800 * p;
  const rightScale = 1 - 0.5 * p;
  const rightRotY = -35 * p;
  const rightOpacity = 1 - 0.8 * p;

  const leftTransform = `translateX(${leftX}vw) translateZ(${leftZ}px) scale(${leftScale}) rotateY(${leftRotY}deg) scaleX(${stretchX}) scaleY(${stretchY})`;
  const rightTransform = `translateX(${rightX}vw) translateZ(${rightZ}px) scale(${rightScale}) rotateY(${rightRotY}deg) scaleX(${stretchX}) scaleY(${stretchY})`;

  return (
    <div className={`hero__corridor-text ${className || ''}`} aria-hidden="true">
      <span
        ref={leftRef}
        className="hero__split-word hero__split-word--left"
        style={{
          transform: leftTransform,
          opacity: leftOpacity,
        }}
      >
        {leftText}
      </span>
      <span
        ref={rightRef}
        className="hero__split-word hero__split-word--right"
        style={{
          transform: rightTransform,
          opacity: rightOpacity,
        }}
      >
        {rightText}
      </span>
    </div>
  );
}