import { createContext, useContext, useState, useEffect, useRef } from 'react';

export type QualityTier = 'high' | 'medium' | 'low';
export type ThemeId = 'navy' | 'obsidian' | 'arctic' | 'cyber';

export interface ThemePalette {
  id: ThemeId;
  label: string;
  bg: string;
  bgDeep: string;
  fg: string;
  accent: string;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  navy: {
    id: 'navy',
    label: 'Navy',
    bg: '#0a0f1a',
    bgDeep: '#060a12',
    fg: '#f0ebe3',
    accent: '#ff6b5b',
  },
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    bg: '#08090c',
    bgDeep: '#040406',
    fg: '#e8e4df',
    accent: '#e5a93c',
  },
  cyber: {
    id: 'cyber',
    label: 'Cyber',
    bg: '#030a10',
    bgDeep: '#010508',
    fg: '#dff8fb',
    accent: '#00e5c0',
  },
  arctic: {
    id: 'arctic',
    label: 'Arctic',
    bg: '#faf8f5',
    bgDeep: '#f0ebe3',
    fg: '#0a0f1a',
    accent: '#ff6b5b',
  },
};

export interface ScannerRef {
  x: number;
  y: number;
  active: boolean;
}

interface SceneContextValue {
  reduced: boolean;
  webglSupported: boolean;
  quality: QualityTier;
  setQuality: (q: QualityTier) => void;
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  palette: ThemePalette;
  scannerRef: React.MutableRefObject<ScannerRef>;
  heroProgressRef: React.MutableRefObject<number>;
  flythroughProgressRef: React.MutableRefObject<number>;
  portalBlendRef: React.MutableRefObject<number>;
}

const SceneContext = createContext<SceneContextValue | null>(null);

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

export function SceneProvider({ children }: { children: React.ReactNode }) {
  const [reduced, setReduced] = useState(false);
  const [webglSupported] = useState(() => detectWebGL());
  const [theme, setTheme] = useState<ThemeId>('navy');
  const [quality, setQuality] = useState<QualityTier>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'medium' : 'high',
  );

  const scannerRef = useRef<ScannerRef>({ x: 0, y: 0, active: false });
  const heroProgressRef = useRef<number>(0);
  const flythroughProgressRef = useRef<number>(0);
  const portalBlendRef = useRef<number>(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(q.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    q.addEventListener('change', onChange);
    return () => q.removeEventListener('change', onChange);
  }, []);

  return (
    <SceneContext.Provider
      value={{
        reduced,
        webglSupported,
        quality,
        setQuality,
        theme,
        setTheme,
        palette: THEMES[theme],
        scannerRef,
        heroProgressRef,
        flythroughProgressRef,
        portalBlendRef,
      }}
    >
      {children}
    </SceneContext.Provider>
  );
}

export function useScene() {
  const ctx = useContext(SceneContext);
  if (!ctx) throw new Error('useScene must be used within <SceneProvider>');
  return ctx;
}