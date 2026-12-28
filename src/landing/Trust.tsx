import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GOVERNANCE, MARKETS, PORTAL_STEPS } from './content';
import { Reveal } from './motion';

export function Governance() {
  return (
    <section id="governance" aria-labelledby="governance-title" className="relative bg-relief-basalt text-white">
      <div className="mx-auto grid max-w-[1600px] lg:grid-cols-2">
        <div className="relative min-h-[320px] overflow-hidden lg:min-h-full">
          <img src="/governance-facade.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        </div>
        <div className="px-5 py-20 sm:px-8 lg:px-16 lg:py-36">
          <Reveal><h2 id="governance-title" className="max-w-[12ch] font-archivo text-5xl font-bold leading-[0.95] tracking-[-0.035em] sm:text-6xl lg:text-7xl">Trust is built in the structure</h2></Reveal>
          <dl className="mt-14 lg:mt-20">
            {GOVERNANCE.map((item) => (
              <Reveal key={item.title}>
                <div className="grid gap-2 border-t border-white/25 py-7 sm:grid-cols-[12rem_1fr] sm:gap-8">
                  <dt className="font-archivo text-xl font-semibold">{item.title}</dt>
                  <dd className="max-w-[46ch] text-[17px] leading-relaxed text-white/80">{item.text}</dd>
                </div>
              </Reveal>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

export function Portal() {
  const [active, setActive] = useState(0);
  const step = PORTAL_STEPS[active];

  return (
    <section id="portal" aria-labelledby="portal-title" className="relative bg-relief-pale text-relief-ink">
      <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 lg:px-12 lg:py-40">
        <Reveal><h2 id="portal-title" className="max-w-[16ch] font-archivo text-5xl font-bold leading-[0.95] tracking-[-0.035em] sm:text-7xl lg:text-8xl">You can see every step of your investment</h2></Reveal>
        <div className="mt-14 grid gap-10 lg:mt-20 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
          <ol>
            {PORTAL_STEPS.map((item, index) => (
              <li key={item.title} className="border-t-2 border-relief-ink/20">
                <button type="button" aria-pressed={active === index} onClick={() => setActive(index)} className="w-full py-5 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-relief-ink">
                  <span className={`block font-archivo text-3xl font-bold tracking-tight transition-[font-stretch,opacity] duration-500 ease-settle motion-reduce:transition-none lg:text-4xl ${active === index ? '[font-stretch:112%]' : 'opacity-70 [font-stretch:88%] hover:opacity-100'}`}>{item.title}</span>
                  <span className={`grid transition-[grid-template-rows] duration-500 ease-settle motion-reduce:transition-none ${active === index ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                    <span className="min-h-0 overflow-hidden"><span className="block max-w-[46ch] pt-3 text-[17px] leading-relaxed">{item.text}</span></span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div className="self-start bg-relief-forest p-5 sm:p-10 lg:p-14">
            <div key={active} aria-live="polite" className="animate-fade-up bg-white p-6 motion-reduce:animate-none sm:p-9">
              <p className="font-archivo text-2xl font-bold tracking-tight sm:text-3xl">{step.panel}</p>
              <ul className="mt-6">
                {step.rows.map(([name, status], index) => (
                  <li key={name} className={`flex animate-fade-up items-center justify-between gap-4 border-t border-relief-ink/15 py-5 motion-reduce:animate-none ${['[animation-delay:150ms]', '[animation-delay:300ms]', '[animation-delay:450ms]'][index]}`}>
                    <span className="text-[17px]">{name}</span>
                    <span className={`px-3 py-1.5 text-[15px] font-semibold ${status === 'To acknowledge' ? 'bg-relief-grass' : 'bg-relief-pale'}`}>{status}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-5 text-[15px] text-relief-pale">Illustration of the portal, simplified.</p>
          </div>
        </div>
        <div className="mt-14 flex flex-wrap gap-3">
          <Link to="/portal/register" className="bg-relief-ink px-6 py-4 font-semibold text-white transition-colors hover:bg-relief-laterite">Apply for access</Link>
          <Link to="/portal/login" className="bg-white px-6 py-4 font-semibold transition-colors hover:bg-relief-mist">Sign in</Link>
        </div>
      </div>
    </section>
  );
}

const WEST = -10;
const EAST = 48;
const NORTH = 16;
const SOUTH = -9;
const left = (lon: number) => ((lon - WEST) / (EAST - WEST)) * 1000;
const top = (lat: number) => ((NORTH - lat) / (NORTH - SOUTH)) * 431;

export function Presence() {
  const [home, ...others] = MARKETS;
  return (
    <section id="presence" aria-labelledby="presence-title" className="relative overflow-hidden bg-relief-forest text-white">
      <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 lg:px-12 lg:py-36">
        <Reveal><h2 id="presence-title" className="max-w-[20ch] font-archivo text-5xl font-bold leading-[0.95] tracking-[-0.035em] sm:text-7xl lg:text-8xl">Rooted in Cameroon, working across the continent</h2></Reveal>
        <Reveal className="mt-14 lg:mt-20">
          <svg viewBox="0 0 1000 431" className="hidden h-auto w-full overflow-visible sm:block" role="img" aria-label="Cameroon, Nigeria, Ghana and Kenya plotted by latitude and longitude">
            {[-10, 0, 10, 20, 30, 40].map((lon) => <line key={lon} x1={left(lon)} x2={left(lon)} y1="0" y2="431" className="stroke-white/15" />)}
            {[10, 5, 0, -5].map((lat) => <line key={lat} x1="0" x2="1000" y1={top(lat)} y2={top(lat)} className={lat ? 'stroke-white/15' : 'stroke-relief-ember'} />)}
            <text x="1000" y={top(0) + 20} textAnchor="end" className="fill-relief-ember text-[13px]">Equator</text>
            {others.map((market) => {
              const [x1, y1, x2, y2] = [left(home.lon), top(home.lat), left(market.lon), top(market.lat)];
              return <path key={market.name} d={`M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - Math.abs(x2 - x1) * 0.22} ${x2} ${y2}`} className="fill-none stroke-relief-pale stroke-[1.5]" />;
            })}
            {MARKETS.map((market, index) => {
              const x = left(market.lon);
              const y = top(market.lat);
              const label = market.side === 'above' ? y - 34 : market.side === 'right' ? y - 24 : y + 34;
              const textX = market.side === 'right' ? x + 16 : x;
              const anchor = market.side === 'right' ? 'start' : 'middle';
              return (
                <g key={market.name}>
                  <circle cx={x} cy={y} r={index ? 7 : 13} className={index ? 'fill-relief-pale' : 'fill-relief-ember'} />
                  <text x={textX} y={label} textAnchor={anchor} className="fill-white font-archivo text-[23px] font-bold">{market.name}</text>
                  <text x={textX} y={label + 18} textAnchor={anchor} className="fill-relief-pale text-[13px]">{market.role}</text>
                </g>
              );
            })}
          </svg>
          <ul className="sm:hidden">
            {MARKETS.map((market, index) => (
              <li key={market.name} className="flex items-baseline justify-between gap-4 border-t border-white/25 py-5">
                <span className={`font-archivo text-3xl font-bold tracking-tight ${index ? '' : 'text-relief-ember'}`}>{market.name}</span>
                <span className="text-[15px] text-relief-pale">{market.role}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
