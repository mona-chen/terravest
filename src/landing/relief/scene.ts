import { alongShots, blend, viewProjection, type Shot } from './camera';
import { CLOUD_FRAGMENT, CLOUD_VERTEX, ROUTE_FRAGMENT, ROUTE_VERTEX, TERRAIN_FRAGMENT, TERRAIN_VERTEX } from './shaders';
import { buildHeightField, EXAGGERATION, ROUTE, SIZE, type HeightField } from './terrain';

const CLIMB: Shot[] = [
  { eye: [6, 6.2, 46], target: [1, 4.65, 0], fov: 31 },
  { eye: [17, 5.6, 31], target: [2, 2.6, 6], fov: 33 },
  { eye: [21, 9.5, 17], target: [2, 4, 3], fov: 34 },
  { eye: [13, 13, 13], target: [0.5, 5.6, 1], fov: 35 },
  { eye: [2, 14, 17], target: [0, 6.8, 0], fov: 32 },
];
const SUMMIT_FROM: Shot = { eye: [-24, 11, 25], target: [0, 5.6, 0], fov: 32 };
const SUMMIT_TO: Shot = { eye: [-15, 9.6, 25], target: [0, 6.7, 0], fov: 30 };

export type SceneInput = {
  /** 0 to 1 through the approach climb. */
  climb: number;
  /** 0 to 1 through the closing summit view. */
  summit: number;
  /** Whether any part of the relief is on screen. */
  visible: boolean;
};
export type LabelTarget = { x: number; z: number; place: (x: number, y: number, shown: boolean) => void };

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const handle = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Shader could not be created');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed to compile');
    }
    gl.attachShader(handle, shader);
  }
  gl.linkProgram(handle);
  const cache = new Map<string, WebGLUniformLocation | null>();
  return {
    handle,
    uniform(name: string) {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(handle, name));
      return cache.get(name) ?? null;
    },
  };
}

function routePoints(field: HeightField) {
  const points: number[][] = [];
  const at = (i: number) => ROUTE[Math.min(ROUTE.length - 1, Math.max(0, i))];
  const spline = (a: number, b: number, c: number, d: number, t: number) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < ROUTE.length - 1; i++) {
    for (let s = 0; s < 40; s++) {
      const t = s / 40;
      const x = spline(at(i - 1)[0], at(i)[0], at(i + 1)[0], at(i + 2)[0], t);
      const z = spline(at(i - 1)[1], at(i)[1], at(i + 1)[1], at(i + 2)[1], t);
      points.push([x, Math.max(0, field.at(x, z)) * EXAGGERATION + 0.05, z]);
    }
  }
  return points;
}

