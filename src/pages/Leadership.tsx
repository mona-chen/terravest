import { Reveal } from '../landing/motion';
import ContourPortrait from '../site/ContourPortrait';
import PageShell from '../site/PageShell';
import { BAND, DARK_BUTTON, HEADING } from '../site/styles';

type Leader = {
  name: string;
  role: string;
  image?: string;
  /** Tightens a photo in which the person is small in the frame. */
  crop?: string;
  bio: string;
  education: string[];
  previous: string[];
  focus: string[];
  email: string;
};

const leaders: Leader[] = [
  {
    name: 'Ndong Mebenga Octave Nérée',
    role: 'Chief Executive Officer',
    image: '/team/ndong-mebenga.webp',
    crop: 'origin-[50%_85%] scale-[1.55]',
    bio: 'Dynamic executive serving as the Chief Executive Officer of TerraVest Holdings. With a multidisciplinary foundation at the intersection of communication, economic systems, and institutional engagement, he leads the firm\'s mission to deliver cutting-edge financial advisory solutions across Africa and global markets. His leadership is defined by a commitment to unlocking capital flows, structuring transformative projects, and bridging opportunities between Africa and global markets.',
    education: [
      "Master's Degree, Information and Communication Sciences (research-oriented)",
      'Studies in Economics, Marketing, and Commercial Strategy'
    ],
    previous: [
      'Supported implementation of information systems at national development structures',
      'Produced communication platforms on decentralised governance and territorial development',
      'Engaged with ministries and national agencies in Cameroon'
    ],
    focus: [
      'Strategic representation across emerging and frontier markets',
      'Infrastructure and project finance advisory',
      'Innovative and blended finance solutions'
    ],
    email: 'ceo@terravest.cm',
  },
  {
    name: 'Achuo Anang Stanislaus',
    role: 'Director, Project Finance Architecture & Design',
    bio: 'Civil engineer and infrastructure specialist serving as Director of Project Finance Architecture & Design. He leads the integration of engineering design with financial structuring, ensuring infrastructure projects meet the rigorous standards required by global investors, development finance institutions, and sovereign stakeholders. He is a Transport Consultant with the World Bank Group, contributing to the African Transport Policy Program (SSATP).',
    education: [
      "Master of Engineering (MEng) in Civil Engineering – ENSTP, Yaoundé",
      'Research focus: Urban stormwater management and resilient drainage systems'
    ],
    previous: [
      'World Bank Group – Transport Consultant, African Transport Policy Program (SSATP)',
      'Urban mobility systems and BRT corridors in Côte d\'Ivoire',
      'Railway rehabilitation and resilient rural infrastructure development'
    ],
    focus: [
      'Infrastructure project design and engineering optimisation',
      'Project finance alignment and investment readiness',
      'Climate-resilient transport infrastructure advisory'
    ],
    email: 'projects@terravest.cm',
  },
  {
    name: 'Itoe Martin Ndobe',
    role: 'Risk, Compliance & Validation Expert',
    bio: 'Risk, Compliance, and Validation Expert bringing a strong foundation in business law, regulatory compliance, and transaction structuring within complex institutional and commercial environments. He plays a critical role in strengthening TerraVest\'s ability to deliver credible, compliant, and execution-ready financial and investment solutions across Africa and international markets.',
    education: [
      "Master's Level (in progress) – Intellectual Property Law",
      "Maîtrise (Master's equivalent) – Business Law",
      "Bachelor's Degree – University of Yaoundé II, Soa"
    ],
    previous: [
      'Land administration and regulatory compliance',
      'Business transaction support and negotiation facilitation',
      'Customs and trade facilitation coordination',
      'Tax and fiscal compliance advisory'
    ],
    focus: [
      'Expertise in intellectual property rights protection',
      'Regulatory conformity and documentation integrity',
      'Governance and public sector interface'
    ],
    email: 'compliance@terravest.cm',
  },
  {
    name: 'Nanga Nku',
    role: 'Finance & Healthcare Strategy',
    image: '/team/nanga-nku.webp',
    bio: 'Public health leader specializing in immunization program strategy, operations, and performance optimization. She brings a strong background in financial and operational management, having led high-value portfolios, overseen multi-million-dollar reconciliations, and managed teams in complex, performance-driven environments. Her leadership emphasizes data-driven decision-making, regulatory compliance, and operational excellence.',
    education: [
      "Master's degree in Corporate Finance",
      "Master's degree in Healthcare Administration"
    ],
    previous: [
      'Oversaw large-scale immunization program with multi-million-dollar budget',
      'Managed multi-million-dollar federal grant portfolio',
      'Led high-value portfolio reconciliations and performance-driven teams',
      'Strengthened partnerships with healthcare systems and educational institutions'
    ],
    focus: [
      'Data-driven decision-making and strategic initiative leadership',
      'Operational excellence in complex regulatory environments',
      'Cross-sector expertise in finance and healthcare administration'
    ],
    email: 'strategy@terravest.cm',
  },
  {
    name: 'Kelly Hopkins Afukeze',
    role: 'Business Analyst, Junior Expert',
    bio: 'Business Analyst – Junior Expert representing a new generation of analytically driven, technology-oriented talent at the intersection of finance, innovation, and policy. With advanced exposure to artificial intelligence, cybersecurity, leadership, and negotiation through globally recognised institutions, he contributes to TerraVest\'s mission of delivering innovative, data-driven, and future-oriented financial advisory solutions.',
    education: [
      'Advanced Secondary Education (A-Level Track – Social Sciences), Yaoundé',
      'Harvard University – Artificial Intelligence, Leadership',
      'Yale University – Negotiation, Psychology, Resilience',
      'MIT – Cybersecurity'
    ],
    previous: [
      'Prima Finance and Investment – Microfinance operations and client data analysis',
      'Mountain Hub (IT Company) – Digital solutions and cybersecurity protocols',
      'Fintech & Business Development Incubator – Market research and competitive analysis'
    ],
    focus: [
      'Active participant in Model United Nations (MUN) simulations',
      'Leadership and entrepreneurship initiatives',
      'Conferences on AI, digital finance, and innovation'
    ],
    email: 'analytics@terravest.cm',
  },
];

