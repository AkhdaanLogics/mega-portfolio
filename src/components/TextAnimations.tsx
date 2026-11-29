import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useScene } from '@/hooks/useScene';

gsap.registerPlugin(ScrollTrigger);

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#_';

/**
 * Scramble Decode animation for technical labels, roles, and telemetry.
 */
export function ScrambleText({
  text,
  delay = 0,
  className = '',
}: {
  text: string;
  delay?: number;
  className?: string;
}) {
  const { reduced } = useScene();
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (reduced) {
      setDisplay(text);
      return;
    }

    let frame = 0;
    let timer = 0;
    const totalFrames = Math.max(18, text.length * 1.4);

    const startTimer = window.setTimeout(() => {
      const tick = () => {
        frame += 1;
        const progress = frame / totalFrames;
        const revealed = Math.floor(progress * text.length);

        const next = text
          .split('')
          .map((ch, idx) => {
            if (ch === ' ') return ' ';
            if (idx < revealed) return ch;
            return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          })
          .join('');

        setDisplay(next);
        if (frame < totalFrames) {
          timer = requestAnimationFrame(tick);
        } else {
          setDisplay(text);
        }
      };
      timer = requestAnimationFrame(tick);
    }, delay);

    return () => {
      window.clearTimeout(startTimer);
      cancelAnimationFrame(timer);
    };
  }, [text, delay, reduced]);

  return <span className={className}>{display}</span>;
}

/**
 * Word Stagger + Mask Rise animation for taglines and sublines.
 */
export function WordStagger({
  text,
  className = '',
  delay = 0.7,
  onScroll = false,
}: {
  text: string;
  className?: string;
  delay?: number;
  onScroll?: boolean;
}) {
  const { reduced } = useScene();
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reduced || !containerRef.current) return;
    const ctx = gsap.context(() => {
      const words = containerRef.current!.querySelectorAll('.ws-word');
      gsap.fromTo(
        words,
        { yPercent: 115, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.045,
          delay: onScroll ? 0 : delay,
          ease: 'power3.out',
          scrollTrigger: onScroll
            ? { trigger: containerRef.current, start: 'top 85%', once: true }
            : undefined,
        },
      );
    }, containerRef);

    return () => ctx.revert();
  }, [delay, onScroll, reduced]);

  const words = text.split(' ');
  return (
    <span ref={containerRef} className={className}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom">
          <span className="ws-word inline-block">{word}&nbsp;</span>
        </span>
      ))}
    </span>
  );
}

/**
 * Split Halves + Mask Rise animation for the giant Hero display name.
 */
export function SplitHalvesHeading({
  lines,
  className = '',
}: {
  lines: string[];
  className?: string;
}) {
  const { reduced } = useScene();
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (reduced || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.sh-line',
        { yPercent: 100, opacity: 0, scale: 0.96 },
        {
          yPercent: 0,
          opacity: 1,
          scale: 1,
          duration: 1.0,
          stagger: 0.14,
          delay: 0.35,
          ease: 'power4.out',
        },
      );
    }, ref);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <h1 ref={ref} className={className}>
      {lines.map((line) => (
        <span key={line} className="block overflow-hidden">
          <span className="sh-line block">{line}</span>
        </span>
      ))}
    </h1>
  );
}

/**
 * Outline-to-Fill + Zoom Punch heading triggered on scroll.
 */
export function OutlineFillHeading({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const { reduced } = useScene();
  const ref = useRef<HTMLHeadingElement>(null);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    if (reduced || !ref.current) {
      setFilled(true);
      return;
    }

    const st = ScrollTrigger.create({
      trigger: ref.current,
      start: 'top 80%',
      once: true,
      onEnter: () => {
        setFilled(true);
        gsap.fromTo(
          ref.current,
          { scale: 0.92 },
          { scale: 1, duration: 0.65, ease: 'back.out(1.4)' },
        );
      },
    });

    return () => st.kill();
  }, [reduced]);

  return (
    <h2
      ref={ref}
      className={`anim-outline-fill ${filled ? 'anim-outline-fill--active' : ''} ${className}`}
      style={{ fontFamily: 'var(--font-display)' }}
    >
      {text}
    </h2>
  );
}
