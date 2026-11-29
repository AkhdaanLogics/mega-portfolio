/* =====================================================================
   FILE: src/components/Flythrough.tsx
   FIX:
   1) Layer 1 (About) tidak lagi muncul di DEPTH 000%:
      - Dikunci dengan gate `smoothstep(0.098, 0.14, p)` + posisi awal kamera
        di z = 13.5 sehingga DEPTH 000%..009% murni penerbangan lorong neural,
        dan Layer 1 mulai muncul halus tepat di DEPTH 010%.
   2) Membersihkan kotak besar abu-abu di tengah layar:
      - Radius minimum node neural diperlebar (3.6 - 6.45) membentuk koridor
        di sekeliling kartu agar tidak menabrak lensa kamera.
   3) Kartu Layer 1-4 terpusat simetris (y = 0.20) dengan proyeksi 3D -> 2D.
   ===================================================================== */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  Vector3,
} from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { about, experience, research, skillGroups } from "@/content";
import { buildCurve } from "@/lib/spline";
import { useScene } from "@/hooks/useScene";
import { SceneErrorBoundary } from "@/components/ErrorBoundary";
import ParallaxBackdrop from "@/components/ParallaxBackdrop";

gsap.registerPlugin(ScrollTrigger);

/* ---------- konstanta & helper ---------- */

const SECTION_VH = 900;
const READ_OFFSET = 5.5;
const DWELL = 0.018;
const FOV_BASE = 64;
const FOV_WARP = 26;
const WARP_END = 0.08;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

const LAYER_META = [
  { id: "about", code: "LAYER 01 / 04", title: "About", z: 0 },
  { id: "skills", code: "LAYER 02 / 04", title: "Skills & Stack", z: -14 },
  { id: "experience", code: "LAYER 03 / 04", title: "Experience", z: -28 },
  {
    id: "research",
    code: "LAYER 04 / 04",
    title: "Research & Writing",
    z: -42,
  },
];
const layerX = (idx: number) => (idx % 2 === 0 ? -0.35 : 0.35);

// Kamera mulai di z = 13.5 (lorong neural) -> mencapai z = 8.2 di DEPTH 010% -> baca Layer 1 di z = 5.5
const WAYPOINTS = [
  { pos: new Vector3(0, 0.2, 13.5) },
  { pos: new Vector3(-0.25, 0.2, 5.5) }, // baca layer 1 (About)
  { pos: new Vector3(0.55, 0.32, -1.5) },
  { pos: new Vector3(0.25, 0.2, -8.5) }, // baca layer 2 (Skills)
  { pos: new Vector3(-0.55, 0.16, -15.5) },
  { pos: new Vector3(-0.25, 0.2, -22.5) }, // baca layer 3 (Experience)
  { pos: new Vector3(0.55, 0.3, -29.5) },
  { pos: new Vector3(0.25, 0.2, -36.5) }, // baca layer 4 (Research)
  { pos: new Vector3(0, 0.2, -45.0) },
];

// Segmen ganjil = dwell (berhenti di card).
// DEPTH 000%..010%: masuk terowongan; DEPTH 010%..015%: Layer 1 muncul; DEPTH 015%..030%: dwell Layer 1
const KNOT_P = [0, 0.15, 0.3, 0.42, 0.56, 0.68, 0.8, 0.89, 1.0];
const ANCHOR_P = [0.22, 0.49, 0.74, 0.945];

function buildDwellMap(curve: { getPointAt: (u: number) => Vector3 }) {
  const readU = LAYER_META.map((layer) => {
    const target = layer.z + READ_OFFSET;
    for (let i = 0; i <= 600; i++) {
      const u = i / 600;
      if (curve.getPointAt(u).z <= target) return u;
    }
    return 1;
  });

  const U = [
    0,
    readU[0],
    Math.min(readU[0] + DWELL, readU[1] - 0.01),
    readU[1],
    Math.min(readU[1] + DWELL, readU[2] - 0.01),
    readU[2],
    Math.min(readU[2] + DWELL, readU[3] - 0.01),
    readU[3],
    Math.min(readU[3] + DWELL * 1.5, 1),
  ];

  return (p: number) => {
    const x = clamp01(p);
    for (let i = 0; i < KNOT_P.length - 1; i++) {
      if (x <= KNOT_P[i + 1]) {
        const t = (x - KNOT_P[i]) / (KNOT_P[i + 1] - KNOT_P[i]);
        const isDwell = i % 2 === 1;
        const e = isDwell ? t : t * t * (3 - 2 * t);
        return U[i] + (U[i + 1] - U[i]) * e;
      }
    }
    return U[U.length - 1];
  };
}

