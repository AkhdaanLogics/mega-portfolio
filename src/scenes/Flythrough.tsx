import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { BufferAttribute, BufferGeometry, Group, Mesh, Points, Vector3 } from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { about, experience, research, skillGroups } from '@/content';
import { buildCurve } from '@/lib/spline';
import { useScene } from '@/hooks/useScene';
import { SceneErrorBoundary } from '@/components/ErrorBoundary';
import ParallaxBackdrop from '@/components/ParallaxBackdrop';

gsap.registerPlugin(ScrollTrigger);

const LAYER_META = [
  { id: 'about', short: '01 ABOUT', code: 'LAYER 01 / 04', title: 'About', z: -9 },
  { id: 'skills', short: '02 SKILLS', code: 'LAYER 02 / 04', title: 'Skills & Stack', z: -19 },
  { id: 'experience', short: '03 EXP', code: 'LAYER 03 / 04', title: 'Experience', z: -29 },
  { id: 'research', short: '04 RESEARCH', code: 'LAYER 04 / 04', title: 'Research & Writing', z: -39 },
];

// Waypoints bergerak 100% maju ke arah -Z dimulai tepat dari titik keluar visor robot [0, 0.38, 0.2]
const WAYPOINTS = [
  { pos: new Vector3(0, 0.38, 0.2) },
  { pos: new Vector3(-0.32, 0.32, -4.5) },
  { pos: new Vector3(0.32, 0.26, -13.5) },
  { pos: new Vector3(-0.32, 0.24, -23.5) },
  { pos: new Vector3(0.28, 0.22, -33.5) },
  { pos: new Vector3(0, 0.20, -43.5) },
];

