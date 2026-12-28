import { useState } from 'react';
import { EMAIL } from '../landing/content';
import PageShell from '../site/PageShell';
import { BAND, DARK_BUTTON, FILTER, HEADING } from '../site/styles';

const benefits = [
  {
    title: 'Pay that competes',
    description: 'Market-leading salaries with performance bonuses and carry participation.',
  },
  {
    title: 'Health cover',
    description: 'Comprehensive health coverage for you and your family.',
  },
  {
    title: 'Time to learn',
    description: 'Continuous learning budget and professional certification support.',
  },
  {
    title: 'Work across markets',
    description: 'Work across multiple African markets with international travel.',
  },
  {
    title: 'Close to decisions',
    description: 'High-impact work with direct exposure to leadership.',
  },
  {
    title: 'Experienced colleagues',
    description: 'Work alongside industry experts and seasoned investors.',
  },
];

const openings = [
  {
    id: 1,
    title: 'Investment Associate',
    department: 'Investments',
    location: 'Douala, Cameroon',
    type: 'Full-time',
    experience: '2 to 4 years',
    description: 'Support the investment team in sourcing, evaluating, and executing transactions across our target sectors.',
    requirements: [
      'Bachelor\'s degree in Finance, Economics, or related field',
      '2 to 4 years experience in investment banking, private equity, or consulting',
      'Strong financial modeling and analysis skills',
      'Fluent in English and French',
    ],
  },
  {
    id: 2,
    title: 'Senior Analyst, Financial Services',
    department: 'Investments',
    location: 'Douala, Cameroon',
    type: 'Full-time',
    experience: '4 to 6 years',
    description: 'Lead sector research and due diligence for financial services investments.',
    requirements: [
      'Bachelor\'s degree; MBA or CFA preferred',
      '4 to 6 years experience in financial sector analysis',
      'Deep understanding of African banking and fintech landscape',
      'Strong network in the financial services industry',
    ],
  },
  {
    id: 3,
    title: 'Portfolio Operations Manager',
    department: 'Operations',
    location: 'Douala, Cameroon',
    type: 'Full-time',
    experience: '5 to 8 years',
    description: 'Work with portfolio companies to drive operational improvements and value creation.',
    requirements: [
      'MBA or equivalent advanced degree',
      '5 to 8 years in operations, consulting, or general management',
      'Experience in emerging markets preferred',
      'Strong project management and stakeholder management skills',
    ],
  },
  {
    id: 4,
    title: 'ESG & Impact Analyst',
    department: 'ESG',
    location: 'Douala, Cameroon',
    type: 'Full-time',
    experience: '3 to 5 years',
    description: 'Lead ESG due diligence and impact measurement across our investment portfolio.',
    requirements: [
      'Degree in Sustainability, Environmental Science, or related field',
      '3 to 5 years in ESG analysis or impact investing',
      'Knowledge of international ESG frameworks (SASB, GRI, etc.)',
      'Strong data analysis and reporting skills',
    ],
  },
  {
    id: 5,
    title: 'Investor Relations Associate',
    department: 'Investor Relations',
    location: 'Douala, Cameroon',
    type: 'Full-time',
    experience: '2 to 4 years',
    description: 'Support fundraising and ongoing communication with our investor base.',
    requirements: [
      'Bachelor\'s degree in Finance or related field',
      '2 to 4 years in investor relations, fundraising, or client service',
      'Excellent communication and presentation skills',
      'Experience with CRM systems and data rooms',
    ],
  },
];

const values = [
  {
    title: 'Excellence',
    description: 'We strive for excellence in everything we do, from investment decisions to portfolio support.',
  },
  {
    title: 'Integrity',
    description: 'We operate with the highest ethical standards and transparency in all our dealings.',
  },
  {
    title: 'Impact',
    description: 'We measure success not just in returns, but in the positive change we create.',
  },
  {
    title: 'Innovation',
    description: 'We embrace new ideas and approaches to solve complex challenges.',
  },
];

