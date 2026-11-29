import { Suspense, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { about, heroConfig } from '@/content';
import { useScene } from '@/hooks/useScene';
import HeroHead from '@/components/HeroHead';
import { SceneErrorBoundary } from '@/components/ErrorBoundary';
import { SplitHalvesHeading } from '@/components/TextAnimations';

gsap.registerPlugin(ScrollTrigger);

function HeroFallback() {
  return (
    <div
      className="flex h-full w-full items-center justify-center"
      aria-label="Static robotic neural core graphic"
    >
      <svg width="260" height="260" viewBox="0 0 260 260" fill="none" aria-hidden="true">
        <rect x="76" y="54" width="108" height="120" rx="22" stroke="currentColor" strokeOpacity="0.4" />
        <rect x="92" y="96" width="76" height="14" rx="4" stroke="currentColor" strokeOpacity="0.85" />
        <circle cx="130" cy="114" r="56" stroke="currentColor" strokeOpacity="0.2" strokeDasharray="4 4" />
        <path d="M84 205 L100 180 H160 L176 205" stroke="currentColor" strokeOpacity="0.45" />
      </svg>
    </div>
  );
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const backdropNameRef = useRef<HTMLDivElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const portalFlashRef = useRef<HTMLDivElement>(null);
  const hudCueRef = useRef<HTMLDivElement>(null);

  const {
    scannerRef,
    heroProgressRef,
    portalBlendRef,
    webglSupported,
    reduced,
    quality,
    palette,
  } = useScene();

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

        // 1. Giant name parallax scale & fade out sebelum masuk kepala robot
        if (backdropNameRef.current) {
          const nameOpacity = Math.max(0, 1 - p * 2.4);
          backdropNameRef.current.style.opacity = String(nameOpacity);
          backdropNameRef.current.style.transform = `scale(${1 + p * 0.24}) translateY(${-p * 30}px)`;
        }

        // 2. Scroll cue fade out cepat saat user mulai scroll
        if (hudCueRef.current) {
          hudCueRef.current.style.opacity = String(Math.max(0, 1 - p * 5));
          hudCueRef.current.style.transform = `translate(-50%, ${p * 24}px)`;
        }

        // 3. Visor portal flash memuncak saat kamera menembus visor (p ~ 0.55 - 0.92)
        const flashPhase = Math.max(0, Math.min(1, (p - 0.55) / 0.45));
        const flashBell = Math.sin(flashPhase * Math.PI);
        if (portalFlashRef.current) {
          portalFlashRef.current.style.opacity = String(flashBell * 0.85);
          portalFlashRef.current.style.transform = `scale(${0.8 + flashPhase * 1.1})`;
        }

        // 4. Seamless handoff ke Flythrough Canvas yang sudah terparkir tepat di belakang (-100vh)
        const handoff = Math.max(0, Math.min(1, (p - 0.72) / 0.28));
        portalBlendRef.current = handoff;

        if (canvasWrapRef.current) {
          canvasWrapRef.current.style.opacity = String(1 - handoff);
          canvasWrapRef.current.style.transform = `scale(${1 + handoff * 0.08})`;
        }

        if (stickyRef.current) {
          stickyRef.current.style.backgroundColor = handoff > 0.01 ? 'transparent' : 'var(--bg)';
          stickyRef.current.style.pointerEvents = handoff > 0.85 ? 'none' : 'auto';
        }
      },
    });

    return () => st.kill();
  }, [heroProgressRef, portalBlendRef, reduced]);

  const updatePointer = (clientX: number, clientY: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / Math.min(rect.height, window.innerHeight)) * 2 - 1);
    scannerRef.current = { x: nx, y: ny, active: true };
  };

  const nameParts = about.name.toUpperCase().split(' ');

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="hero"
      aria-label="Hero — Inside the Machine"
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
      onMouseLeave={() => {
        scannerRef.current.active = false;
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) updatePointer(t.clientX, t.clientY);
      }}
      onTouchMove={(e) => {
        const t = e.touches[0];
        if (t) updatePointer(t.clientX, t.clientY);
      }}
      onTouchEnd={() => {
        scannerRef.current.active = false;
      }}
    >
      <div ref={stickyRef} className="hero__sticky">
        {/* Layer 1: Giant Name positioned ABOVE & BEHIND the centered 3D robot head */}
        <div ref={backdropNameRef} className="hero__backdrop-name">
          <SplitHalvesHeading lines={nameParts} className="hero__giant-name" />
        </div>

        {/* Layer 2: Centered 3D Robot AI Bust */}
        <div ref={canvasWrapRef} className="hero__canvas-wrap">
          {webglSupported && !reduced ? (
            <SceneErrorBoundary fallback={<HeroFallback />}>
              <Canvas
                dpr={quality === 'high' ? [1, 2] : [1, 1.5]}
                camera={{ position: [0, 0.08, 3.85], fov: 40 }}
                gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
              >
                <ambientLight intensity={0.55} />
                <directionalLight position={[-2.8, 3.8, 3.2]} intensity={1.35} color={palette.fg} />
                <directionalLight position={[3.0, 0.8, 1.8]} intensity={0.48} color={palette.fg} />
                <directionalLight position={[0.0, 2.5, -3.5]} intensity={0.7} color={palette.fg} />
                <Suspense fallback={null}>
                  <HeroHead source={heroConfig.source} glbPath={heroConfig.glbPath} />
                </Suspense>
              </Canvas>
            </SceneErrorBoundary>
          ) : (
            <HeroFallback />
          )}
        </div>

        {/* Layer 3: Optic Visor Portal Glow saat masuk kepala robot */}
        <div ref={portalFlashRef} className="hero__portal-flash" aria-hidden="true" />

        {/* Layer 4: Minimal Scroll Cue */}
        <div ref={hudCueRef} className="hero__hud-cue" aria-hidden="true">
          <span>Scroll to Enter Neural Core</span>
          <div className="hero__hud-cue-line" />
        </div>
      </div>
    </section>
  );
}