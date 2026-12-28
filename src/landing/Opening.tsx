import type { RefObject } from 'react';
import { Link } from 'react-router-dom';
import { PRINCIPLES } from './content';

const LINES = ['Capital that', 'holds its ground.'];

/** Sits behind the relief, so the headline sinks behind the mountain as you scroll. */
export function Headline({ innerRef }: { innerRef: RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={innerRef} className="pointer-events-none fixed inset-x-0 top-0 z-10 px-5 pt-28 will-change-transform sm:px-8 lg:px-12 lg:pt-28">
      <h1 className="mx-auto max-w-[1504px] font-archivo text-[13.2vw] font-extrabold leading-[0.88] tracking-[-0.045em] text-relief-ink sm:text-[9.6vw] lg:text-[8.3vw] lg:[font-stretch:115%] 2xl:text-[8.4rem]">
        {LINES.map((line, index) => (
          <span key={line} className="-mb-[0.14em] block overflow-hidden pb-[0.2em]">
            <span className={`block animate-rise-in motion-reduce:animate-none ${index ? '[animation-delay:120ms]' : ''}`}>{line} </span>
          </span>
        ))}
      </h1>
    </div>
  );
}

export function Hero() {
  return (
    <section id="hero" aria-label="Introduction" className="relative flex h-svh min-h-[620px] flex-col justify-end px-5 pb-8 sm:px-8 lg:px-12 lg:pb-12">
      <div data-hero-copy className="mx-auto w-full max-w-[1504px] text-white">
        <p className="max-w-[34ch] text-xl font-medium leading-snug sm:text-2xl">
          TerraVest is an investment holding company headquartered in Cameroon. We build and back enterprises across Africa.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/portal/register" className="bg-relief-laterite px-6 py-4 font-semibold transition-colors hover:bg-white hover:text-relief-ink">Apply as an investor</Link>
          <Link to="/investment-criteria" className="bg-white px-6 py-4 font-semibold text-relief-ink transition-colors hover:bg-relief-pale">See what we back</Link>
        </div>
      </div>
    </section>
  );
}

export function Approach({ active, sectionRef }: { active: number; sectionRef: RefObject<HTMLElement | null> }) {
  return (
    <section id="approach" ref={sectionRef} aria-labelledby="approach-title" className="relative h-[480svh]">
      <div className="sticky top-0 flex h-svh flex-col justify-end px-5 pb-5 sm:px-8 lg:justify-center lg:px-12 lg:pb-0">
        <div className="mx-auto w-full max-w-[1504px]">
          <div className="bg-relief-ink p-6 text-white sm:p-8 lg:w-[min(38vw,560px)] lg:p-10">
            <h2 id="approach-title" className="font-archivo text-lg font-semibold tracking-normal text-relief-pale">How we invest, one stage at a time</h2>
            <ol className="mt-5 grid lg:mt-8">
              {PRINCIPLES.map((item, index) => (
                <li
                  key={item.title}
                  className={`col-start-1 row-start-1 transition duration-500 ease-settle motion-reduce:transition-none ${
                    index === active ? 'opacity-100' : `opacity-0 ${index < active ? '-translate-y-6' : 'translate-y-6'}`
                  }`}
                >
                  <h3 className="font-archivo text-[2.1rem] font-bold leading-[1.02] tracking-tight sm:text-5xl">{item.title}</h3>
                  <p className="mt-4 max-w-[42ch] text-[17px] leading-relaxed text-white/85 lg:text-lg">{item.text}</p>
                  <p className="mt-5 text-[15px] text-relief-ember lg:mt-8">{item.place}, <span className="tabular-nums">{item.metres.toLocaleString('en')} m</span></p>
                </li>
              ))}
            </ol>
            <div className="mt-5 grid grid-cols-4 gap-1.5" aria-hidden="true">
              {PRINCIPLES.map((item, index) => (
                <span key={item.title} className="h-1 overflow-hidden bg-white/20">
                  <span className={`block h-full origin-left bg-relief-ember transition-transform duration-700 ease-settle ${index <= active ? 'scale-x-100' : 'scale-x-0'}`} />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