/* ---------- konten card ---------- */

function LayerCardContent({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="flythrough__card">
        <div className="flythrough__card-eyebrow">
          LAYER 01 · ABOUT · {about.location}
        </div>
        <h2 className="flythrough__card-title">{about.name}</h2>
        <p className="mb-4 text-xs leading-relaxed text-[var(--fg-muted)]">
          {about.bio}
        </p>
        <ul className="grid grid-cols-1 gap-1.5 text-xs text-[var(--fg)] sm:grid-cols-2">
          {about.focusAreas.map((area) => (
            <li key={area} className="flex items-center gap-2">
              <span className="text-[var(--accent)]" aria-hidden="true">
                ▸
              </span>
              <span>{area}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="flythrough__card">
        <div className="flythrough__card-eyebrow">LAYER 02 · CONSTELLATION</div>
        <h2 className="flythrough__card-title">Skills & Stack</h2>
        <div className="grid grid-cols-2 gap-3 text-xs">
          {skillGroups.map((group) => (
            <div
              key={group.category}
              className="border border-[var(--card-border)] bg-[var(--bg-elevated)] p-2.5"
            >
              <div className="mb-1.5 text-[10px] uppercase tracking-widest text-[var(--fg-muted)]">
                {group.category}
              </div>
              <div className="flex flex-wrap gap-1">
                {group.items.map((item) => (
                  <span
                    key={item}
                    className="border border-[var(--card-border-hover)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] text-[var(--fg)]"
                  >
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
      <div className="flythrough__card">
        <div className="flythrough__card-eyebrow">LAYER 03 · TIMELINE</div>
        <h2 className="flythrough__card-title">Experience</h2>
        <div className="space-y-3 text-xs">
          {experience.map((item) => (
            <div
              key={item.role + item.company}
              className="border-l-2 border-[var(--accent)] pl-3"
            >
              <div className="font-semibold text-[var(--fg)]">
                {item.role} ·{" "}
                <span className="text-[var(--fg-muted)]">{item.company}</span>
              </div>
              <div className="mb-1 text-[10px] tracking-wider text-[var(--fg-subtle)]">
                {item.period}
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flythrough__card">
      <div className="flythrough__card-eyebrow">LAYER 04 · PUBLICATIONS</div>
      <h2 className="flythrough__card-title">Research & Writing</h2>
      <div className="space-y-3 text-xs">
        {research.map((r) => (
          <div
            key={r.title}
            className="border border-[var(--card-border)] bg-[var(--bg-elevated)] p-2.5"
          >
            <div className="font-semibold text-[var(--fg)]">{r.title}</div>
            <div className="mb-1 text-[10px] tracking-wider text-[var(--accent)]">
              {r.venue} · {r.year}
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">
              {r.summary}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- PortalBridge: jembatan visual hero -> flythrough ---------- */

function PortalBridge() {
  const ref = useRef<HTMLDivElement>(null);
  const { heroProgressRef, flythroughProgressRef } = useScene();

  useEffect(() => {
    let raf = 0;
    let lastKey = "";

    const tick = () => {
      const el = ref.current;
      if (el) {
        const h = heroProgressRef.current;
        const f = flythroughProgressRef.current;
        const enter = smoothstep(0.68, 1, h);
        const exit = smoothstep(0, WARP_END + 0.02, f);
        const o = enter * (1 - exit);
        const s = 0.45 + 1.25 * enter + 1.1 * exit;
        const key = `${o.toFixed(3)}|${s.toFixed(3)}`;
        if (key !== lastKey) {
          lastKey = key;
          el.style.opacity = o.toFixed(3);
          el.style.transform = `scale(${s.toFixed(3)})`;
          el.style.visibility = o < 0.003 ? "hidden" : "visible";
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [heroProgressRef, flythroughProgressRef]);

  return <div ref={ref} className="portal-bridge" aria-hidden="true" />;
}

/* ---------- rig 3D + sinkronisasi proyeksi kartu ---------- */

function NeuralFlythroughRig({
  onLayerChange,
  cardRefs,
}: {
  onLayerChange: (idx: number) => void;
  cardRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
}) {
  const { camera, size } = useThree();
  const { flythroughProgressRef, quality, setQuality, palette } = useScene();
  const pulseRef = useRef<Points>(null);

  const smoothP = useRef(0);
  const lastReportedLayer = useRef(-1);
  const lowFpsCount = useRef(0);

  const planeMats = useRef<(MeshBasicMaterial | null)[]>([]);
  const tunnelRefs = useRef<(Mesh | null)[]>([]);

  const curve = useMemo(() => buildCurve(WAYPOINTS), []);
  const mapProgress = useMemo(() => buildDwellMap(curve), [curve]);
  const lookTarget = useMemo(() => new Vector3(), []);
  const cardCenter = useMemo(() => new Vector3(), []);
  const projVec = useMemo(() => new Vector3(), []);
  const viewVec = useMemo(() => new Vector3(), []);
  const tunnelZ = useMemo(() => [11, 4, -3, -10, -17, -24, -31, -38, -45], []);

  // Koridor neural mengelilingi area kartu (radius >= 3.6) agar tidak menghalangi lensa kamera
  const { nodeGeo, edgeGeo, pulseGeo, pairs } = useMemo(() => {
    const NODE_COUNT = 80;
    const nodes: Vector3[] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      const z = 12 - (i / NODE_COUNT) * 60;
      const angle = i * 1.618 * Math.PI * 2;
      const rad = 3.6 + (i % 4) * 0.95;
      nodes.push(
        new Vector3(
          Math.cos(angle) * rad,
          0.2 + Math.sin(angle) * rad * 0.72,
          z,
        ),
      );
    }

    const nPos = new Float32Array(nodes.length * 3);
    nodes.forEach((n, i) => {
      nPos[i * 3] = n.x;
      nPos[i * 3 + 1] = n.y;
      nPos[i * 3 + 2] = n.z;
    });
    const nGeo = new BufferGeometry();
    nGeo.setAttribute("position", new BufferAttribute(nPos, 3));

    const edgeVerts: number[] = [];
    const pairList: [Vector3, Vector3][] = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dz = Math.abs(nodes[i].z - nodes[j].z);
        if (dz > 0.5 && dz < 8.5 && nodes[i].distanceTo(nodes[j]) < 10.2) {
          edgeVerts.push(
            nodes[i].x,
            nodes[i].y,
            nodes[i].z,
            nodes[j].x,
            nodes[j].y,
            nodes[j].z,
          );
          pairList.push([nodes[i], nodes[j]]);
        }
      }
    }

    const eGeo = new BufferGeometry();
    eGeo.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(edgeVerts), 3),
    );

    const pGeo = new BufferGeometry();
    pGeo.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(pairList.length * 3), 3),
    );

    return { nodeGeo: nGeo, edgeGeo: eGeo, pulseGeo: pGeo, pairs: pairList };
  }, []);

  useEffect(() => {
    return () => {
      nodeGeo.dispose();
      edgeGeo.dispose();
      pulseGeo.dispose();
    };
  }, [nodeGeo, edgeGeo, pulseGeo]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);

    if (delta > 0.035 && quality !== "low") {
      lowFpsCount.current += 1;
      if (lowFpsCount.current > 45) {
        setQuality(quality === "high" ? "medium" : "low");
        lowFpsCount.current = 0;
      }
    } else {
      lowFpsCount.current = Math.max(0, lowFpsCount.current - 1);
    }

    const rawP = clamp01(flythroughProgressRef.current);
    smoothP.current += (rawP - smoothP.current) * (1 - Math.exp(-dt * 6.5));
    const p = smoothP.current;
    const u = mapProgress(p);

    const pos = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u);
    camera.position.copy(pos);
    lookTarget.copy(pos).addScaledVector(tangent, 6);

    let blendW = 0;
    let blendIdx = 0;
    for (let i = 0; i < LAYER_META.length; i++) {
      const dz = pos.z - LAYER_META[i].z;
      const w =
        (1 - smoothstep(0.5, 8.2, Math.abs(dz - READ_OFFSET))) *
        smoothstep(0.5, 2.5, dz);
      if (w > blendW) {
        blendW = w;
        blendIdx = i;
      }
    }
    if (blendW > 0) {
      cardCenter.set(layerX(blendIdx), 0.2, LAYER_META[blendIdx].z);
      lookTarget.lerp(cardCenter, blendW * 0.92);
    }
    camera.lookAt(lookTarget);
    camera.rotation.z +=
      (-tangent.x * 0.22 * (1 - blendW) - camera.rotation.z) * 0.08;
    camera.updateMatrixWorld();

    const persp = camera as PerspectiveCamera;
    const warp = 1 - smoothstep(0, WARP_END, p);
    const targetFov = FOV_BASE + warp * FOV_WARP;
    if (Math.abs(persp.fov - targetFov) > 0.02) {
      persp.fov = targetFov;
      persp.updateProjectionMatrix();
    }

    const t = clock.getElapsedTime();
    tunnelRefs.current.forEach((ring, i) => {
      if (ring) {
        ring.rotation.z = t * (i % 2 === 0 ? 0.22 : -0.18) + i * 0.4;
      }
    });

    // Gate ketat untuk Layer 1: baru mulai muncul saat DEPTH >= 10% (rawP >= 0.098)
    const depth10Gate = smoothstep(0.098, 0.145, Math.min(rawP, p));

    for (let i = 0; i < LAYER_META.length; i++) {
      const worldX = layerX(i);
      const worldY = 0.2;
      const worldZ = LAYER_META[i].z;

      viewVec
        .set(worldX, worldY, worldZ)
        .applyMatrix4(camera.matrixWorldInverse);
      const depth = -viewVec.z;

      const spatialO =
        depth > 0.5
          ? smoothstep(9.2, 6.2, depth) * smoothstep(1.1, 3.2, depth)
          : 0;
      const o = spatialO * (i === 0 ? depth10Gate : 1);

      const el = cardRefs.current[i];
      if (el) {
        if (o < 0.01) {
          el.style.opacity = "0";
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
        } else {
          projVec.set(worldX, worldY, worldZ).project(camera);
          const sx = projVec.x * (size.width * 0.5);
          const sy = -projVec.y * (size.height * 0.5);
          const perspScale = Math.min(
            1.18,
            Math.max(0.75, READ_OFFSET / Math.max(depth, 1.5)),
          );

          el.style.opacity = o.toFixed(3);
          el.style.visibility = "visible";
          el.style.pointerEvents = o > 0.7 ? "auto" : "none";
          el.style.transform = `translate3d(calc(-50% + ${sx.toFixed(1)}px), calc(-50% + ${sy.toFixed(1)}px), 0) scale(${perspScale.toFixed(3)})`;
        }
      }

      const m = planeMats.current[i];
      if (m) m.opacity = 0.03 + 0.16 * o;
    }

    let layerIdx = 0;
    let best = Infinity;
    for (let i = 0; i < LAYER_META.length; i++) {
      const d = Math.abs(pos.z - (LAYER_META[i].z + READ_OFFSET));
      if (d < best) {
        best = d;
        layerIdx = i;
      }
    }
    if (layerIdx !== lastReportedLayer.current) {
      lastReportedLayer.current = layerIdx;
      onLayerChange(layerIdx);
    }

    if (pulseRef.current && pairs.length > 0) {
      const attr = pulseGeo.getAttribute("position") as BufferAttribute;
      for (let i = 0; i < pairs.length; i++) {
        const [a, b] = pairs[i];
        const f = (t * 0.32 + i * 0.07) % 1;
        attr.setXYZ(
          i,
          a.x + (b.x - a.x) * f,
          a.y + (b.y - a.y) * f,
          a.z + (b.z - a.z) * f,
        );
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={[palette.bg]} />
      <fog attach="fog" args={[palette.bg, 10, 44]} />
      <ambientLight intensity={0.6} />

      <points geometry={nodeGeo}>
        <pointsMaterial
          color={palette.fg}
          size={0.11}
          sizeAttenuation
          transparent
          opacity={0.8}
        />
      </points>
      <lineSegments geometry={edgeGeo}>
        <lineBasicMaterial color={palette.fg} transparent opacity={0.18} />
      </lineSegments>
      <points ref={pulseRef} geometry={pulseGeo}>
        <pointsMaterial
          color={palette.accent}
          size={0.085}
          sizeAttenuation
          transparent
          opacity={0.95}
        />
      </points>

      {tunnelZ.map((zPos, i) => (
        <mesh
          key={zPos}
          ref={(el) => {
            tunnelRefs.current[i] = el;
          }}
          position={[0, 0.2, zPos]}
        >
          <torusGeometry args={[4.6 + (i % 2) * 0.5, 0.014, 8, 48]} />
          <meshBasicMaterial
            color={palette.fg}
            transparent
            opacity={0.14}
            wireframe
          />
        </mesh>
      ))}

      {LAYER_META.map((layer, idx) => (
        <group key={layer.id} position={[layerX(idx), 0.2, layer.z]}>
          <mesh>
            <planeGeometry args={[6.4, 4.4]} />
            <meshBasicMaterial
              ref={(m) => {
                planeMats.current[idx] = m;
              }}
              color={palette.fg}
              wireframe
              transparent
              opacity={0.03}
            />
          </mesh>
        </group>
      ))}
    </>
  );
}

function StaticLayersFallback() {
  return (
    <div id="about" className="mx-auto max-w-5xl space-y-8 px-6 py-20">
      {LAYER_META.map((layer, idx) => (
        <div key={layer.id} id={layer.id === "about" ? undefined : layer.id}>
          <LayerCardContent index={idx} />
        </div>
      ))}
    </div>
  );
}

/* ---------- section ---------- */

export default function Flythrough() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const { flythroughProgressRef, webglSupported, reduced, quality } =
    useScene();
  const [activeLayer, setActiveLayer] = useState(0);
  const [depthPct, setDepthPct] = useState(0);
  const [warm, setWarm] = useState(false);

  const handleLayerChange = useCallback(
    (idx: number) => setActiveLayer(idx),
    [],
  );

  const jumpToLayer = (idx: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top;
    const scrollable = el.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: sectionTop + scrollable * ANCHOR_P[idx],
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reduced || !webglSupported) return;

    const scrub = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        flythroughProgressRef.current = self.progress;
        setDepthPct(Math.round(self.progress * 100));
        const s = stickyRef.current;
        if (s) {
          const show = self.progress > 0.001 && self.isActive;
          s.style.visibility = show ? "visible" : "hidden";
          s.style.pointerEvents = show ? "auto" : "none";
        }
      },
    });

    const warmST = ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => setWarm(self.isActive),
    });

    return () => {
      scrub.kill();
      warmST.kill();
    };
  }, [flythroughProgressRef, reduced, webglSupported]);

  if (reduced || !webglSupported) {
    return (
      <section
        id="flythrough"
        className="relative bg-[var(--bg)]"
        aria-label="Neural Network Layers"
      >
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
      style={{ pointerEvents: "none", height: `${SECTION_VH}vh` }}
      aria-label="3D Neural Network Flythrough"
    >
      {LAYER_META.map((layer, i) => (
        <div
          key={layer.id}
          id={layer.id}
          aria-hidden="true"
          style={{
            position: "absolute",
            left: 0,
            width: 1,
            height: 1,
            top: `${(ANCHOR_P[i] * (SECTION_VH - 100)).toFixed(1)}vh`,
          }}
        />
      ))}

      <PortalBridge />

      <div
        ref={stickyRef}
        className="flythrough__sticky"
        style={{ visibility: "hidden", pointerEvents: "none" }}
      >
        <ParallaxBackdrop />

        {/* Projected 3D Layer Cards Overlay — semua mulai tersembunyi sampai DEPTH >= 010% */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 8,
            pointerEvents: "none",
            overflow: "hidden",
          }}
        >
          {LAYER_META.map((layer, idx) => (
            <div
              key={layer.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate3d(-50%, -50%, 0)",
                opacity: 0,
                visibility: "hidden",
                pointerEvents: "none",
                willChange: "transform, opacity",
              }}
            >
              <LayerCardContent index={idx} />
            </div>
          ))}
        </div>

        <div className="flythrough__hud">
          <div className="flythrough__hud-top">
            <div className="hud-badge">
              <div>{LAYER_META[activeLayer].code}</div>
              <div className="hud-badge__sub">
                {LAYER_META[activeLayer].title}
              </div>
            </div>

            <div className="hud-badge text-right">
              <div>FORWARD PASS</div>
              <div className="hud-badge__sub">
                DEPTH {String(depthPct).padStart(3, "0")}%
              </div>
            </div>
          </div>

          <div
            className="flythrough__hud-bottom"
            style={{ pointerEvents: "auto" }}
          >
            <div className="hud-rail">
              {LAYER_META.map((layer, i) => (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => jumpToLayer(i)}
                  aria-label={`Jump to ${layer.title}`}
                  className={`hud-rail__dot${i === activeLayer ? " hud-rail__dot--active" : ""}`}
                  style={{ cursor: "pointer" }}
                />
              ))}
            </div>
          </div>
        </div>

        <SceneErrorBoundary fallback={<StaticLayersFallback />}>
          <Canvas
            frameloop={warm ? "always" : "never"}
            dpr={quality === "high" ? [1, 2] : [1, 1.5]}
            camera={{ position: [0, 0.2, 13.5], fov: FOV_BASE + FOV_WARP }}
            gl={{ antialias: true, powerPreference: "high-performance" }}
          >
            <NeuralFlythroughRig
              onLayerChange={handleLayerChange}
              cardRefs={cardRefs}
            />
          </Canvas>
        </SceneErrorBoundary>
      </div>
    </section>
  );
}