/** Draws the relief. Returns null where WebGL 2 is unavailable, so the caller can show a still. */
export function createScene(
  canvas: HTMLCanvasElement,
  input: SceneInput,
  labels: LabelTarget[],
  options: { still: boolean; onReady: () => void; onLost: () => void },
) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;

  const compact = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  let cancelled = false;
  let frame = 0;
  let started = 0;
  let climb = input.climb;
  let summit = input.summit;
  let dirty = true;
  let field: HeightField | null = null;
  let draw: ((time: number) => void) | null = null;

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 1.75);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    dirty = true;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const lost = (event: Event) => {
    event.preventDefault();
    cancelled = true;
    cancelAnimationFrame(frame);
    options.onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  const setup = (heights: HeightField) => {
    const terrain = program(gl, TERRAIN_VERTEX, TERRAIN_FRAGMENT);
    const route = program(gl, ROUTE_VERTEX, ROUTE_FRAGMENT);
    const cloud = program(gl, CLOUD_VERTEX, CLOUD_FRAGMENT);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, heights.size, heights.size, 0, gl.RED, gl.FLOAT, heights.data);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) gl.texParameteri(gl.TEXTURE_2D, key, value);

    const attribute = (handle: WebGLProgram, name: string, size: number, stride: number, offset: number) => {
      const location = gl.getAttribLocation(handle, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
    };
    const buffer = (target: number, data: Float32Array | Uint32Array) => {
      gl.bindBuffer(target, gl.createBuffer());
      gl.bufferData(target, data, gl.STATIC_DRAW);
    };

    const n = compact ? 240 : 420;
    const grid = new Float32Array(n * n * 2);
    const index = new Uint32Array((n - 1) * (n - 1) * 6);
    for (let j = 0, k = 0, q = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        grid[k++] = i / (n - 1);
        grid[k++] = j / (n - 1);
        if (i < n - 1 && j < n - 1) {
          const a = j * n + i;
          index.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], q);
          q += 6;
        }
      }
    }
    const terrainVao = gl.createVertexArray();
    gl.bindVertexArray(terrainVao);
    buffer(gl.ARRAY_BUFFER, grid);
    attribute(terrain.handle, 'aGrid', 2, 2, 0);
    buffer(gl.ELEMENT_ARRAY_BUFFER, index);

    const cloudVao = gl.createVertexArray();
    gl.bindVertexArray(cloudVao);
    buffer(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
    attribute(cloud.handle, 'aGrid', 2, 2, 0);

    const oceanVao = gl.createVertexArray();
    gl.bindVertexArray(oceanVao);
    buffer(gl.ARRAY_BUFFER, new Float32Array([-45, -45, 45, -45, -45, 45, 45, 45]));
    attribute(terrain.handle, 'aGrid', 2, 2, 0);

    const points = routePoints(heights);
    const strip: number[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      for (const side of [-1, 1]) strip.push(...points[i], ...points[i + 1], side, i / (points.length - 2));
    }
    const routeVao = gl.createVertexArray();
    gl.bindVertexArray(routeVao);
    buffer(gl.ARRAY_BUFFER, new Float32Array(strip));
    attribute(route.handle, 'aPoint', 3, 8, 0);
    attribute(route.handle, 'aNext', 3, 8, 3);
    attribute(route.handle, 'aSide', 2, 8, 6);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    draw = (time) => {
      const closing = summit > 0.001;
      const aspect = canvas.width / canvas.height;
      const shot = closing ? blend(SUMMIT_FROM, SUMMIT_TO, summit) : alongShots(CLIMB, climb);
      const wide = aspect > 1.2 ? 1 : 0;
      // On narrow screens the closing text sits above the mountain, not beside it.
      if (closing && !wide) shot.target[1] += 6.5;
      const offset = wide * (closing ? 0.28 : 0.3 + Math.min(1, climb * 5) * 0.06);
      const view = viewProjection(shot, aspect, offset);
      const night = closing ? 1 : 0;
      const grown = options.still ? 1 : Math.min(1, (time - started) / 1900);
      const grow = 1 - Math.pow(1 - grown, 4);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const shared = (p: typeof terrain) => {
        gl.useProgram(p.handle);
        gl.uniformMatrix4fv(p.uniform('uView'), false, view);
        gl.uniform1f(p.uniform('uGrow'), grow);
        gl.uniform1f(p.uniform('uSize'), SIZE);
        gl.uniform1f(p.uniform('uLift'), EXAGGERATION);
        gl.uniform3fv(p.uniform('uEye'), shot.eye);
        gl.uniform1f(p.uniform('uTime'), options.still ? 0 : time / 1000);
      };

      shared(terrain);
      gl.uniform1f(terrain.uniform('uNight'), night);
      gl.uniform1f(terrain.uniform('uCalm'), closing ? 0 : 1 - Math.min(1, climb * 5));
      gl.uniform1f(terrain.uniform('uOcean'), 1);
      gl.depthMask(false);
      gl.bindVertexArray(oceanVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);
      gl.uniform1f(terrain.uniform('uOcean'), 0);
      gl.bindVertexArray(terrainVao);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);

      shared(route);
      gl.uniform2f(route.uniform('uPixel'), 2 / canvas.width, 2 / canvas.height);
      gl.uniform1f(route.uniform('uWidth'), Math.max(1.6, canvas.height / 520));
      gl.uniform1f(route.uniform('uDrawn'), closing ? 1 : climb * 0.92);
      gl.bindVertexArray(routeVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, strip.length / 8);

      if (closing) {
        shared(cloud);
        gl.uniform1f(cloud.uniform('uCloud'), 0.92);
        gl.uniform1f(cloud.uniform('uCloudY'), 1.75);
        gl.depthMask(false);
        gl.bindVertexArray(cloudVao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.depthMask(true);
      }

      for (const label of labels) {
        const y = Math.max(0, heights.at(label.x, label.z)) * EXAGGERATION * grow;
        const w = view[3] * label.x + view[7] * y + view[11] * label.z + view[15];
        const px = (view[0] * label.x + view[4] * y + view[8] * label.z + view[12]) / w;
        const py = (view[1] * label.x + view[5] * y + view[9] * label.z + view[13]) / w;
        // The headline has the opening view to itself; the flags appear once the climb starts.
        const left = (px * 0.5 + 0.5) * canvas.clientWidth;
        label.place(left, (0.5 - py * 0.5) * canvas.clientHeight, (closing ? wide === 1 : climb > 0.06) && left < canvas.clientWidth - 170);
      }
    };
    started = performance.now();
  };

  const tick = (time: number) => {
    frame = requestAnimationFrame(tick);
    if (!input.visible || !draw) return;
    const follow = options.still ? 1 : 0.12;
    const moving = Math.abs(input.climb - climb) + Math.abs(input.summit - summit) > 0.0002;
    climb += (input.climb - climb) * follow;
    // Leaving or entering the closing view happens while the relief is covered, so jump.
    summit = input.summit === 0 ? 0 : summit + (input.summit - summit) * (summit === 0 ? 1 : follow);
    if (options.still && !moving && !dirty) return;
    dirty = false;
    draw(time);
  };

  buildHeightField(compact ? 320 : 512, () => cancelled)
    .then((heights) => {
      if (!heights || cancelled) return;
      field = heights;
      resize();
      setup(field);
      options.onReady();
      frame = requestAnimationFrame(tick);
    })
    .catch((error: unknown) => {
      if (cancelled) return;
      console.error('The landing relief could not start', error);
      options.onLost();
    });

  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    canvas.removeEventListener('webglcontextlost', lost);
  };
}
