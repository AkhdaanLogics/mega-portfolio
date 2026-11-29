import { useEffect, useRef } from 'react';
import { useScene } from '@/hooks/useScene';

/**
 * Custom cursor: cream ring + dot (strictly cream, never coral).
 * Scales on interactive elements and switches to a dashed scanner ring in #hero.
 */
export default function CustomCursor() {
  const { reduced } = useScene();
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    document.body.classList.add('has-custom-cursor');

    let rx = -100;
    let ry = -100;
    let tx = -100;
    let ty = -100;
    let raf = 0;

    const tick = () => {
      rx += (tx - rx) * 0.22;
      ry += (ty - ry) * 0.22;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onMove = (e: MouseEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      const target = e.target as HTMLElement | null;
      const ring = ringRef.current;
      if (!ring || !target) return;

      const inHero = Boolean(target.closest('#hero'));
      const isInteractive = Boolean(target.closest('a, button, [role="button"], input, textarea'));
      ring.classList.toggle('cursor-ring--scanner', inHero && !isInteractive);
      ring.classList.toggle('cursor-ring--hover', isInteractive);
      ring.style.opacity = '1';
      if (dotRef.current) dotRef.current.style.opacity = '1';
    };

    const onLeave = () => {
      if (ringRef.current) ringRef.current.style.opacity = '0';
      if (dotRef.current) dotRef.current.style.opacity = '0';
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <>
      <div ref={ringRef} className="cursor-ring" aria-hidden="true" />
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
    </>
  );
}
