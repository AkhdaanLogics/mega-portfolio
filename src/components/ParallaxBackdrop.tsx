import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useScene } from '@/hooks/useScene';

gsap.registerPlugin(ScrollTrigger);

/**
 * Multi-layer parallax backdrop: faint grid, circuit lines, and large
 * outlined cream typography ("INTELLIGENCE", "DATA", "MODEL") with both
 * scroll speed offsets and subtle desktop mouse parallax.
 */
export default function ParallaxBackdrop() {
  const { reduced } = useScene();
  const rootRef = useRef<HTMLDivElement>(null);
  const mouseLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      const items = rootRef.current!.querySelectorAll<HTMLElement>('[data-speed]');
      items.forEach((el) => {
        const speed = parseFloat(el.dataset.speed || '0.2');
        gsap.to(el, {
          y: () => -140 * speed,
          ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      });
    }, rootRef);

    const onMouseMove = (e: MouseEvent) => {
      if (!mouseLayerRef.current) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 24;
      const ny = (e.clientY / window.innerHeight - 0.5) * 16;
      mouseLayerRef.current.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => {
      ctx.revert();
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [reduced]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Faint architectural grid */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(244,237,224,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,237,224,0.08) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />

      {/* Mouse-reactive parallax layer with outlined typography */}
      <div ref={mouseLayerRef} className="absolute inset-0 transition-transform duration-300 ease-out">
        <div className="parallax-word absolute left-[4%] top-[12%]" data-speed="0.45">
          INTELLIGENCE
        </div>
        <div className="parallax-word absolute right-[5%] top-[44%]" data-speed="0.75">
          DATA
        </div>
        <div className="parallax-word absolute left-[12%] top-[76%]" data-speed="0.35">
          MODEL
        </div>
      </div>
    </div>
  );
}
