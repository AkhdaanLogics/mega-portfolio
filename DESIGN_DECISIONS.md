# Design Decisions — Inside the Machine

## 1. Strict 60 / 30 / 10 Color System
- **Navy (`#14213D`, 60%)**: Page backgrounds, 3D scene backgrounds, depth fog, and sticky overlays.
- **Cream (`#F4EDE0`, 30%)**: All typography, procedural marble bust, neural network nodes/edges, particle clouds, glass card borders, and custom cursor.
- **Coral (`#FF6B5B`, 10% max)**: Reserved strictly for primary call-to-action buttons (`Hire Me`, `View Projects`, `Live Demo`, `Contact Me`) with `#14213D` navy text for WCAG AA contrast. No coral is used on particles, links, icons, borders, or decorative accents.

## 2. How the 5 Animations Map to the Concept
1. **Interactive Head Reveal (`src/scenes/Hero.tsx`, `src/components/HeroHead.tsx`, `src/shaders/skull.*.glsl`)**:
   - The procedural SDF classical bust represents the human exterior; moving the pointer (or touch-drag / idle loop) projects a circular scanner in head-space that dissolves the marble skin to reveal the glowing cream neural network inside the cranium.
2. **Particle Disintegration (`src/shaders/particles.*.glsl`)**:
   - As the visitor scrolls out of the hero, `uProgress` drives a staggered dissolve from the curly hair cap down through the face and shoulders, streaming 32k surface-sampled cream particles toward the camera to form the flythrough tunnel.
3. **3D Page Flythrough (`src/scenes/Flythrough.tsx`, `src/lib/spline.ts`)**:
   - ScrollTrigger drives the camera along a `CatmullRomCurve3` through 4 neural network layers (`About`, `Skills & Stack`, `Experience`, `Research`), surrounded by forward-propagating data pulses and a mono corner HUD (`LAYER 01 / 05` + depth %).
4. **Parallax (`src/components/ParallaxBackdrop.tsx`)**:
   - Faint architectural grid lines and large outlined cream typography (`INTELLIGENCE`, `DATA`, `MODEL`) move at distinct `data-speed` rates on scroll alongside subtle desktop mouse parallax.
5. **Pinned Section (`src/scenes/Projects.tsx`)**:
   - The `Selected Work` section pins via GSAP ScrollTrigger (`pin: true, scrub`) and advances through the 4-stage ML pipeline (`DATA → TRAIN → EVALUATE → DEPLOY`), swapping project cards, horizontal progress, and mono metrics.

## 3. Accessibility & Fallbacks
- `prefers-reduced-motion: reduce` disables Lenis smooth scroll, custom cursor, 3D flythrough, and ScrollTrigger pinning, rendering a clean static navy/cream layout.
- `SceneErrorBoundary` + WebGL capability detection render static SVG/card fallbacks if WebGL is unavailable.
