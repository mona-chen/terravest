import { useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SECTORS } from './content';
import { Reveal } from './motion';

/** Uneven top edges, so that each sector reads as a layer of ground lying on the next. */
const EDGES = [
  'M0 40V22C160 4 300 34 470 20S800 2 980 18 1290 36 1440 12V40Z',
  'M0 40V10C200 30 340 4 560 14S880 38 1080 20 1330 4 1440 24V40Z',
  'M0 40V26C130 36 330 6 520 10S860 30 1010 28 1300 2 1440 16V40Z',
];

export default function Sectors() {
  const [open, setOpen] = useState(0);

  return (
    <section id="sectors" aria-labelledby="sectors-title" className="relative bg-relief-mist">
      <div className="mx-auto grid max-w-[1600px] gap-6 px-5 pb-20 pt-24 sm:px-8 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:px-12 lg:pb-28 lg:pt-40">
        <Reveal>
          <h2 id="sectors-title" className="font-archivo text-5xl font-bold leading-[0.95] tracking-[-0.035em] text-relief-ink sm:text-7xl lg:text-8xl">Nine sectors, layer by layer</h2>
        </Reveal>
        <Reveal delay="delay-100">
          <p className="max-w-[46ch] text-lg leading-relaxed text-relief-ink/80">We invest where long-term demand meets operating discipline. Spreading across nine sectors means no single one carries the whole portfolio.</p>
        </Reveal>
      </div>

      <ul>
        {SECTORS.map((sector, index) => {
          const active = open === index;
          return (
            <li key={sector.name} className={`relative ${sector.band}`}>
              <svg viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true" className={`absolute inset-x-0 bottom-full h-5 w-full translate-y-px lg:h-9 ${sector.fill}`}>
                <path d={EDGES[index % EDGES.length]} />
              </svg>
              <h3 className="font-archivo tracking-normal">
                <button
                  type="button"
                  aria-expanded={active}
                  aria-controls={`sector-${index}`}
                  onClick={() => setOpen(active ? -1 : index)}
                  className="group mx-auto flex w-full max-w-[1600px] items-center justify-between gap-6 px-5 pb-8 pt-3 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-4 focus-visible:outline-current sm:px-8 lg:px-12 lg:pb-12 lg:pt-4"
                >
                  <span className={`text-[1.65rem] font-bold leading-[1.05] tracking-[-0.03em] transition-[font-stretch] duration-700 ease-settle motion-reduce:transition-none sm:text-5xl lg:text-6xl ${active ? '[font-stretch:112%]' : '[font-stretch:80%] group-hover:[font-stretch:96%]'}`}>{sector.name}</span>
                  <span aria-hidden="true" className="relative h-6 w-6 shrink-0">
                    <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-current" />
                    <span className={`absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-current transition-transform duration-500 ease-settle ${active ? 'scale-y-0' : ''}`} />
                  </span>
                </button>
              </h3>
              <div
                id={`sector-${index}`}
                inert={!active}
                onTransitionEnd={(event) => { if (event.target === event.currentTarget) ScrollTrigger.refresh(); }}
                className={`grid transition-[grid-template-rows] duration-700 ease-settle motion-reduce:transition-none ${active ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="mx-auto grid max-w-[1600px] gap-6 px-5 pb-14 pt-2 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-12 lg:px-12 lg:pb-20">
                    <p className="max-w-[30ch] text-xl font-medium leading-snug lg:text-2xl">{sector.text}</p>
                    <div className="aspect-[16/10] overflow-hidden lg:aspect-[21/10]">
                      <img src={sector.image} alt="" loading="lazy" width={1344} height={768} className={`h-full w-full object-cover transition-transform duration-[1400ms] ease-settle motion-reduce:transition-none ${active ? 'scale-100' : 'scale-125'}`} />
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
