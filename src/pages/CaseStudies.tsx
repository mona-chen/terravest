import { Link } from 'react-router-dom';
import { Reveal } from '../landing/motion';
import PageShell from '../site/PageShell';
import { BAND, DARK_BUTTON, HEADING, LIGHT_BUTTON } from '../site/styles';

const caseStudies = [
  {
    id: 'africapital',
    company: 'AfriCapital Finance',
    sector: 'Financial Services',
    location: 'Douala, Cameroon',
    year: '2021',
    image: '/performance-city.jpg',
    headline: 'Transforming a regional bank into a digital finance leader',
    challenge: 'AfriCapital was a traditional microfinance institution with limited digital capabilities, struggling to scale beyond its physical branch network.',
    solution: 'We partnered with management to develop a comprehensive digital transformation strategy, investing in mobile banking infrastructure and expanding the loan portfolio.',
    results: [
      { metric: '3.5x', label: 'Revenue growth' },
      { metric: '250K+', label: 'New digital customers' },
      { metric: '45%', label: 'Cost reduction' },
    ],
    quote: 'TerraVest\'s strategic guidance and capital enabled us to leapfrog traditional banking models and become a fintech leader in Central Africa.',
    quotee: 'Marie-Claire Nkoulou, CEO',
  },
  {
    id: 'greenenergy',
    company: 'GreenEnergy Cameroon',
    sector: 'Energy',
    location: 'Yaoundé, Cameroon',
    year: '2020',
    image: '/sectors/energy.jpg',
    headline: 'Building sustainable energy infrastructure',
    challenge: 'Rural communities lacked reliable electricity access, hampering economic development and quality of life.',
    solution: 'Developed a distributed solar power network with mini-grids serving off-grid communities, combined with pay-as-you-go financing models.',
    results: [
      { metric: '150K', label: 'People connected' },
      { metric: '85%', label: 'Renewable energy' },
      { metric: '$12M', label: 'Social impact value' },
    ],
    quote: 'The partnership with TerraVest allowed us to scale our impact while maintaining financial sustainability.',
    quotee: 'Dr. Paul Essomba, Founder',
  },
  {
    id: 'techventures',
    company: 'TechVentures Douala',
    sector: 'Technology',
    location: 'Douala, Cameroon',
    year: '2022',
    image: '/sectors/technology.jpg',
    headline: 'Scaling a fintech across West Africa',
    challenge: 'A promising fintech startup needed capital and expertise to scale across West Africa.',
    solution: 'Led a Series B funding round and provided operational support for expansion into Ghana and Nigeria.',
    results: [
      { metric: '5x', label: 'User growth' },
      { metric: '3', label: 'Countries' },
      { metric: '$50M', label: 'Valuation' },
    ],
    quote: 'TerraVest understood our vision and provided the resources to turn it into reality.',
    quotee: 'Kofi Mensah, Co-founder',
  },
  {
    id: 'agriprocess',
    company: 'AgriProcess Yaoundé',
    sector: 'Agriculture',
    location: 'Yaoundé, Cameroon',
    year: '2019',
    image: '/sectors/agriculture.jpg',
    headline: 'Modernizing agricultural supply chains',
    challenge: 'Post-harvest losses were devastating farmer incomes and food security in the region.',
    solution: 'Built modern processing facilities and established direct farmer partnerships with fair pricing guarantees.',
    results: [
      { metric: '60%', label: 'Loss reduction' },
      { metric: '12K', label: 'Farmers supported' },
      { metric: '3x', label: 'Farmer income' },
    ],
    quote: 'Working with TerraVest transformed our business and the lives of thousands of farming families.',
    quotee: 'Isabelle Fouda, Managing Director',
  },
];

const TONES = [
  { band: 'bg-white', rule: 'border-relief-ink', figure: 'text-relief-laterite' },
  { band: 'bg-relief-grass', rule: 'border-relief-ink', figure: 'text-relief-ink' },
  { band: 'bg-relief-forest text-white', rule: 'border-white/60', figure: 'text-relief-grass' },
  { band: 'bg-relief-mist', rule: 'border-relief-ink', figure: 'text-relief-laterite' },
];

export default function CaseStudies() {
  return (
    <PageShell
      title="Case studies"
      heading="How the work gets done"
      lead="Four companies: the problem each one faced, what we did together, and what changed."
      tone="bg-relief-mist"
      view={{ x: 7, z: 12, span: 24 }}
    >
      <nav aria-label="Case studies" className="bg-relief-ink text-white">
        <ul className="mx-auto grid max-w-[1600px] px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:px-12">
          {caseStudies.map((study) => (
            <li key={study.id}>
              <a href={`#${study.id}`} className="block py-5 pr-6 transition-colors hover:text-relief-grass lg:py-8">
                <span className="block font-archivo text-xl font-bold leading-tight tracking-tight">{study.company}</span>
                <span className="mt-1 block text-[15px] text-relief-pale">{study.sector}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {caseStudies.map((study, index) => {
        const tone = TONES[index % TONES.length];
        return (
          <article key={study.id} id={study.id} aria-labelledby={`${study.id}-title`} className={`scroll-mt-16 ${tone.band}`}>
            <div className={BAND}>
              <p className="text-lg font-semibold">{study.company}, {study.location}, {study.year}</p>
              <h2 id={`${study.id}-title`} className={`${HEADING} mt-4 max-w-[18ch]`}>{study.headline}</h2>
              <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
                <Reveal>
                  <div className="aspect-[16/10] overflow-hidden"><img src={study.image} alt="" loading="lazy" width={1344} height={768} className="h-full w-full object-cover" /></div>
                </Reveal>
                <div className="space-y-8">
                  <div><h3 className="font-archivo text-2xl font-bold tracking-tight">The problem</h3><p className="mt-3 text-lg leading-relaxed">{study.challenge}</p></div>
                  <div><h3 className="font-archivo text-2xl font-bold tracking-tight">What we did</h3><p className="mt-3 text-lg leading-relaxed">{study.solution}</p></div>
                </div>
              </div>
              <dl className="mt-12 grid gap-x-8 sm:grid-cols-3 lg:mt-16">
                {study.results.map((result) => (
                  <div key={result.label} className={`flex flex-col-reverse justify-end border-t-2 py-5 ${tone.rule}`}>
                    <dt className="text-[17px]">{result.label}</dt>
                    <dd className={`font-archivo text-6xl font-extrabold leading-none tracking-[-0.04em] lg:text-7xl ${tone.figure}`}>{result.metric}</dd>
                  </div>
                ))}
              </dl>
              <figure className="mt-10 lg:mt-14">
                <blockquote className="max-w-[36ch] font-archivo text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">“{study.quote}”</blockquote>
                <figcaption className="mt-4 text-[17px]">{study.quotee}</figcaption>
              </figure>
            </div>
          </article>
        );
      })}

      <section aria-labelledby="next-title" className="bg-relief-laterite text-white">
        <div className={`${BAND} flex flex-wrap items-end justify-between gap-10`}>
          <h2 id="next-title" className={`${HEADING} max-w-[13ch]`}>Could yours be next?</h2>
          <div className="flex flex-wrap gap-3">
            <Link to="/investment-criteria" className={DARK_BUTTON.replace('hover:bg-relief-laterite', 'hover:bg-relief-forest')}>Read our criteria</Link>
            <Link to="/#contact" className={LIGHT_BUTTON}>Contact us</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
