import { Suspense, useEffect, useRef, useState } from 'react';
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
  const backdropNameRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const { scannerRef, heroProgressRef, webglSupported, reduced, quality, palette } = useScene();

  // Canvas hanya render selama hero masih relevan (hemat GPU saat sudah masuk flythrough)
  const [active, setActive] = useState(true);

  // Scroll progress -> disintegrasi bust + zoom masuk kepala + parallax nama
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
        if (backdropNameRef.current) {
          // Nama membesar & memudar seperti kamera "menembus" ke depan
          backdropNameRef.current.style.opacity = String(Math.max(0, 1 - p * 2.4));
          backdropNameRef.current.style.transform = `translateY(${p * -60}px) scale(${1 + p * 0.22})`;
        }
        if (hintRef.current) {
          hintRef.current.style.opacity = String(Math.max(0, 1 - p * 5));
        }
      },
    });

    return () => st.kill();
  }, [heroProgressRef, reduced]);

  // Matikan frameloop saat scroll sudah melewati hero (progress = 1)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reduced || !webglSupported) return;

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom bottom',
      onToggle: (self) => setActive(self.isActive),
    });

    return () => st.kill();
  }, [reduced, webglSupported]);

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
      <div className="hero__sticky">
        {/* Layer 1: Giant Name di ATAS & BELAKANG kepala robot */}
        <div ref={backdropNameRef} className="hero__backdrop-name">
          <SplitHalvesHeading lines={nameParts} className="hero__giant-name" />
        </div>

        {/* Layer 2: Robot AI bust 3D (canvas transparan) */}
        <div className="hero__canvas-wrap">
          {webglSupported && !reduced ? (
            <SceneErrorBoundary fallback={<HeroFallback />}>
              <Canvas
                frameloop={active ? 'always' : 'never'}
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

        {/* Layer 3: hint scroll */}
        <div className="hero__overlay" aria-hidden="true">
          <div ref={hintRef} className="hero__scroll-hint">
            <span className="hero__scroll-line" />
            <span>Scroll to enter the machine</span>
            <span className="hero__scroll-line" />
          </div>
        </div>
      </div>
    </section>
  );
}