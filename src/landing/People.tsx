import { Link } from 'react-router-dom';
import { QUESTIONS, TEAM } from './content';
import ContourPortrait from '../site/ContourPortrait';
import { Reveal } from './motion';

const TONES = ['', 'bg-relief-forest text-relief-pale', 'bg-relief-grass text-relief-ink', '', 'bg-relief-laterite text-white'];

export function Team() {
  return (
    <section id="team" aria-labelledby="team-title" className="relative bg-white text-relief-ink">
      <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 lg:px-12 lg:py-40">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <Reveal><h2 id="team-title" className="max-w-[14ch] font-archivo text-5xl font-bold leading-[0.95] tracking-[-0.035em] sm:text-7xl lg:text-8xl">The people you will deal with</h2></Reveal>
          <Link to="/leadership" className="bg-relief-ink px-6 py-4 font-semibold text-white transition-colors hover:bg-relief-laterite">Read their backgrounds</Link>
        </div>
        <ul className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:mt-20 lg:grid-cols-5 lg:gap-x-5">
          {TEAM.map((person, index) => (
            <li key={person.name}>
              <Reveal delay={['', 'delay-75', 'delay-150', 'delay-200', 'delay-300'][index]}>
                <div className="aspect-[3/4] overflow-hidden bg-relief-pale">
                  {person.image
                    ? <img src={person.image} alt={person.name} loading="lazy" width={720} height={960} className={`h-full w-full object-cover object-top ${person.crop ?? ''}`} />
                    : <ContourPortrait name={person.name} tone={TONES[index]} />}
                </div>
                <h3 className="mt-4 font-archivo text-xl font-bold leading-tight tracking-tight">{person.name}</h3>
                <p className="mt-1.5 text-[15px] leading-snug text-relief-ink/75">{person.role}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Questions() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="relative bg-relief-mist text-relief-ink">
      <div className="mx-auto grid max-w-[1600px] gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:px-12 lg:py-36">
        <Reveal><h2 id="faq-title" className="max-w-[10ch] font-archivo text-5xl font-bold leading-[0.95] tracking-[-0.035em] sm:text-6xl lg:text-7xl">Before you get in touch</h2></Reveal>
        <div className="border-b-2 border-relief-ink">
          {QUESTIONS.map((item) => (
            <details key={item.q} name="faq" className="group border-t-2 border-relief-ink">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 font-archivo text-xl font-semibold leading-snug tracking-tight focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-relief-laterite sm:text-2xl [&::-webkit-details-marker]:hidden">
                {item.q}
                <span aria-hidden="true" className="text-3xl font-normal leading-none transition-transform duration-300 group-open:rotate-45">+</span>
              </summary>
              <p className="max-w-[60ch] pb-8 text-[17px] leading-relaxed text-relief-ink/85 lg:text-lg">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
