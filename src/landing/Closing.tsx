import type { RefObject } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../site/Footer';
import { EMAIL } from './content';

/** Transparent, so the relief shows again: the summit, above the cloud. */
export default function Closing({ sectionRef }: { sectionRef: RefObject<HTMLElement | null> }) {
  return (
    <section id="contact" ref={sectionRef} aria-labelledby="contact-title" className="relative flex min-h-[150svh] flex-col justify-between text-white">
      <div className="mx-auto w-full max-w-[1600px] px-5 pt-32 sm:px-8 lg:px-12 lg:pt-44">
        <h2 id="contact-title" className="max-w-[9ch] font-archivo text-6xl font-extrabold leading-[0.9] tracking-[-0.045em] sm:text-8xl lg:text-[8.5vw] lg:[font-stretch:112%] 2xl:text-[8.6rem]">Start the climb</h2>
        <p className="mt-7 max-w-[36ch] text-xl leading-snug text-white/90 sm:text-2xl">Whether you have capital to place or a company to grow, tell us where you are today.</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <a href={`mailto:${EMAIL}`} className="bg-relief-laterite px-6 py-4 font-semibold transition-colors hover:bg-white hover:text-relief-ink">Email {EMAIL}</a>
          <Link to="/portal/register" className="bg-white px-6 py-4 font-semibold text-relief-ink transition-colors hover:bg-relief-pale">Apply as an investor</Link>
        </div>
      </div>

      <Footer className="mt-[46svh]" />
    </section>
  );
}
