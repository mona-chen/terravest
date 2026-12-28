/**
 * An illustrated relief of Mount Cameroon, in kilometres: x runs east, z runs
 * south, and the summit sits at the origin. The overall form (a long ridge
 * running south-west to north-east, Little Mount Cameroon on the southern
 * flank, the Atlantic to the south and west) follows the real mountain. The
 * fine detail is generated, so this is a drawing and not survey data.
 */
export const SIZE = 110;
export const SUMMIT = 4.04;
export const EXAGGERATION = 2.1;

function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
  const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function ridged(x: number, y: number) {
  let sum = 0;
  let amp = 0.55;
  let weight = 1;
  for (let i = 0; i < 5; i++) {
    const n = 1 - Math.abs(noise(x, y) * 2 - 1);
    const s = n * n * weight;
    sum += s * amp;
    weight = Math.min(1, s * 1.8);
    amp *= 0.5;
    const nx = x * 1.6 + y * 1.2 + 7.3;
    y = y * 1.6 - x * 1.2 + 3.1;
    x = nx;
  }
  return sum;
}

const warpX = (x: number, z: number) => noise(x * 0.09 + 11, z * 0.09) * 7;
const warpZ = (x: number, z: number) => noise(x * 0.09, z * 0.09 + 23) * 7;
// Subtracting the warp at the origin keeps the highest point at (0, 0).
const WARP_X = warpX(0, 0);
const WARP_Z = warpZ(0, 0);

/** Height in kilometres at a point; at or below zero is sea. */
export function elevation(x: number, z: number) {
  const wx = x + warpX(x, z) - WARP_X;
  const wz = z + warpZ(x, z) - WARP_Z;
  const along = (wx - wz) * 0.7071;
  const across = (wx + wz) * 0.7071;
  const mass = Math.max(0, 1 - Math.hypot(along / 1.6, across) / 19);
  const coast = Math.min(23 - wz, wx + 31) / 9;
  const plain = Math.max(-0.4, Math.min(0.16, coast * 0.16));
  const carve = ridged(x * 0.15 + 4, z * 0.15 + 9);
  const dome = SUMMIT * Math.pow(mass, 1.55);
  const relief = (carve - 0.42) * 3.1 * Math.pow(mass, 0.85) * (1 - mass * mass * 0.94);
  const etinde = (0.35 + carve * 0.9) * Math.exp(-((x + 5) ** 2 + (z - 11) ** 2) / 8);
  const hills = coast > 0 ? noise(x * 0.3, z * 0.3) * 0.16 * Math.min(1, coast) : 0;
  return plain + dome + relief * Math.min(1, Math.max(0, coast)) + etinde + hills;
}

/** Coast, Buea on the eastern flank, then the summit (x, z in kilometres). */
export const ROUTE: [number, number][] = [
  [5, 23], [7.5, 19], [10.5, 15], [10, 11], [7.4, 8.4], [5.6, 6.2], [4.4, 4.2], [2.4, 2.6], [1.1, 1.2], [0, 0],
];

export type HeightField = { size: number; data: Float32Array; at: (x: number, z: number) => number };

/** Built in slices so the first paint and early scrolling are never blocked. */
export async function buildHeightField(size: number, isCancelled: () => boolean): Promise<HeightField | null> {
  const data = new Float32Array(size * size);
  let sliceStart = performance.now();
  let top = 0;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const h = elevation((i / (size - 1) - 0.5) * SIZE, (j / (size - 1) - 0.5) * SIZE);
      data[j * size + i] = h;
      if (h > top) top = h;
    }
    if (performance.now() - sliceStart > 7) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (isCancelled()) return null;
      sliceStart = performance.now();
    }
  }
  const scale = SUMMIT / top;
  for (let k = 0; k < data.length; k++) if (data[k] > 0) data[k] *= scale;

  const at = (x: number, z: number) => {
    const fx = Math.min(size - 1.001, Math.max(0, (x / SIZE + 0.5) * (size - 1)));
    const fz = Math.min(size - 1.001, Math.max(0, (z / SIZE + 0.5) * (size - 1)));
    const i = Math.floor(fx);
    const j = Math.floor(fz);
    const u = fx - i;
    const v = fz - j;
    const k = j * size + i;
    return (data[k] * (1 - u) + data[k + 1] * u) * (1 - v) + (data[k + size] * (1 - u) + data[k + size + 1] * u) * v;
  };
  return { size, data, at };
}
