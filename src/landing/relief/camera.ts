export type Vec3 = [number, number, number];
export type Shot = { eye: Vec3; target: Vec3; fov: number };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const ease = (t: number) => t * t * (3 - 2 * t);

export const blend = (a: Shot, b: Shot, t: number): Shot => ({
  eye: mix3(a.eye, b.eye, t),
  target: mix3(a.target, b.target, t),
  fov: mix(a.fov, b.fov, t),
});

/** Position along a list of shots, where t runs from 0 (first) to 1 (last). */
export function alongShots(shots: Shot[], t: number): Shot {
  const at = Math.min(1, Math.max(0, t)) * (shots.length - 1);
  const i = Math.min(shots.length - 2, Math.floor(at));
  return blend(shots[i], shots[i + 1], ease(at - i));
}

/** Column-major projection * view matrix. offsetX shifts the picture sideways, in half-widths. */
export function viewProjection({ eye, target, fov }: Shot, aspect: number, offsetX: number): Float32Array {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  const zl = Math.hypot(zx, zy, zz);
  zx /= zl;
  zy /= zl;
  zz /= zl;
  const xl = Math.hypot(zz, zx);
  const xx = zz / xl;
  const xz = -zx / xl;
  const yx = zy * xz;
  const yy = zz * xx - zx * xz;
  const yz = -zy * xx;
  const tx = -(xx * eye[0] + xz * eye[2]);
  const ty = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  const tz = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);

  // On portrait screens, widen the lens so the mountain still fits.
  const f = (1 / Math.tan((fov * Math.PI) / 360)) * Math.min(1, 0.45 + aspect * 0.5);
  const near = 1;
  const far = 6000;
  const a = (far + near) / (near - far);
  const b = (2 * far * near) / (near - far);
  const sx = f / aspect;
  const o = -offsetX;
  // prettier-ignore
  return new Float32Array([
    sx * xx + o * zx, f * yx, a * zx, -zx,
    o * zy,           f * yy, a * zy, -zy,
    sx * xz + o * zz, f * yz, a * zz, -zz,
    sx * tx + o * tz, f * ty, a * tz + b, -tz,
  ]);
}
