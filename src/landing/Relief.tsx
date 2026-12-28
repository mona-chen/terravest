import { useEffect, useRef, useState, type RefObject } from 'react';
import { prefersStill } from './prefersStill';
import { createScene, type SceneInput } from './relief/scene';

const PLACES = [
  { name: 'Mount Cameroon', detail: '4,040 m', x: 0, z: 0 },
  { name: 'Buea', detail: '870 m', x: 7.4, z: 8.4 },
];

/** The fixed relief behind the page. Decorative: every fact in it is also in the text. */
export default function Relief({ input }: { input: RefObject<SceneInput> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [state, setState] = useState<'loading' | 'live' | 'still'>('loading');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const labels = PLACES.map((place, index) => ({
      x: place.x,
      z: place.z,
      place: (x: number, y: number, shown: boolean) => {
        const label = labelRefs.current[index];
        if (!label) return;
        label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        label.classList.toggle('opacity-0', !shown);
      },
    }));
    const stop = createScene(canvas, input.current, labels, {
      still: prefersStill(),
      onReady: () => setState('live'),
      onLost: () => setState('still'),
    });
    if (!stop) {
      const fallback = window.setTimeout(() => setState('still'), 0);
      return () => window.clearTimeout(fallback);
    }
    return stop;
  }, [input]);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {state === 'still' && (
        <img src="/relief-still.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-[60%_50%] group-data-[night=true]/page:opacity-0" />
      )}
      <canvas ref={canvasRef} className={`h-full w-full ${state === 'still' ? 'hidden' : ''}`} />
      {PLACES.map((place, index) => (
        <div
          key={place.name}
          ref={(element) => { labelRefs.current[index] = element; }}
          data-place={place.name}
          className="absolute left-0 top-0 opacity-0 transition-opacity duration-500"
        >
          <div className="absolute bottom-0 left-0 h-12 w-px bg-relief-laterite" />
          <div className="absolute bottom-12 left-0 whitespace-nowrap bg-relief-laterite px-2 py-1 text-[13px] font-medium leading-tight text-white">
            {place.name}, <span className="tabular-nums">{place.detail}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
