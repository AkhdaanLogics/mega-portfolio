/* =====================================================================
   FILE: src/components/HeroAtmosphere.tsx
   Three.js ambient layer behind hero text — corridor particles,
   volumetric fog, subtle post-processing (bloom + scanlines)
   ===================================================================== */

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  Points,
  PointsMaterial,
  Vector2,
  Vector3,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { useScene } from '@/hooks/useScene';

/* ---------- Corridor Particles ---------- */

function CorridorParticles() {
  const { heroProgressRef, palette, quality } = useScene();
  const pointsRef = useRef<Points>(null);
  const timeRef = useRef(0);

  const particleCount = quality === 'high' ? 15000 : quality === 'medium' ? 8000 : 4000;

  const geo = useMemo(() => {
    const g = new BufferGeometry();
    const pos = new Float32Array(particleCount * 3);
    const vel = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      // Particles spread in a tunnel shape
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.5 + Math.random() * 4.5;
      const depth = -2 - Math.random() * 12;

      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = Math.sin(angle) * radius * 0.6;
      pos[i * 3 + 2] = depth;

      // Velocity: drift toward camera + slight swirl
      vel[i * 3] = (Math.random() - 0.5) * 0.3;
      vel[i * 3 + 1] = (Math.random() - 0.5) * 0.3;
      vel[i * 3 + 2] = 0.2 + Math.random() * 0.5; // toward camera

      sizes[i] = 0.5 + Math.random() * 1.5;
    }

    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('velocity', new BufferAttribute(vel, 3));
    g.setAttribute('size', new BufferAttribute(sizes, 1));
    return g;
  }, [particleCount]);

  useFrame((_, delta) => {
    timeRef.current += delta;
    if (!pointsRef.current) return;

    const pos = pointsRef.current.geometry.attributes.position.array as Float32Array;
    const vel = pointsRef.current.geometry.attributes.velocity.array as Float32Array;
    const p = heroProgressRef.current;

    for (let i = 0; i < pos.length; i += 3) {
      pos[i] += vel[i] * delta * (1 + p * 2);
      pos[i + 1] += vel[i + 1] * delta * (1 + p * 2);
      pos[i + 2] += vel[i + 2] * delta * (1 + p * 4); // accelerate with scroll

      // Wrap: when particle passes camera, reset far away
      if (pos[i + 2] > -1) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 1.5 + Math.random() * 4.5;
        pos[i] = Math.cos(angle) * radius;
        pos[i + 1] = Math.sin(angle) * radius * 0.6;
        pos[i + 2] = -12 - Math.random() * 5;
      }
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;

    // Fade out as text splits
    (pointsRef.current.material as PointsMaterial).opacity = 0.4 * (1 - p * 0.8);
  });

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  return (
    <points ref={pointsRef} geometry={geo}>
      <pointsMaterial
        color={palette.fg}
        size={0.02}
        sizeAttenuation
        transparent
        opacity={0.4}
        depthWrite={false}
      />
    </points>
  );
}

/* ---------- Subtle tunnel rings ---------- */

function TunnelRings() {
  const { palette } = useScene();

  const ringPositions = useMemo(() => {
    const rings: Vector3[] = [];
    for (let i = 0; i < 8; i++) {
      rings.push(new Vector3(0, 0, -2 - i * 1.8));
    }
    return rings;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    ringPositions.forEach((_ring, i) => {
      const pos = ringPositions[i];
      if (pos) {
        pos.z = -2 - ((i * 1.8 + t * 0.5) % 14);
      }
    });
  });

  return (
    <group>
      {ringPositions.map((pos, i) => (
        <mesh key={i} position={pos.toArray()}>
          <torusGeometry args={[3 + i * 0.4, 0.01, 8, 64]} />
          <meshBasicMaterial color={palette.fg} transparent opacity={0.08 + i * 0.01} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- Post-processing (bloom + subtle scanlines) ---------- */

const heroPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uProgress: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uProgress;
    varying vec2 vUv;
    
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      
      // Subtle scanlines (more intense with progress)
      float scanline = sin(vUv.y * 900.0 + uTime * 12.0) * 0.015 * (0.5 + uProgress);
      color.rgb += scanline;
      
      // Vignette
      vec2 center = vUv - 0.5;
      float dist = length(center) * 1.6;
      float vig = smoothstep(0.6, 1.0, dist) * 0.4;
      color.rgb *= (1.0 - vig);
      
      gl_FragColor = color;
    }
  `,
};

function HeroPostProcessing() {
  const { gl, scene, camera, size } = useThree();
  const { heroProgressRef } = useScene();
  const composerRef = useRef<EffectComposer | null>(null);
  const hudPassRef = useRef<ShaderPass | null>(null);

  useEffect(() => {
    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));

    const bloom = new UnrealBloomPass(new Vector2(size.width, size.height), 0.4, 0.3, 0.9);
    composer.addPass(bloom);

    const hudPass = new ShaderPass(heroPostShader);
    hudPassRef.current = hudPass;
    composer.addPass(hudPass);

    composerRef.current = composer;

    return () => {
      composer.passes.forEach((p) => {
        if (typeof (p as unknown as { dispose?: () => void }).dispose === 'function') {
          (p as unknown as { dispose: () => void }).dispose();
        }
      });
    };
  }, [gl, scene, camera, size]);

  useFrame(({ clock }) => {
    if (hudPassRef.current) {
      hudPassRef.current.uniforms.uTime.value = clock.getElapsedTime();
      hudPassRef.current.uniforms.uProgress.value = heroProgressRef.current;
    }
    if (composerRef.current) {
      composerRef.current.render();
    }
  });

  return null;
}

/* ---------- Main component ---------- */

export default function HeroAtmosphere() {
  const { palette, quality, webglSupported, reduced } = useScene();

  if (!webglSupported || reduced) return null;

  return (
    <Canvas
      frameloop="always"
      dpr={quality === 'high' ? [1, 2] : [1, 1.5]}
      camera={{ position: [0, 0, 0], fov: 75 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    >
      <color attach="background" args={[palette.bg]} />
      <fog attach="fog" args={[palette.bg, 4, 18]} />
      <ambientLight intensity={0.3} />
      <CorridorParticles />
      <TunnelRings />
      <HeroPostProcessing />
    </Canvas>
  );
}