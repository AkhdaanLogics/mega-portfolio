import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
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

const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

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

/**
 * Isolated, swappable Robotic AI Bust + glowing optic visor + counter-rotating
 * gyroscopic halo rings + inner neural core + GPU particle disintegration.
 */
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
  const pulseRef = useRef<Points>(null);

  const lerpedCursor = useRef(new Vector2(0, 0.38));
  const lerpedReveal = useRef(0.35);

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
    const nodeCount = 40;
    const nodes: Vector3[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const a = (i * 2.39996) % (Math.PI * 2);
      const r = 0.08 + ((i * 0.37) % 1) * 0.22;
      const y = 0.26 + ((i * 0.29) % 1) * 0.52;
      nodes.push(new Vector3(Math.cos(a) * r, y, -0.02 + Math.sin(a) * r * 0.9));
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
        if (nodes[i].distanceTo(nodes[j]) < 0.27) {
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

      const angle = Math.atan2(py, px) + (Math.random() - 0.5) * 0.4;
      const radius = 1.4 + Math.random() * 2.8;
      targets[i * 3] = Math.cos(angle) * radius;
      targets[i * 3 + 1] = Math.sin(angle) * radius;
      targets[i * 3 + 2] = 3.2 + Math.random() * 5.0;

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

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-dt * 9); // damping independen framerate
    const prog = reduced ? 0 : heroProgressRef.current;

    const targetX = scannerRef.current.active ? scannerRef.current.x * 0.55 : Math.sin(t * 0.55) * 0.22;
    const targetY = scannerRef.current.active ? 0.36 + scannerRef.current.y * 0.45 : 0.38 + Math.cos(t * 0.7) * 0.13;
    lerpedCursor.current.x += (targetX - lerpedCursor.current.x) * 0.1;
    lerpedCursor.current.y += (targetY - lerpedCursor.current.y) * 0.1;

    const targetReveal = scannerRef.current.active ? 1.0 : 0.66 + 0.16 * Math.sin(t * 1.1);
    lerpedReveal.current += (targetReveal - lerpedReveal.current) * 0.08;

    skullMaterial.uniforms.uTime.value = t;
    skullMaterial.uniforms.uCursor.value.copy(lerpedCursor.current);
    skullMaterial.uniforms.uCursorP.value = lerpedReveal.current;
    skullMaterial.uniforms.uProgress.value = prog;

    particleMaterial.uniforms.uTime.value = t;
    particleMaterial.uniforms.uProgress.value = prog;

    // Bust: makin scroll, makin diam & menghadap kamera (fokus ke dalam)
    if (groupRef.current) {
      const calm = 1 - prog;
      groupRef.current.position.x = 0;
      groupRef.current.position.y = -0.22 + Math.sin(t * 1.2) * 0.022 * calm;
      const targetRotY = (scannerRef.current.active ? scannerRef.current.x : Math.sin(t * 0.4) * 0.22) * 0.24 * calm;
      const targetRotX = (scannerRef.current.active ? -scannerRef.current.y : Math.cos(t * 0.35) * 0.09) * 0.12 * calm;
      groupRef.current.rotation.y += (targetRotY - groupRef.current.rotation.y) * 0.07;
      groupRef.current.rotation.x += (targetRotX - groupRef.current.rotation.x) * 0.07;
    }

    // ===== Scroll-to-POV: kamera MASUK ke dalam kranium, tepat di neural core =====
    const povEase = easeInOutCubic(prog);
    const targetCamZ = 3.85 - povEase * 3.8; // berakhir z = 0.05 (di dalam kepala)
    const targetCamY = 0.08 + povEase * 0.38; // berakhir y = 0.46 (tinggi neural core)
    camera.position.z += (targetCamZ - camera.position.z) * k;
    camera.position.y += (targetCamY - camera.position.y) * k;
    camera.lookAt(0, 0.46 * povEase, 0);
    // roll singkat di tengah perjalanan (kembali 0 di akhir -> nyambung ke flythrough)
    camera.rotateZ(Math.sin(prog * Math.PI) * 0.1);

    const persp = camera as PerspectiveCamera;
    if (persp.isPerspectiveCamera) {
      const targetFov = 40 + povEase * 24; // 40 -> 64 (sama dengan fov awal flythrough)
      if (Math.abs(persp.fov - targetFov) > 0.05) {
        persp.fov += (targetFov - persp.fov) * k;
        persp.updateProjectionMatrix();
      }
    }

    // Counter-rotating gyroscopic halo rings (detach/expand first on scroll)
    const ringFade = Math.max(0, 1 - prog * 1.8);
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.38;
      outerRingRef.current.rotation.x = Math.PI * 0.38 + Math.sin(t * 0.5) * 0.08;
      outerRingRef.current.scale.setScalar(1 + prog * 0.45);
      outerRingRef.current.visible = ringFade > 0.02;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.55;
      innerRingRef.current.rotation.y = Math.cos(t * 0.4) * 0.25;
      innerRingRef.current.scale.setScalar(1 + prog * 0.35);
      innerRingRef.current.visible = ringFade > 0.02;
    }

    // Spinning inner AI core crystal (makin cepat saat kamera mendekat)
    if (coreIcoRef.current) {
      const spin = 1 + prog * 3.5;
      coreIcoRef.current.rotation.y = t * 0.7 * spin;
      coreIcoRef.current.rotation.x = t * 0.45 * spin;
      coreIcoRef.current.scale.setScalar(1 + povEase * 0.8);
    }

    // Articulated side telemetry fins
    const finOsc = Math.sin(t * 1.8) * 0.018;
    if (leftFinRef.current) leftFinRef.current.position.y = 0.42 + finOsc;
    if (rightFinRef.current) rightFinRef.current.position.y = 0.42 - finOsc;

    // Optic visor subtle pulse
    if (visorGlowRef.current) {
      visorGlowRef.current.scale.x = 0.96 + Math.sin(t * 2.5) * 0.04;
      visorGlowRef.current.visible = prog < 0.75;
    }

    // Data pulses di dalam kranium (makin cepat saat masuk)
    if (pulseRef.current && pulsePairs.length > 0) {
      const attr = pulseGeo.getAttribute('position') as BufferAttribute;
      const speed = 0.58 + prog * 0.9;
      for (let i = 0; i < pulsePairs.length; i++) {
        const [a, b] = pulsePairs[i];
        const f = (t * speed + i * 0.137) % 1;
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

      {/* Outer robotic titanium-cream chassis */}
      <mesh geometry={bustGeometry} material={skullMaterial} />

      {/* Subtle cream wireframe telemetry mesh */}
      <mesh geometry={bustGeometry} scale={1.003}>
        <meshBasicMaterial color={palette.fg} wireframe transparent opacity={0.055} />
      </mesh>

      {/* Glowing cream optic visor strip inside visor bay */}
      <mesh ref={visorGlowRef} position={[0, 0.41, 0.34]}>
        <boxGeometry args={[0.36, 0.032, 0.025]} />
        <meshBasicMaterial color={palette.fg} transparent opacity={0.92} />
      </mesh>

      {/* Chest reactor core glow */}
      <mesh position={[0, -0.6, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.02, 24]} />
        <meshBasicMaterial color={palette.fg} transparent opacity={0.85} />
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
      <mesh ref={outerRingRef} position={[0, 0.34, -0.02]}>
        <torusGeometry args={[0.72, 0.008, 12, 72]} />
        <meshBasicMaterial color={palette.fg} transparent opacity={0.42} />
      </mesh>
      <mesh ref={innerRingRef} position={[0, 0.34, -0.02]} rotation={[Math.PI * 0.25, 0.4, 0]}>
        <torusGeometry args={[0.6, 0.006, 10, 64]} />
        <meshBasicMaterial color={palette.fg} transparent opacity={0.28} />
      </mesh>

      {/* Inner neural processor core */}
      <group>
        <mesh ref={coreIcoRef} position={[0, 0.48, 0.0]}>
          <icosahedronGeometry args={[0.14, 1]} />
          <meshBasicMaterial color={palette.fg} wireframe transparent opacity={0.45} />
        </mesh>
        <points geometry={nodeGeo}>
          <pointsMaterial color={palette.fg} size={0.048} sizeAttenuation transparent opacity={0.95} />
        </points>
        <lineSegments geometry={edgeGeo}>
          <lineBasicMaterial color={palette.fg} transparent opacity={0.4} />
        </lineSegments>
        <points ref={pulseRef} geometry={pulseGeo}>
          <pointsMaterial color={palette.fg} size={0.034} sizeAttenuation transparent opacity={0.95} />
        </points>
      </group>

      {/* GPU Particle Disintegration tunnel */}
      <points geometry={particleGeo} material={particleMaterial} />
    </group>
  );
}