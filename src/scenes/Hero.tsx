/* =====================================================================
   FILE: src/scenes/Hero.tsx
   Hero — Corridor Split Text + Three.js Atmosphere
   ===================================================================== */

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { about } from '@/content';
import { useScene } from '@/hooks/useScene';
import CorridorSplitHeading from '@/components/CorridorSplitHeading';
import HeroAtmosphere from '@/components/HeroAtmosphere';

gsap.registerPlugin(ScrollTrigger);

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const { heroProgressRef, reduced } = useScene();

  // Scroll progress → drives CorridorSplitHeading + fade scroll hint
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reduced) return;

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        heroProgressRef.current = p;
        if (hintRef.current) {
          hintRef.current.style.opacity = String(Math.max(0, 1 - p * 4));
        }
      },
    });

    return () => st.kill();
  }, [heroProgressRef, reduced]);

  const nameParts = about.name.toUpperCase().split(' ');
  const topText = nameParts[0] || 'MUHAMMAD';
  const bottomText = nameParts[1] || 'AKHDAAN';

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="hero"
      aria-label="Hero — Corridor Split"
    >
      <div className="hero__sticky">
        {/* Layer 1: Three.js Atmosphere (particles, tunnel rings, post-processing) */}
        <div className="hero__atmosphere">
          <HeroAtmosphere />
        </div>

        {/* Layer 2: Giant Corridor Split Text */}
        <div className="hero__corridor-wrap">
          <CorridorSplitHeading
            topText={topText}
            bottomText={bottomText}
            className="hero__giant-name"
          />
        </div>

        {/* Layer 3: Scroll hint */}
        <div className="hero__overlay" aria-hidden="true">
          <div ref={hintRef} className="hero__scroll-hint">
            <span className="hero__scroll-line" />
            <span>Scroll to enter the corridor</span>
            <span className="hero__scroll-line" />
          </div>
        </div>
      </div>
    </section>
  );
}