function LayerCardContent({ index, isActive }: { index: number; isActive: boolean }) {
  const cardClass = `flythrough__card ${isActive ? 'flythrough__card--active' : 'opacity-75 scale-[0.96]'}`;

  if (index === 0) {
    return (
      <div className={cardClass}>
        <div className="flythrough__card-eyebrow">LAYER 01 · ABOUT · {about.location}</div>
        <h2 className="flythrough__card-title">{about.name}</h2>
        <p className="mb-4 text-xs leading-relaxed text-[var(--fg-muted)]">{about.bio}</p>
        <ul className="grid grid-cols-1 gap-1.5 text-xs text-[var(--fg)] sm:grid-cols-2">
          {about.focusAreas.map((area) => (
            <li key={area} className="flex items-center gap-2">
              <span className="text-[var(--accent)]" aria-hidden="true">▸</span>
              <span>{area}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className={cardClass}>
        <div className="flythrough__card-eyebrow">LAYER 02 · NEURAL CONSTELLATION</div>
        <h2 className="flythrough__card-title">Skills & Stack</h2>
        <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
          {skillGroups.map((group) => (
            <div key={group.category} className="skill-group-box">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--fg-muted)]">
                {group.category}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <span key={item} className="skill-chip">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (index === 2) {
    return (
      <div className={cardClass}>
        <div className="flythrough__card-eyebrow">LAYER 03 · TIMELINE</div>
        <h2 className="flythrough__card-title">Experience</h2>
        <div className="space-y-3 text-xs">
          {experience.map((item) => (
            <div key={item.role + item.company} className="border-l-2 border-[var(--accent)] pl-3">
              <div className="font-semibold text-[var(--fg)]">
                {item.role} · <span className="text-[var(--fg-muted)]">{item.company}</span>
              </div>
              <div className="mb-1 text-[10px] tracking-wider text-[var(--fg-subtle)]">{item.period}</div>
              <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cardClass}>
      <div className="flythrough__card-eyebrow">LAYER 04 · PUBLICATIONS</div>
      <h2 className="flythrough__card-title">Research & Writing</h2>
      <div className="space-y-3 text-xs">
        {research.map((r) => (
          <div key={r.title} className="skill-group-box">
            <div className="font-semibold text-[var(--fg)]">{r.title}</div>
            <div className="mb-1 text-[10px] tracking-wider text-[var(--accent)]">
              {r.venue} · {r.year}
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">{r.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function NeuralFlythroughRig({
  activeLayer,
  onLayerChange,
}: {
  activeLayer: number;
  onLayerChange: (idx: number, depth: number) => void;
}) {
  const { camera } = useThree();
  const { flythroughProgressRef, quality, setQuality, palette } = useScene();
  const pulseRef = useRef<Points>(null);
  const entryCoreRef = useRef<Mesh>(null);
  const layerGroupRefs = useRef<(Group | null)[]>([]);

  const smoothP = useRef(0);
  const lastReportedLayer = useRef(-1);
  const lowFpsCount = useRef(0);

  const curve = useMemo(() => buildCurve(WAYPOINTS), []);
  const lookTarget = useMemo(() => new Vector3(), []);
  const tunnelRefs = useRef<(Mesh | null)[]>([]);
  const tunnelZ = useMemo(() => [-1.5, -5.5, -11, -16, -21, -26, -31, -36, -41], []);

  // Neural nodes & forward-propagation connections spanning Z = 1 down to -45
  const { nodeGeo, edgeGeo, pulseGeo, pulsePairs } = useMemo(() => {
    const nodes: Vector3[] = [];
    for (let i = 0; i < 72; i++) {
      const z = 1 - (i / 72) * 46;
      const angle = i * 1.618 * Math.PI * 2;
      const rad = 2.4 + (i % 4) * 0.85;
      nodes.push(new Vector3(Math.cos(angle) * rad, 0.25 + Math.sin(angle) * rad * 0.65, z));
    }

    const nPos = new Float32Array(nodes.length * 3);
    nodes.forEach((n, i) => {
      nPos[i * 3] = n.x;
      nPos[i * 3 + 1] = n.y;
      nPos[i * 3 + 2] = n.z;
    });
    const nGeo = new BufferGeometry();
    nGeo.setAttribute('position', new BufferAttribute(nPos, 3));

    const edgeVerts: number[] = [];
    const pulsePairsList: [Vector3, Vector3][] = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dz = Math.abs(nodes[i].z - nodes[j].z);
        if (dz > 0.5 && dz < 8.5 && nodes[i].distanceTo(nodes[j]) < 9.2) {
          edgeVerts.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
          pulsePairsList.push([nodes[i], nodes[j]]);
        }
      }
    }

    const eGeo = new BufferGeometry();
    eGeo.setAttribute('position', new BufferAttribute(new Float32Array(edgeVerts), 3));

    const pGeo = new BufferGeometry();
    pGeo.setAttribute('position', new BufferAttribute(new Float32Array(pulsePairsList.length * 3), 3));

    return { nodeGeo: nGeo, edgeGeo: eGeo, pulseGeo: pGeo, pulsePairs: pulsePairsList };
  }, []);

  useEffect(() => {
    return () => {
      nodeGeo.dispose();
      edgeGeo.dispose();
      pulseGeo.dispose();
    };
  }, [nodeGeo, edgeGeo, pulseGeo]);

  useFrame(({ clock }, delta) => {
    if (delta > 0.035 && quality === 'high') {
      lowFpsCount.current += 1;
      if (lowFpsCount.current > 45) setQuality('medium');
    } else {
      lowFpsCount.current = Math.max(0, lowFpsCount.current - 1);
    }

    const target = Math.min(1, Math.max(0, flythroughProgressRef.current));
    smoothP.current += (target - smoothP.current) * 0.12;

    const pos = curve.getPointAt(smoothP.current);
    const tangent = curve.getTangentAt(smoothP.current);
    camera.position.copy(pos);
    lookTarget.copy(pos).addScaledVector(tangent, 6);
    camera.lookAt(lookTarget);

    // Subtle cinematic banking along spline curves
    camera.rotation.z += (-tangent.x * 0.22 - camera.rotation.z) * 0.08;

    const t = clock.getElapsedTime();

    // Inner Cranium Entry Core (melanjutkan icosahedron core dari dalam kepala robot)
    if (entryCoreRef.current) {
      entryCoreRef.current.rotation.y = t * 0.85;
      entryCoreRef.current.rotation.x = t * 0.55;
    }

    // Counter-rotate data tunnel rings
    tunnelRefs.current.forEach((ring, i) => {
      if (ring) {
        ring.rotation.z = t * (i % 2 === 0 ? 0.24 : -0.2) + i * 0.4;
      }
    });

    // Subtle floating motion pada setiap plane layer
    layerGroupRefs.current.forEach((grp, idx) => {
      if (grp) {
        grp.position.y = 0.22 + Math.sin(t * 1.1 + idx * 1.4) * 0.045;
      }
    });

    // Tentukan layer aktif berdasarkan kedekatan Z kamera dengan masing-masing plane
    let nearestIdx = 0;
    let minDist = Infinity;
    LAYER_META.forEach((layer, idx) => {
      // Titik pandang optimal berada sekitar 4.8 unit di depan masing-masing plane
      const d = Math.abs(pos.z - (layer.z + 4.8));
      if (d < minDist) {
        minDist = d;
        nearestIdx = idx;
      }
    });

    if (nearestIdx !== lastReportedLayer.current) {
      lastReportedLayer.current = nearestIdx;
      onLayerChange(nearestIdx, Math.round(smoothP.current * 100));
    }

    if (pulseRef.current && pulsePairs.length > 0) {
      const attr = pulseGeo.getAttribute('position') as BufferAttribute;
      for (let i = 0; i < pulsePairs.length; i++) {
        const [a, b] = pulsePairs[i];
        const f = (t * 0.36 + i * 0.07) % 1;
        attr.setXYZ(i, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={[palette.bg]} />
      <fog attach="fog" args={[palette.bg, 8, 36]} />
      <ambientLight intensity={0.65} />

      {/* Cranium Neural Gateway Core (menyambut langsung setelah keluar dari kepala robot) */}
      <mesh ref={entryCoreRef} position={[0, 0.38, -2.2]}>
        <icosahedronGeometry args={[0.85, 1]} />
        <meshBasicMaterial color={palette.accent} wireframe transparent opacity={0.22} />
      </mesh>

      {/* Neural network nodes, edges & forward-propagation pulses */}
      <points geometry={nodeGeo}>
        <pointsMaterial color={palette.fg} size={0.14} sizeAttenuation transparent opacity={0.85} />
      </points>
      <lineSegments geometry={edgeGeo}>
        <lineBasicMaterial color={palette.fg} transparent opacity={0.18} />
      </lineSegments>
      <points ref={pulseRef} geometry={pulseGeo}>
        <pointsMaterial color={palette.accent} size={0.1} sizeAttenuation transparent opacity={0.95} />
      </points>

      {/* Rotating data-tunnel rings */}
      {tunnelZ.map((zPos, i) => (
        <mesh
          key={zPos}
          ref={(el) => {
            tunnelRefs.current[i] = el;
          }}
          position={[0, 0.25, zPos]}
        >
          <torusGeometry args={[4.2 + (i % 2) * 0.45, 0.015, 8, 56]} />
          <meshBasicMaterial
            color={i % 3 === 0 ? palette.accent : palette.fg}
            transparent
            opacity={i === 0 ? 0.28 : 0.15}
            wireframe
          />
        </mesh>
      ))}

      {/* 4 Layer Planes (About -> Skills & Stack -> Experience -> Research & Writing) */}
      {LAYER_META.map((layer, idx) => (
        <group
          key={layer.id}
          ref={(el) => {
            layerGroupRefs.current[idx] = el;
          }}
          position={[idx % 2 === 0 ? -0.35 : 0.35, 0.22, layer.z]}
        >
          <mesh>
            <planeGeometry args={[7.6, 4.9]} />
            <meshBasicMaterial
              color={activeLayer === idx ? palette.accent : palette.fg}
              wireframe
              transparent
              opacity={activeLayer === idx ? 0.22 : 0.1}
            />
          </mesh>
          <Html transform distanceFactor={7.0} position={[0, 0, 0.12]}>
            <LayerCardContent index={idx} isActive={activeLayer === idx} />
          </Html>
        </group>
      ))}
    </>
  );
}

function StaticLayersFallback() {
  return (
    <div id="about" className="mx-auto max-w-5xl space-y-8 px-6 py-20">
      {LAYER_META.map((layer, idx) => (
        <div key={layer.id} id={layer.id === 'about' ? undefined : layer.id}>
          <LayerCardContent index={idx} isActive />
        </div>
      ))}
    </div>
  );
}

export default function Flythrough() {
  const sectionRef = useRef<HTMLElement>(null);
  const { flythroughProgressRef, webglSupported, reduced, quality } = useScene();
  const [activeLayer, setActiveLayer] = useState(0);
  const [depthPct, setDepthPct] = useState(0);
  const [hudVisible, setHudVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reduced || !webglSupported) return;

    // Trigger dimulai setelah viewport melewati fase 100vh overlap dari Hero
    // sehingga progress 0 -> 1 tepat saat kamera mulai terbang masuk ke terowongan neural!
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top+=100vh top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        flythroughProgressRef.current = self.progress;
        setDepthPct(Math.round(self.progress * 100));
        setHudVisible(self.progress > 0.01 && self.progress < 0.99);
      },
    });

    return () => st.kill();
  }, [flythroughProgressRef, reduced, webglSupported]);

  if (reduced || !webglSupported) {
    return (
      <section id="flythrough" className="relative bg-[var(--bg)]" aria-label="Neural Network Layers">
        <ParallaxBackdrop />
        <div className="relative z-10">
          <StaticLayersFallback />
        </div>
      </section>
    );
  }

  return (
    <section
      id="flythrough"
      ref={sectionRef}
      className="flythrough"
      aria-label="3D Neural Network Flythrough"
    >
      {/* Anchor untuk navigasi #about dan #skills */}
      <div id="about" className="sr-only" />
      <div id="skills" className="sr-only" />

      <div className="flythrough__sticky">
        <ParallaxBackdrop />

        <div className={`flythrough__hud ${hudVisible ? '' : 'flythrough__hud--hidden'}`}>
          <div className="flythrough__hud-top">
            <div className="hud-badge">
              <div>{LAYER_META[activeLayer].code}</div>
              <div className="hud-badge__sub">{LAYER_META[activeLayer].title}</div>
            </div>

            <div className="hud-badge text-right">
              <div>NEURAL FORWARD PASS</div>
              <div className="hud-badge__sub">DEPTH {String(depthPct).padStart(3, '0')}%</div>
            </div>
          </div>

          <div className="flythrough__hud-bottom">
            <div className="flythrough__layer-track">
              {LAYER_META.map((layer, idx) => (
                <span
                  key={layer.id}
                  className={`flythrough__layer-pill ${
                    activeLayer === idx ? 'flythrough__layer-pill--active' : ''
                  }`}
                >
                  {layer.short}
                </span>
              ))}
            </div>
          </div>
        </div>

        <SceneErrorBoundary fallback={<StaticLayersFallback />}>
          <Canvas
            dpr={quality === 'high' ? [1, 2] : [1, 1.5]}
            camera={{ position: [0, 0.38, 0.2], fov: 66 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <NeuralFlythroughRig
              activeLayer={activeLayer}
              onLayerChange={(idx, depth) => {
                setActiveLayer(idx);
                setDepthPct(depth);
              }}
            />
          </Canvas>
        </SceneErrorBoundary>
      </div>
    </section>
  );
}