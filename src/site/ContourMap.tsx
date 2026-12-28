import { useEffect, useRef } from 'react';
import { prefersStill } from '../landing/prefersStill';
import { elevation, ROUTE, SUMMIT } from '../landing/relief/terrain';

/** What part of the mountain to show: the centre and the width, in kilometres. */
export type MapView = { x: number; z: number; span: number };

const CELL = 5;
const STEP = 0.1;

// For each marching-squares case, the pairs of cell edges a contour crosses.
// Edges: 0 top, 1 right, 2 bottom, 3 left.
const CASES: number[][] = [
  [], [3, 2], [2, 1], [3, 1], [0, 1], [3, 0, 2, 1], [0, 2], [3, 0],
  [3, 0], [0, 2], [3, 2, 0, 1], [0, 1], [3, 1], [2, 1], [3, 2], [],
];

/** The landing page's mountain seen from above, drawn level by level from the sea up. */
export default function ContourMap({ view, className = '' }: { view: MapView; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { x: centreX, z: centreZ, span } = view;

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    let drawn = prefersStill();

    const draw = () => {
      cancelAnimationFrame(frame);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.scale(ratio, ratio);

      const perPixel = span / width;
      const columns = Math.ceil(width / CELL) + 1;
      const rows = Math.ceil(height / CELL) + 1;
      const heights = new Float32Array(columns * rows);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < columns; i++) {
          heights[j * columns + i] = elevation(centreX + (i * CELL - width / 2) * perPixel, centreZ + (j * CELL - height / 2) * perPixel);
        }
      }

      context.strokeStyle = getComputedStyle(canvas).color;
      context.lineCap = 'round';
      const level = (index: number) => {
        const value = index * STEP + 0.0001;
        const between = (a: number, b: number) => (value - a) / (b - a || 1);
        context.beginPath();
        for (let j = 0; j < rows - 1; j++) {
          for (let i = 0; i < columns - 1; i++) {
            const k = j * columns + i;
            const a = heights[k];
            const b = heights[k + 1];
            const c = heights[k + columns + 1];
            const d = heights[k + columns];
            const edges = CASES[(a > value ? 8 : 0) | (b > value ? 4 : 0) | (c > value ? 2 : 0) | (d > value ? 1 : 0)];
            for (let e = 0; e < edges.length; e++) {
              const edge = edges[e];
              const px = (i + (edge === 0 ? between(a, b) : edge === 1 ? 1 : edge === 2 ? between(d, c) : 0)) * CELL;
              const py = (j + (edge === 0 ? 0 : edge === 1 ? between(b, c) : edge === 2 ? 1 : between(a, d))) * CELL;
              if (e % 2) context.lineTo(px, py);
              else context.moveTo(px, py);
            }
          }
        }
        context.lineWidth = index % 5 ? 0.9 : 2;
        context.stroke();
      };

      const last = Math.ceil(SUMMIT / STEP) + 4;
      const route = () => {
        context.beginPath();
        const points = ROUTE.map(([x, z]) => [(x - centreX) / perPixel + width / 2, (z - centreZ) / perPixel + height / 2]);
        context.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length - 1; i++) {
          const [x, y] = points[i];
          context.quadraticCurveTo(x, y, (x + points[i + 1][0]) / 2, (y + points[i + 1][1]) / 2);
        }
        context.lineTo(points[points.length - 1][0], points[points.length - 1][1]);
        context.save();
        context.strokeStyle = '#C0402A';
        context.lineJoin = 'round';
        context.lineWidth = 3.5;
        context.stroke();
        context.restore();
      };

      if (drawn) {
        for (let index = 0; index <= last; index++) level(index);
        route();
        return;
      }
      let index = 0;
      const next = () => {
        level(index++);
        if (index <= last) frame = requestAnimationFrame(next);
        else {
          route();
          drawn = true;
        }
      };
      frame = requestAnimationFrame(next);
    };

    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [centreX, centreZ, span]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
