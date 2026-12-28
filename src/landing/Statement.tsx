import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Link } from 'react-router-dom';
import { prefersStill } from './prefersStill';

const TEXT = 'We are an investment holding company. We pair patient capital with hands-on operating experience, and we stay close to the businesses we own.';

const ROUTES = [
  { title: 'I want to invest', text: 'For accredited investors, family offices and institutions. Apply for access, then review open opportunities in the portal.', link: 'Apply for access', to: '/portal/register', tone: 'bg-relief-forest text-white', bar: 'bg-relief-pale text-relief-ink' },
  { title: 'I run a company', text: 'For founders and management teams seeking capital and an active partner. Start with what we look for.', link: 'Read our criteria', to: '/investment-criteria', tone: 'bg-relief-laterite text-white', bar: 'bg-white text-relief-ink' },
];

export default function Statement() {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (prefersStill() || !ref.current) return;
    const context = gsap.context(() => {
      gsap.fromTo('[data-word]', { opacity: 0.16 }, {
        opacity: 1,
        ease: 'none',
        stagger: 0.1,
        scrollTrigger: { trigger: ref.current, start: 'top 82%', end: 'bottom 48%', scrub: true },
      });
    }, ref);
    return () => context.revert();
  }, []);

  return (
    <section id="intro" aria-label="About TerraVest" className="relative bg-white">
      <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 sm:py-32 lg:px-12 lg:py-44">
        <p ref={ref} className="max-w-[22ch] font-archivo text-[2.35rem] font-semibold leading-[1.06] tracking-[-0.03em] text-relief-ink sm:text-6xl lg:max-w-[24ch] lg:text-[5.4rem]">
          {TEXT.split(' ').map((word, index) => <span key={index} data-word>{word} </span>)}
        </p>
      </div>
      <div className="grid lg:grid-cols-2">
        {ROUTES.map((route) => (
          <Link key={route.to} to={route.to} className={`group flex min-h-[340px] flex-col justify-between gap-10 p-5 pt-8 sm:p-8 lg:min-h-[440px] lg:p-12 ${route.tone}`}>
            <span className="block">
              <span className="block font-archivo text-5xl font-bold leading-none tracking-[-0.03em] transition-[font-stretch] duration-700 ease-settle [font-stretch:88%] group-hover:[font-stretch:112%] group-focus-visible:[font-stretch:112%] motion-reduce:transition-none sm:text-6xl lg:text-7xl">{route.title}</span>
              <span className="mt-6 block max-w-[44ch] text-lg leading-relaxed text-white/90">{route.text}</span>
            </span>
            <span className={`flex items-center justify-between px-6 py-4 text-lg font-semibold ${route.bar}`}>
              {route.link}
              <span aria-hidden="true" className="transition-transform duration-500 ease-settle group-hover:translate-x-2">→</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
