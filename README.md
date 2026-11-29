# Inside the Machine — AI / ML Engineer Portfolio

A cinematic, scroll-driven WebGL portfolio built with **Vite + React + TypeScript**, **Three.js (`@react-three/fiber` + `@react-three/drei`)**, **custom GLSL shaders**, **GSAP + ScrollTrigger**, **Lenis**, and **Tailwind CSS**.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Scripts

- `npm run dev` — start Vite dev server
- `npm run typecheck` — run strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — run ESLint across `src/`
- `npm run build` — typecheck and build production bundle to `dist/`
- `npm run preview` — preview production build locally

## Editing Portfolio Content

All copy, links, skills, experience, research, and projects live in a single file:

- `src/content.ts`

You can edit your name, role, bio, social links, CV path, skill groups, experience timeline, publications, and projects without touching any 3D, shader, or scroll code.

## Swapping the 3D Hero Bust Model

The hero bust is isolated in `src/components/HeroHead.tsx` and configured via `heroConfig` in `src/content.ts`:

```ts
export const heroConfig: { source: 'procedural' | 'glb'; glbPath: string } = {
  source: 'procedural',
  glbPath: '/models/bust.glb',
};
```

- **Default (`'procedural'`)**: Generates a classical bust via Signed Distance Fields + Surface Nets (`src/lib/bustSdf.ts`) with instanced curly hair, inner neural network, and custom GLSL scanner + disintegration shaders.
- **Custom GLB (`'glb'`)**: Place your `.glb` file at `public/models/bust.glb` and change `heroConfig.source` to `'glb'`. No animation, shader, or scroll code needs to change.

## Deployment (Vercel / Netlify)

- **Build command**: `npm run build`
- **Output directory**: `dist`

Both Vercel and Netlify auto-detect Vite projects with these defaults.

## Performance Tuning

- Particle counts in `src/components/HeroHead.tsx` automatically scale by device tier (`32,000` on desktop high, `16,000` on medium/mobile, `9,000` on low).
- `src/scenes/Flythrough.tsx` monitors frame delta and automatically steps down DPR/quality if sustained FPS drops.
- All geometries and shader materials are disposed on unmount.

## Asset & Library Credits

- 3D Bust Geometry: Procedurally generated in-code via SDF Surface Nets (`src/lib/bustSdf.ts`) — no external `.glb` or paid assets.
- Fonts: Space Grotesk & JetBrains Mono via Google Fonts.
- Libraries: Three.js, React Three Fiber, Drei, GSAP, Lenis, Tailwind CSS.