const departments = ['All', ...new Set(openings.map((job) => job.department))];
const applyLink = (title: string) => `mailto:${EMAIL}?subject=${encodeURIComponent(`Application: ${title}`)}`;

export default function Careers() {
  const [department, setDepartment] = useState('All');
  const jobs = openings.filter((job) => department === 'All' || job.department === department);

  return (
    <PageShell
      title="Careers"
      heading="Build companies with us"
      lead="Join a team that builds profitable, lasting businesses across Africa."
      tone="bg-[#E9A488]"
      view={{ x: 3, z: 6, span: 13 }}
      actions={<a href="#openings" className={DARK_BUTTON}>See open positions</a>}
    >
      <section id="openings" aria-labelledby="openings-title" className={`${BAND} scroll-mt-10`}>
        <h2 id="openings-title" className={HEADING}>Open positions</h2>
        <div role="group" aria-label="Filter by department" className="mt-8 flex flex-wrap gap-2">
          {departments.map((name) => (
            <button key={name} type="button" aria-pressed={department === name} onClick={() => setDepartment(name)} className={`${FILTER} bg-relief-mist hover:bg-relief-pale`}>{name}</button>
          ))}
        </div>
        <p role="status" className="mt-6 text-relief-ink/75">{jobs.length} {jobs.length === 1 ? 'position' : 'positions'}</p>
        <div className="mt-4 border-b-2 border-relief-ink">
          {jobs.map((job) => (
            <details key={job.id} className="group border-t-2 border-relief-ink">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-7 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-relief-laterite [&::-webkit-details-marker]:hidden">
                <span>
                  <span className="block font-archivo text-2xl font-bold leading-tight tracking-tight transition-[font-stretch] duration-500 ease-settle [font-stretch:90%] group-open:[font-stretch:108%] group-hover:[font-stretch:100%] motion-reduce:transition-none lg:text-4xl">{job.title}</span>
                  <span className="mt-2 block text-relief-ink/75">{job.department}, {job.location}, {job.type.toLowerCase()}</span>
                </span>
                <span aria-hidden="true" className="text-4xl leading-none transition-transform duration-300 group-open:rotate-45">+</span>
              </summary>
              <div className="grid gap-8 pb-12 lg:grid-cols-2 lg:gap-16">
                <div>
                  <p className="max-w-[52ch] text-lg leading-relaxed">{job.description}</p>
                  <a href={applyLink(job.title)} className={`${DARK_BUTTON} mt-7`}>Apply by email</a>
                </div>
                <div>
                  <h3 className="font-archivo text-xl font-bold">What you need</h3>
                  <ul className="mt-3">
                    {job.requirements.map((item) => <li key={item} className="border-t border-relief-ink/20 py-3 text-[17px] leading-snug">{item}</li>)}
                  </ul>
                </div>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="benefits-title" className="bg-relief-forest text-white">
        <div className={BAND}>
          <h2 id="benefits-title" className={HEADING}>What you get</h2>
          <ul className="mt-12 grid gap-x-10 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
            {benefits.map((item) => (
              <li key={item.title} className="border-t border-white/30 py-8">
                <h3 className="font-archivo text-2xl font-bold tracking-tight lg:text-3xl">{item.title}</h3>
                <p className="mt-3 max-w-[40ch] text-[17px] leading-relaxed text-white/85">{item.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="values-title" className="bg-relief-mist">
        <div className={`${BAND} grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20`}>
          <h2 id="values-title" className={HEADING}>What we hold to</h2>
          <dl>
            {values.map((item) => (
              <div key={item.title} className="grid gap-2 border-t-2 border-relief-ink py-6 sm:grid-cols-[12rem_1fr] sm:gap-8">
                <dt className="font-archivo text-2xl font-bold tracking-tight">{item.title}</dt>
                <dd className="max-w-[50ch] text-[17px] leading-relaxed text-relief-ink/85">{item.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </PageShell>
  );
}
