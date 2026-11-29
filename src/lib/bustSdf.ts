import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function sdBox(px: number, py: number, pz: number, bx: number, by: number, bz: number, r = 0): number {
  const qx = Math.abs(px) - bx;
  const qy = Math.abs(py) - by;
  const qz = Math.abs(pz) - bz;
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
  const inn = Math.min(Math.max(qx, Math.max(qy, qz)), 0);
  return out + inn - r;
}

function sdEllipsoid(px: number, py: number, pz: number, rx: number, ry: number, rz: number): number {
  const k0 = Math.hypot(px / rx, py / ry, pz / rz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return (k0 * (k0 - 1)) / k1;
}

function sdCapsule(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  r: number,
): number {
  const pax = px - ax;
  const pay = py - ay;
  const paz = pz - az;
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const denom = bax * bax + bay * bay + baz * baz;
  const h = denom > 1e-6 ? Math.min(1, Math.max(0, (pax * bax + pay * bay + paz * baz) / denom)) : 0;
  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - r;
}

function sdCylinderY(px: number, pz: number, r: number): number {
  return Math.hypot(px, pz) - r;
}

/**
 * Signed Distance Field for a futuristic Robotic AI / Android Bust:
 * - Chamfered helmet cranium + central crest ridge
 * - Recessed horizontal optic visor bay + angular cheek armor + articulated mandible
 * - Side ear sensor pods
 * - Segmented cybernetic neck + beveled shoulder pauldrons & chest core housing
 */
export function bustSDF(x: number, y: number, z: number): number {
  const sx = Math.abs(x);

  // 1. Robotic cranium helmet + sagittal crest
  let d = sdEllipsoid(x, y - 0.50, z + 0.03, 0.39, 0.43, 0.45);
  const crest = sdBox(x, y - 0.78, z + 0.02, 0.038, 0.16, 0.34, 0.025);
  d = smin(d, crest, 0.04);

  // 2. Angular faceplate & mandible/jaw
  const faceplate = sdBox(x, y - 0.28, z - 0.14, 0.24, 0.24, 0.24, 0.08);
  d = smin(d, faceplate, 0.07);

  const jaw = sdBox(x, y - 0.07, z - 0.18, 0.15, 0.08, 0.16, 0.05);
  d = smin(d, jaw, 0.05);

  // Cheek armor bevels
  const cheek = sdCapsule(sx, y, z, 0.28, 0.28, 0.04, 0.17, 0.08, 0.25, 0.065);
  d = smin(d, cheek, 0.045);

  // 3. Recessed horizontal visor bay across the eyes
  const visorCut = sdBox(x, y - 0.41, z - 0.37, 0.26, 0.068, 0.12, 0.025);
  d = smax(d, -visorCut, 0.018);

  // Subtle brow overhang above visor
  const brow = sdBox(x, y - 0.49, z - 0.32, 0.25, 0.028, 0.12, 0.02);
  d = smin(d, brow, 0.02);

  // 4. Mouth-grille vent recess
  const ventCut = sdBox(x, y - 0.13, z - 0.36, 0.10, 0.035, 0.06, 0.012);
  d = smax(d, -ventCut, 0.01);

  // 5. Cylindrical ear sensor pods
  const earPod = sdBox(sx - 0.40, y - 0.37, z + 0.02, 0.055, 0.11, 0.11, 0.035);
  d = smin(d, earPod, 0.025);

  // 6. Cybernetic neck column + twin hydraulic struts
  const neck = smax(sdCylinderY(x, z + 0.02, 0.17), Math.abs(y + 0.18) - 0.28, 0.03);
  d = smin(d, neck, 0.05);

  const strut = sdCapsule(sx, y, z, 0.14, 0.02, 0.02, 0.19, -0.44, 0.08, 0.038);
  d = smin(d, strut, 0.025);

  // 7. Beveled shoulder pauldrons & chest reactor housing
  const chest = sdBox(x, y + 0.62, z + 0.02, 0.56, 0.22, 0.24, 0.11);
  d = smin(d, chest, 0.07);

  const pauldron = sdBox(sx - 0.52, y + 0.55, z + 0.01, 0.18, 0.13, 0.21, 0.07);
  d = smin(d, pauldron, 0.05);

  // Chest core recess
  const chestCoreCut = smax(sdCylinderY(x, y + 0.60, 0.11), Math.abs(z - 0.24) - 0.07, 0.015);
  d = smax(d, -chestCoreCut, 0.015);

  // Clean robotic pedestal neck/base
  const basePlate = sdBox(x, y + 0.90, z + 0.02, 0.30, 0.07, 0.22, 0.03);
  d = smin(d, basePlate, 0.03);

  return d;
}

/**
 * Builds a high-resolution procedural Robotic AI Bust BufferGeometry via Surface Nets.
 */
export function buildProceduralBustGeometry(): BufferGeometry {
  const nx = 64;
  const ny = 76;
  const nz = 52;

  const min = new Vector3(-0.82, -1.04, -0.58);
  const max = new Vector3(0.82, 1.02, 0.58);
  const dx = (max.x - min.x) / nx;
  const dy = (max.y - min.y) / ny;
  const dz = (max.z - min.z) / nz;

  const field = new Float32Array((nx + 1) * (ny + 1) * (nz + 1));
  const fIdx = (i: number, j: number, k: number) => (k * (ny + 1) + j) * (nx + 1) + i;

  for (let k = 0; k <= nz; k++) {
    const z = min.z + k * dz;
    for (let j = 0; j <= ny; j++) {
      const y = min.y + j * dy;
      for (let i = 0; i <= nx; i++) {
        const x = min.x + i * dx;
        field[fIdx(i, j, k)] = bustSDF(x, y, z);
      }
    }
  }

  const cellVertex = new Int32Array(nx * ny * nz).fill(-1);
  const cIdx = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  const positions: number[] = [];

  const cornerOffsets = [
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
    [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
  ];
  const cubeEdges = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const vals = new Float32Array(8);
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          const [ox, oy, oz] = cornerOffsets[c];
          const v = field[fIdx(i + ox, j + oy, k + oz)];
          vals[c] = v;
          if (v < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;

        let sx = 0;
        let sy = 0;
        let sz = 0;
        let count = 0;

        for (const [a, b] of cubeEdges) {
          const va = vals[a];
          const vb = vals[b];
          if ((va < 0) === (vb < 0)) continue;
          const t = va / (va - vb);
          const ca = cornerOffsets[a];
          const cb = cornerOffsets[b];
          sx += ca[0] + (cb[0] - ca[0]) * t;
          sy += ca[1] + (cb[1] - ca[1]) * t;
          sz += ca[2] + (cb[2] - ca[2]) * t;
          count++;
        }

        if (count > 0) {
          const vIndex = positions.length / 3;
          cellVertex[cIdx(i, j, k)] = vIndex;
          positions.push(
            min.x + (i + sx / count) * dx,
            min.y + (j + sy / count) * dy,
            min.z + (k + sz / count) * dz,
          );
        }
      }
    }
  }

  const indices: number[] = [];
  const pushQuad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) {
      indices.push(a, c, b, a, d, c);
    } else {
      indices.push(a, b, c, a, c, d);
    }
  };

  for (let k = 1; k < nz; k++) {
    for (let j = 1; j < ny; j++) {
      for (let i = 1; i < nx; i++) {
        const v0 = field[fIdx(i, j, k)];

        const vx = field[fIdx(i + 1, j, k)];
        if ((v0 < 0) !== (vx < 0)) {
          pushQuad(
            cellVertex[cIdx(i, j - 1, k - 1)],
            cellVertex[cIdx(i, j, k - 1)],
            cellVertex[cIdx(i, j, k)],
            cellVertex[cIdx(i, j - 1, k)],
            v0 < 0,
          );
        }

        const vy = field[fIdx(i, j + 1, k)];
        if ((v0 < 0) !== (vy < 0)) {
          pushQuad(
            cellVertex[cIdx(i - 1, j, k - 1)],
            cellVertex[cIdx(i - 1, j, k)],
            cellVertex[cIdx(i, j, k)],
            cellVertex[cIdx(i, j, k - 1)],
            v0 < 0,
          );
        }

        const vz = field[fIdx(i, j, k + 1)];
        if ((v0 < 0) !== (vz < 0)) {
          pushQuad(
            cellVertex[cIdx(i - 1, j - 1, k)],
            cellVertex[cIdx(i, j - 1, k)],
            cellVertex[cIdx(i, j, k)],
            cellVertex[cIdx(i - 1, j, k)],
            v0 < 0,
          );
        }
      }
    }
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
