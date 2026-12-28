import { Link } from 'react-router-dom';
import { EMAIL } from '../landing/content';
import { Reveal } from '../landing/motion';
import PageShell from '../site/PageShell';
import { BAND, DARK_BUTTON, HEADING, LIGHT_BUTTON } from '../site/styles';

const criteria = [
  {
    title: 'Investment Stage',
    description: 'Growth equity and buyout opportunities',
    details: ['Series B+', 'Buyouts', 'Recapitalizations', 'Secondary transactions'],
  },
  {
    title: 'Deal Size',
    description: 'Flexible check sizes based on opportunity',
    details: ['$5M to $50M equity', 'Lead or co-invest', 'Follow-on capacity'],
  },
  {
    title: 'Geography',
    description: 'Central, West and East Africa',
    details: ['Cameroon', 'Ghana', 'Nigeria', 'Kenya', 'Gabon'],
  },
  {
    title: 'Sectors',
    description: 'Strategic focus industries',
    details: ['Financial Services', 'Infrastructure', 'Energy', 'Technology', 'Healthcare'],
  },
  {
    title: 'Ownership',
    description: 'Flexible ownership structures',
    details: ['Majority stakes', 'Strategic minority', 'Board representation'],
  },
  {
    title: 'Hold Period',
    description: 'Long-term value creation',
    details: ['4 to 7 year horizon', 'Active management', 'Exit flexibility'],
  },
];

const requirements = [
  'Proven management team with track record',
  'Sustainable competitive advantage',
  'Clear path to profitability',
  'Revenue of $5M+ annually',
  'Strong governance and transparency',
  'Alignment with ESG principles',
];

/** Bars sit on a 19-week scale, which is every stage at its longest. */
const process = [
  { title: 'Initial screening', text: 'We review your business profile, financials and strategic fit against our criteria.', weeks: '1 to 2 weeks', bar: 'ml-0 w-[10.5%]' },
  { title: 'Due diligence', text: 'A full look at your financials, operations, market position and management team.', weeks: '4 to 8 weeks', bar: 'ml-[10.5%] w-[42.1%]' },
  { title: 'Investment committee', text: 'Our investment committee reviews the findings and decides.', weeks: '2 to 3 weeks', bar: 'ml-[52.6%] w-[15.8%]' },
  { title: 'Term sheet and closing', text: 'We negotiate terms, complete the legal documents and close.', weeks: '4 to 6 weeks', bar: 'ml-[68.4%] w-[31.6%]' },
];

const pitch = `mailto:${EMAIL}?subject=${encodeURIComponent('Business plan for review')}`;

export default function InvestmentCriteria() {
  return (
    <PageShell
      title="Investment criteria"
      heading="What we look for in a company"
      lead="We back strong companies across Africa. Check your business against these criteria before you write to us."
      tone="bg-relief-grass"
      view={{ x: 1, z: 3, span: 34 }}
      actions={<a href="#process" className={DARK_BUTTON}>See how long it takes</a>}
    >
      <section aria-labelledby="criteria-title" className={BAND}>
        <h2 id="criteria-title" className={HEADING}>Where we fit</h2>
        <dl className="mt-12 border-b-2 border-relief-ink lg:mt-16">
          {criteria.map((item) => (
            <div key={item.title} className="grid gap-x-10 gap-y-3 border-t-2 border-relief-ink py-7 md:grid-cols-[1fr_2fr] lg:py-9">
              <dt>
                <span className="block font-archivo text-2xl font-bold tracking-tight lg:text-3xl">{item.title}</span>
                <span className="mt-1.5 block text-relief-ink/75">{item.description}</span>
              </dt>
              <dd className="flex flex-wrap content-start gap-2">
                {item.details.map((detail) => <span key={detail} className="bg-relief-mist px-4 py-2.5 text-[17px] font-medium">{detail}</span>)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="profile-title" className="bg-relief-forest text-white">
        <div className={`${BAND} grid gap-14 lg:grid-cols-[1fr_1.3fr] lg:gap-20`}>
          <div>
            <h2 id="profile-title" className={HEADING}>The companies we say yes to</h2>
            <p className="mt-7 max-w-[44ch] text-lg leading-relaxed text-white/85">We bring more than capital: strategic guidance, operating experience and access to our network across Africa. In return, we ask for this.</p>
          </div>
          <ul>
            {requirements.map((item) => (
              <li key={item} className="border-t border-white/25 py-5 font-archivo text-2xl font-semibold leading-tight tracking-tight lg:text-3xl"><Reveal>{item}</Reveal></li>
            ))}
          </ul>
        </div>
      </section>

      <section id="process" aria-labelledby="process-title" className="scroll-mt-20 bg-relief-mist">
        <div className={BAND}>
          <h2 id="process-title" className={`${HEADING} max-w-[17ch]`}>11 to 19 weeks from first review to closing</h2>
          <ol className="mt-12 lg:mt-16">
            {process.map((step) => (
              <li key={step.title} className="border-t border-relief-ink/25 py-7">
                <div className="grid gap-2 md:grid-cols-[1fr_1.6fr_auto] md:items-baseline md:gap-10">
                  <h3 className="font-archivo text-2xl font-bold tracking-tight">{step.title}</h3>
                  <p className="max-w-[56ch] text-[17px] leading-relaxed text-relief-ink/85">{step.text}</p>
                  <p className="font-semibold tabular-nums md:w-32 md:text-right">{step.weeks}</p>
                </div>
                <div aria-hidden="true" className="mt-5 bg-relief-ink/10"><div className={`h-4 bg-relief-laterite ${step.bar}`} /></div>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[15px] text-relief-ink/75">Bars show each stage at its longest.</p>
        </div>
      </section>

      <section aria-labelledby="pitch-title" className="bg-relief-laterite text-white">
        <div className={`${BAND} flex flex-wrap items-end justify-between gap-10`}>
          <div>
            <h2 id="pitch-title" className={HEADING}>Think we fit?</h2>
            <p className="mt-6 max-w-[44ch] text-lg leading-relaxed">Send us your business plan for a first review.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={pitch} className={DARK_BUTTON.replace('hover:bg-relief-laterite', 'hover:bg-relief-forest')}>Email your plan</a>
            <Link to="/case-studies" className={LIGHT_BUTTON}>Read case studies</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