const expertise = [
  { title: 'Strategic advisory', text: 'Government and institutional advisory across emerging markets.' },
  { title: 'Infrastructure and design', text: 'Bankable, climate-resilient infrastructure projects.' },
  { title: 'Risk and compliance', text: 'Regulatory validation and transaction structuring from start to finish.' },
  { title: 'Technology and innovation', text: 'AI, cybersecurity and fintech brought into finance.' },
];

const TONES = ['bg-relief-pale text-relief-ink', 'bg-relief-forest text-relief-pale', 'bg-relief-grass text-relief-ink', 'bg-relief-pale text-relief-ink', 'bg-relief-laterite text-white'];

export default function Leadership() {
  return (
    <PageShell
      title="Leadership"
      heading="Who runs TerraVest"
      lead="Our leaders work across finance, law, compliance, infrastructure and technology, with experience in African markets."
      tone="bg-relief-pale"
      view={{ x: -1, z: 1, span: 17 }}
    >
      {leaders.map((leader, index) => (
        <section key={leader.name} aria-labelledby={`leader-${index}`} className={index % 2 ? 'bg-relief-mist' : 'bg-white'}>
          <div className="mx-auto grid max-w-[1600px] gap-10 px-5 py-16 sm:px-8 md:grid-cols-[minmax(0,300px)_1fr] lg:grid-cols-[minmax(0,400px)_1fr] lg:gap-20 lg:px-12 lg:py-28">
            <Reveal>
              <div className={`aspect-[3/4] max-w-[300px] overflow-hidden lg:max-w-none ${TONES[index % TONES.length]}`}>
                {leader.image
                  ? <img src={leader.image} alt={leader.name} width={720} height={960} loading={index ? 'lazy' : 'eager'} className={`h-full w-full object-cover object-top ${leader.crop ?? ''}`} />
                  : <ContourPortrait name={leader.name} tone={TONES[index % TONES.length]} />}
              </div>
            </Reveal>
            <div>
              <h2 id={`leader-${index}`} className="max-w-[16ch] font-archivo text-4xl font-bold leading-[0.98] tracking-[-0.035em] sm:text-5xl lg:text-6xl">{leader.name}</h2>
              <p className="mt-4 text-lg font-semibold text-relief-laterite lg:text-xl">{leader.role}</p>
              <p className="mt-6 max-w-[66ch] text-[17px] leading-relaxed lg:text-lg">{leader.bio}</p>
              <dl className="mt-10 grid gap-8 xl:grid-cols-3">
                {([['Education', leader.education], ['Experience', leader.previous], ['Focus areas', leader.focus]] as const).map(([label, items]) => (
                  <div key={label} className="border-t-2 border-relief-ink pt-4">
                    <dt className="font-archivo text-lg font-bold">{label}</dt>
                    <dd><ul className="mt-3 space-y-2.5 text-[15px] leading-snug text-relief-ink/85">{items.map((item) => <li key={item}>{item}</li>)}</ul></dd>
                  </div>
                ))}
              </dl>
              <a href={`mailto:${leader.email}`} className={`${DARK_BUTTON} mt-10`}>Email {leader.email}</a>
            </div>
          </div>
        </section>
      ))}

      <section aria-labelledby="expertise-title" className="bg-relief-forest text-white">
        <div className={BAND}>
          <h2 id="expertise-title" className={HEADING}>What we cover between us</h2>
          <ul className="mt-12 grid gap-x-8 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
            {expertise.map((item) => (
              <li key={item.title} className="border-t border-white/30 py-7">
                <h3 className="font-archivo text-2xl font-bold leading-tight tracking-tight">{item.title}</h3>
                <p className="mt-3 text-[17px] leading-relaxed text-white/80">{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PageShell>
  );
}
