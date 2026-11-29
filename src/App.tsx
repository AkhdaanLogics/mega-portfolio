import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SceneProvider, useScene } from '@/hooks/useScene';
import CustomCursor from '@/components/CustomCursor';
import Loader from '@/components/Loader';
import Navigation from '@/components/Navigation';
import Hero from '@/scenes/Hero';
import Flythrough from '@/scenes/Flythrough';
import Projects from '@/scenes/Projects';
import Contact from '@/scenes/Contact';

gsap.registerPlugin(ScrollTrigger);

function AppShell() {
  const { reduced } = useScene();

  useEffect(() => {
    if (reduced) return;

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const rafCallback = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(rafCallback);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(rafCallback);
      lenis.destroy();
    };
  }, [reduced]);

  return (
    <div className="app">
      <CustomCursor />
      <Loader />
      <Navigation />
      <main>
        <Hero />
        <Flythrough />
        <Projects />
      </main>
      <Contact />
    </div>
  );
}

export default function App() {
  return (
    <SceneProvider>
      <AppShell />
    </SceneProvider>
  );
}
