import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { buildProceduralBustGeometry } from '@/lib/bustSdf';
import { useScene } from '@/hooks/useScene';
import skullVert from '@/shaders/skull.vert.glsl?raw';
import skullFrag from '@/shaders/skull.frag.glsl?raw';
import particlesVert from '@/shaders/particles.vert.glsl?raw';
import particlesFrag from '@/shaders/particles.frag.glsl?raw';

export interface HeroHeadProps {
  source?: 'procedural' | 'glb';
  glbPath?: string;
}

function GlbBustGeometry({ glbPath, onReady }: { glbPath: string; onReady: (geo: BufferGeometry) => void }) {
  const gltf = useGLTF(glbPath);
  useEffect(() => {
    let found: BufferGeometry | null = null;
    gltf.scene.traverse((obj) => {
      if (!found && (obj as Mesh).isMesh) {
        found = (obj as Mesh).geometry.clone();
      }
    });
    if (found) onReady(found);
  }, [gltf, onReady]);
  return null;
}

export default function HeroHead({ source = 'procedural', glbPath = '/models/bust.glb' }: HeroHeadProps) {
  const { gl, camera, size } = useThree();
  const { scannerRef, heroProgressRef, quality, reduced, palette } = useScene();

  const groupRef = useRef<Group>(null);
  const outerRingRef = useRef<Mesh>(null);
  const innerRingRef = useRef<Mesh>(null);
  const coreIcoRef = useRef<Mesh>(null);
  const leftFinRef = useRef<Mesh>(null);
  const rightFinRef = useRef<Mesh>(null);
  const visorGlowRef = useRef<Mesh>(null);
  const visorPortalFrameRef = useRef<Mesh>(null);
  const pulseRef = useRef<Points>(null);

  const lerpedCursor = useRef(new Vector2(0, 0.38));
  const lerpedReveal = useRef(0.35);
  const smoothProg = useRef(0);
  const lookTarget = useMemo(() => new Vector3(), []);

  const bustGeometry = useMemo(() => buildProceduralBustGeometry(), []);

  const skullMaterial = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: skullVert,
        fragmentShader: skullFrag,
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uHeadColor: { value: new Color('#F4EDE0') },
          uCursor: { value: new Vector2(0, 0.38) },
          uCursorR: { value: 0.36 },
          uCursorP: { value: 0.45 },
          uProgress: { value: 0 },
        },
      }),
    [],
  );

  // Inner cranium neural network (nodes + edges + flowing data pulses)
  const { nodeGeo, edgeGeo, pulseGeo, pulsePairs } = useMemo(() => {
    const nodeCount = 48;
    const nodes: Vector3[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const a = (i * 2.39996) % (Math.PI * 2);
      const r = 0.07 + ((i * 0.37) % 1) * 0.24;
      const y = 0.24 + ((i * 0.29) % 1) * 0.52;
      nodes.push(new Vector3(Math.cos(a) * r, y, -0.05 + Math.sin(a) * r * 0.95));
    }

    const nodePositions = new Float32Array(nodeCount * 3);
    nodes.forEach((n, i) => {
      nodePositions[i * 3] = n.x;
      nodePositions[i * 3 + 1] = n.y;
      nodePositions[i * 3 + 2] = n.z;
    });
    const nGeo = new BufferGeometry();
    nGeo.setAttribute('position', new BufferAttribute(nodePositions, 3));

    const edgeVerts: number[] = [];
    const pairs: [Vector3, Vector3][] = [];
    for (let i = 0; i < nodeCount; i++) {
      for (let j = i + 1; j < nodeCount; j++) {
        if (nodes[i].distanceTo(nodes[j]) < 0.28) {
          edgeVerts.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
          pairs.push([nodes[i], nodes[j]]);
        }
      }
    }
    const eGeo = new BufferGeometry();
    eGeo.setAttribute('position', new BufferAttribute(new Float32Array(edgeVerts), 3));

    const pGeo = new BufferGeometry();
    pGeo.setAttribute('position', new BufferAttribute(new Float32Array(pairs.length * 3), 3));

    return { nodeGeo: nGeo, edgeGeo: eGeo, pulseGeo: pGeo, pulsePairs: pairs };
  }, []);

  // GPU Particle Disintegration cloud sampled from robot bust surface
  const particleCount = quality === 'high' ? 32000 : quality === 'medium' ? 16000 : 9000;
  const { particleGeo, particleMaterial } = useMemo(() => {
    const posAttr = bustGeometry.getAttribute('position');
    const vCount = posAttr.count;

    const positions = new Float32Array(particleCount * 3);
    const targets = new Float32Array(particleCount * 3);
    const delays = new Float32Array(particleCount);
    const randoms = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const idx = Math.floor((i / particleCount) * vCount) % vCount;
      const px = posAttr.getX(idx) + (Math.random() - 0.5) * 0.012;
      const py = posAttr.getY(idx) + (Math.random() - 0.5) * 0.012;
      const pz = posAttr.getZ(idx) + (Math.random() - 0.5) * 0.012;

      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;

      const angle = Math.atan2(py - 0.38, px) + (Math.random() - 0.5) * 0.35;
      const radius = 1.6 + Math.random() * 3.0;
      targets[i * 3] = Math.cos(angle) * radius;
      targets[i * 3 + 1] = 0.38 + Math.sin(angle) * radius;
      targets[i * 3 + 2] = 2.8 + Math.random() * 4.8;

      delays[i] = Math.min(1, Math.max(0, (0.95 - py) / 2.0));
      randoms[i] = Math.random();
    }

    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(positions, 3));
    geo.setAttribute('aTarget', new BufferAttribute(targets, 3));
    geo.setAttribute('aDelay', new BufferAttribute(delays, 1));
    geo.setAttribute('aRandom', new BufferAttribute(randoms, 1));

    const mat = new ShaderMaterial({
      vertexShader: particlesVert,
      fragmentShader: particlesFrag,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
        uColor: { value: new Color('#F4EDE0') },
      },
    });

    return { particleGeo: geo, particleMaterial: mat };
  }, [bustGeometry, particleCount, gl]);

  // Sync shader & particle colors with active theme palette
  useEffect(() => {
    skullMaterial.uniforms.uHeadColor.value.set(palette.fg);
    particleMaterial.uniforms.uColor.value.set(palette.fg);
  }, [palette.fg, skullMaterial, particleMaterial]);

  useEffect(() => {
    return () => {
      bustGeometry.dispose();
      skullMaterial.dispose();
      nodeGeo.dispose();
      edgeGeo.dispose();
      pulseGeo.dispose();
      particleGeo.dispose();
      particleMaterial.dispose();
    };
  }, [bustGeometry, skullMaterial, nodeGeo, edgeGeo, pulseGeo, particleGeo, particleMaterial]);

  const isWide = size.width >= 900;
  const robotScale = isWide ? 1.05 : 0.9;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const rawProg = reduced ? 0 : heroProgressRef.current;
    // Damped scroll interpolation agar gerakan masuk kepala robot terasa silky-smooth
    smoothProg.current += (rawProg - smoothProg.current) * 0.14;
    const prog = smoothProg.current;

    // Semakin dalam scroll, scanner reveal membuka struktur internal kepala robot
    const scrollScannerBoost = Math.min(1, prog * 1.4);
    const targetX = scannerRef.current.active ? scannerRef.current.x * 0.55 : Math.sin(t * 0.55) * 0.22;
    const targetY = scannerRef.current.active ? 0.36 + scannerRef.current.y * 0.45 : 0.38 + Math.cos(t * 0.7) * 0.13;
    lerpedCursor.current.x += (targetX - lerpedCursor.current.x) * 0.1;
    lerpedCursor.current.y += (targetY - lerpedCursor.current.y) * 0.1;

    const baseReveal = scannerRef.current.active ? 1.0 : 0.66 + 0.16 * Math.sin(t * 1.1);
    const targetReveal = Math.max(baseReveal, scrollScannerBoost);
    lerpedReveal.current += (targetReveal - lerpedReveal.current) * 0.1;

    skullMaterial.uniforms.uTime.value = t;
    skullMaterial.uniforms.uCursor.value.copy(lerpedCursor.current);
    skullMaterial.uniforms.uCursorR.value = 0.36 + prog * 0.45;
    skullMaterial.uniforms.uCursorP.value = lerpedReveal.current;
    skullMaterial.uniforms.uProgress.value = prog;

    particleMaterial.uniforms.uTime.value = t;
    particleMaterial.uniforms.uProgress.value = prog;

    // Robot bust centering & damping head rotation to 0 as camera enters visor
    const entryLock = Math.min(1, prog * 1.6);
    if (groupRef.current) {
      groupRef.current.position.x = 0;
      groupRef.current.position.y = -0.22 * (1 - entryLock) + Math.sin(t * 1.2) * 0.022 * (1 - entryLock);
      const targetRotY = (scannerRef.current.active ? scannerRef.current.x : Math.sin(t * 0.4) * 0.22) * 0.24 * (1 - entryLock);
      const targetRotX = (scannerRef.current.active ? -scannerRef.current.y : Math.cos(t * 0.35) * 0.09) * 0.12 * (1 - entryLock);
      groupRef.current.rotation.y += (targetRotY - groupRef.current.rotation.y) * 0.09;
      groupRef.current.rotation.x += (targetRotX - groupRef.current.rotation.x) * 0.09;
    }

    // SEAMLESS VISOR DIVE CAMERA:
    // Mulai di [0, 0.08, 3.85] (fov 40) -> meluncur lurus menembus visor menuju [0, 0.38, 0.20] (fov 66)
    // Arah pandang (lookAt) berakhir sejajar horisontal di [0, 0.38, -4.0] agar 100% menyatu dengan Flythrough!
    const povEase = prog * prog * (3 - 2 * prog);
    const targetCamZ = 3.85 - povEase * 3.65; // 3.85 -> 0.20
    const targetCamY = 0.08 + povEase * 0.30; // 0.08 -> 0.38
    camera.position.x += (0 - camera.position.x) * 0.16;
    camera.position.z += (targetCamZ - camera.position.z) * 0.16;
    camera.position.y += (targetCamY - camera.position.y) * 0.16;

    lookTarget.set(0, 0.14 + povEase * 0.24, -4.0);
    camera.lookAt(lookTarget);

    const persp = camera as PerspectiveCamera;
    if (persp.isPerspectiveCamera) {
      const targetFov = 40 + povEase * 26; // 40 -> 66 (cocok dengan Flythrough fov=66)
      if (Math.abs(persp.fov - targetFov) > 0.02) {
        persp.fov += (targetFov - persp.fov) * 0.16;
        persp.updateProjectionMatrix();
      }
    }

    // Gyroscopic halo rings melebar menjadi gerbang portal saat dilewati kamera
    const ringFade = Math.max(0, 1 - prog * 1.45);
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.38;
      outerRingRef.current.rotation.x = Math.PI * 0.38 * (1 - povEase) + Math.sin(t * 0.5) * 0.06 * (1 - povEase);
      outerRingRef.current.scale.setScalar(1 + povEase * 1.4);
      outerRingRef.current.visible = ringFade > 0.02;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.55;
      innerRingRef.current.rotation.y = Math.cos(t * 0.4) * 0.25 * (1 - povEase);
      innerRingRef.current.scale.setScalar(1 + povEase * 1.15);
      innerRingRef.current.visible = ringFade > 0.02;
    }

    // Inner AI core crystal berputar lebih cepat saat memasuki jaringan saraf
    if (coreIcoRef.current) {
      coreIcoRef.current.rotation.y = t * (0.7 + prog * 1.4);
      coreIcoRef.current.rotation.x = t * (0.45 + prog * 0.9);
      coreIcoRef.current.scale.setScalar(1 + povEase * 0.45);
    }

    // Articulated side telemetry fins membuka sedikit saat mode dive aktif
    const finOsc = Math.sin(t * 1.8) * 0.018;
    const finSpread = povEase * 0.14;
    if (leftFinRef.current) {
      leftFinRef.current.position.y = 0.42 + finOsc;
      leftFinRef.current.position.x = -0.47 - finSpread;
    }
    if (rightFinRef.current) {
      rightFinRef.current.position.y = 0.42 - finOsc;
      rightFinRef.current.position.x = 0.47 + finSpread;
    }

    // Optic visor membuka menjadi gerbang portal bercahaya sebelum dilewati kamera
    if (visorGlowRef.current) {
      const visorOpen = Math.min(1, Math.max(0, (prog - 0.25) / 0.45));
      visorGlowRef.current.scale.x = 0.96 + Math.sin(t * 2.5) * 0.04 + visorOpen * 1.35;
      visorGlowRef.current.scale.y = 1 + visorOpen * 4.5;
      const mat = visorGlowRef.current.material as MeshBasicMaterial;
      mat.opacity = prog < 0.72 ? 0.92 : Math.max(0, 1 - (prog - 0.72) / 0.16);
      visorGlowRef.current.visible = mat.opacity > 0.01;
    }

    if (visorPortalFrameRef.current) {
      const portalAppear = Math.sin(Math.min(1, Math.max(0, (prog - 0.35) / 0.55)) * Math.PI);
      visorPortalFrameRef.current.scale.set(
        1 + povEase * 1.8,
        1 + povEase * 2.4,
        1,
      );
      const mat = visorPortalFrameRef.current.material as MeshBasicMaterial;
      mat.opacity = portalAppear * 0.75;
      visorPortalFrameRef.current.visible = mat.opacity > 0.01;
    }

    if (pulseRef.current && pulsePairs.length > 0) {
      const attr = pulseGeo.getAttribute('position') as BufferAttribute;
      for (let i = 0; i < pulsePairs.length; i++) {
        const [a, b] = pulsePairs[i];
        const f = (t * (0.58 + prog * 0.6) + i * 0.137) % 1;
        attr.setXYZ(i, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef} scale={robotScale}>
      {source === 'glb' && (
        <GlbBustGeometry
          glbPath={glbPath}
          onReady={(geo) => {
            bustGeometry.copy(geo);
          }}
        />
      )}

      {/* Outer robotic titanium chassis */}
      <mesh geometry={bustGeometry} material={skullMaterial} />

      {/* Subtle wireframe telemetry mesh */}
      <mesh geometry={bustGeometry} scale={1.003}>
        <meshBasicMaterial color={palette.fg} wireframe transparent opacity={0.06} />
      </mesh>

      {/* Glowing optic visor strip inside visor bay */}
      <mesh ref={visorGlowRef} position={[0, 0.41, 0.34]}>
        <boxGeometry args={[0.36, 0.032, 0.025]} />
        <meshBasicMaterial color={palette.accent} transparent opacity={0.92} />
      </mesh>

      {/* Expanding portal aperture ring around visor during head entry */}
      <mesh ref={visorPortalFrameRef} position={[0, 0.38, 0.28]}>
        <ringGeometry args={[0.22, 0.245, 48]} />
        <meshBasicMaterial color={palette.accent} transparent opacity={0} />
      </mesh>

      {/* Chest reactor core glow */}
      <mesh position={[0, -0.60, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.02, 24]} />
        <meshBasicMaterial color={palette.accent} transparent opacity={0.85} />
      </mesh>

      {/* Articulated side sensor fins / antennae */}
      <mesh ref={leftFinRef} position={[-0.47, 0.42, -0.02]} rotation={[0, 0, 0.08]}>
        <boxGeometry args={[0.024, 0.28, 0.07]} />
        <meshStandardMaterial color={palette.fg} roughness={0.4} metalness={0.35} />
      </mesh>
      <mesh ref={rightFinRef} position={[0.47, 0.42, -0.02]} rotation={[0, 0, -0.08]}>
        <boxGeometry args={[0.024, 0.28, 0.07]} />
        <meshStandardMaterial color={palette.fg} roughness={0.4} metalness={0.35} />
      </mesh>

      {/* Counter-rotating gyroscopic halo rings */}
      <mesh ref={outerRingRef} position={[0, 0.38, -0.02]}>
        <torusGeometry args={[0.72, 0.008, 12, 72]} />
        <meshBasicMaterial color={palette.fg} transparent opacity={0.42} />
      </mesh>
      <mesh ref={innerRingRef} position={[0, 0.38, -0.02]} rotation={[Math.PI * 0.25, 0.4, 0]}>
        <torusGeometry args={[0.60, 0.006, 10, 64]} />
        <meshBasicMaterial color={palette.accent} transparent opacity={0.35} />
      </mesh>

      {/* Inner neural processor core (menyambut kamera saat menembus visor) */}
      <group>
        <mesh ref={coreIcoRef} position={[0, 0.38, -0.18]}>
          <icosahedronGeometry args={[0.15, 1]} />
          <meshBasicMaterial color={palette.accent} wireframe transparent opacity={0.65} />
        </mesh>
        <points geometry={nodeGeo}>
          <pointsMaterial color={palette.fg} size={0.052} sizeAttenuation transparent opacity={0.95} />
        </points>
        <lineSegments geometry={edgeGeo}>
          <lineBasicMaterial color={palette.fg} transparent opacity={0.45} />
        </lineSegments>
        <points ref={pulseRef} geometry={pulseGeo}>
          <pointsMaterial color={palette.accent} size={0.04} sizeAttenuation transparent opacity={0.98} />
        </points>
      </group>

      {/* GPU Particle Disintegration tunnel */}
      <points geometry={particleGeo} material={particleMaterial} />
    </group>
  );
}