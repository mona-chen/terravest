/**
 * Copy for the landing page. Figures, testimonials and performance claims are
 * deliberately absent: see CONTENT_TO_VERIFY.md before adding any.
 */
export const NAV = [
  { label: 'Approach', id: 'approach' },
  { label: 'Sectors', id: 'sectors' },
  { label: 'Governance', id: 'governance' },
  { label: 'Team', id: 'team' },
  { label: 'Contact', id: 'contact' },
];

export const PAGES = [
  { label: 'Investment criteria', to: '/investment-criteria' },
  { label: 'Leadership', to: '/leadership' },
  { label: 'Case studies', to: '/case-studies' },
  { label: 'News', to: '/news' },
  { label: 'Careers', to: '/careers' },
];

export const PRINCIPLES = [
  {
    place: 'Atlantic coast',
    metres: 0,
    title: 'Strategic focus',
    text: 'We concentrate on sectors where we have deep expertise and can add operational value beyond capital.',
  },
  {
    place: 'Buea',
    metres: 870,
    title: 'Risk management',
    text: 'Every investment goes through rigorous due diligence, with a clear plan for each risk before we commit.',
  },
  {
    place: 'Forest edge',
    metres: 2000,
    title: 'Value creation',
    text: 'We work alongside portfolio companies on growth, efficiency and market expansion.',
  },
  {
    place: 'Upper slopes',
    metres: 3000,
    title: 'Partnership model',
    text: 'We align with management teams and share both risk and reward, openly.',
  },
];

export const SECTORS = [
  { name: 'Agriculture & agri-processing', text: 'Food security demand at home, with export potential.', image: '/sectors/agriculture.jpg', band: 'bg-relief-grass text-relief-ink', fill: 'fill-relief-grass' },
  { name: 'Hospitality & tourism', text: 'Tourism growth that lifts the local economies around it.', image: '/sectors-city.jpg', band: 'bg-[#B7B765] text-relief-ink', fill: 'fill-[#B7B765]' },
  { name: 'Sustainability & climate', text: 'Climate finance and impact investment.', image: '/sustainability-renewables.jpg', band: 'bg-[#8FB07A] text-relief-ink', fill: 'fill-[#8FB07A]' },
  { name: 'Healthcare & life sciences', text: 'Essential services that people need in every economic cycle.', image: '/sectors/healthcare.jpg', band: 'bg-relief-sage text-relief-ink', fill: 'fill-relief-sage' },
  { name: 'Technology & digital', text: 'Digital businesses with room to scale across markets.', image: '/sectors/technology.jpg', band: 'bg-relief-slope text-white', fill: 'fill-relief-slope' },
  { name: 'Finance & fintech', text: 'Digital payments reaching people without bank accounts.', image: '/performance-city.jpg', band: 'bg-relief-forest text-white', fill: 'fill-relief-forest' },
  { name: 'Real estate & assets', text: 'Growing urban demand for places to live and work.', image: '/sectors/real-estate.jpg', band: 'bg-[#5A2A1E] text-white', fill: 'fill-[#5A2A1E]' },
  { name: 'Infrastructure & logistics', text: 'Long-lived assets that keep goods and people moving.', image: '/sectors/infrastructure.jpg', band: 'bg-[#93351F] text-white', fill: 'fill-[#93351F]' },
  { name: 'Energy & utilities', text: 'Rising demand for power, met with recurring revenue.', image: '/sectors/energy.jpg', band: 'bg-relief-laterite text-white', fill: 'fill-relief-laterite' },
];

export const GOVERNANCE = [
  { title: 'Board oversight', text: 'Investments are overseen at board level, with operational support behind them.' },
  { title: 'Transparency', text: 'Investors see their holdings, documents and capital calls in one private portal.' },
  { title: 'Compliance', text: 'Legal, regulatory, environmental and social risk is reviewed as part of the investment decision.' },
];

export const PORTAL_STEPS = [
  {
    title: 'Apply',
    text: 'Create an account and confirm your email. Our team reviews eligibility before any access is given.',
    panel: 'Your application',
    rows: [['Email address', 'Confirmed'], ['Eligibility review', 'Approved'], ['Portal access', 'Open']],
  },
  {
    title: 'Review',
    text: 'Read the terms, the documents and the risks of each open opportunity.',
    panel: 'Opportunity',
    rows: [['Terms', 'Available'], ['Documents', 'Available'], ['Risk disclosure', 'To acknowledge']],
  },
  {
    title: 'Commit',
    text: 'Submit an investment request. Funds are confirmed by a designated approver, never automatically.',
    panel: 'Investment request',
    rows: [['Request', 'Approved'], ['Payment', 'Received'], ['Funds', 'Confirmed']],
  },
  {
    title: 'Follow',
    text: 'See holdings, valuations, capital calls and tax documents, and message the team directly.',
    panel: 'Your holding',
    rows: [['Holding', 'Active'], ['Latest valuation', 'Recorded'], ['Documents', 'Filed']],
  },
];

export const MARKETS = [
  { name: 'Cameroon', role: 'Headquarters', lon: 12.7, lat: 5.7, side: 'below' },
  { name: 'Nigeria', role: 'Expansion market', lon: 8.7, lat: 9.1, side: 'above' },
  { name: 'Ghana', role: 'West Africa hub', lon: -1, lat: 7.9, side: 'below' },
  { name: 'Kenya', role: 'East Africa hub', lon: 37.9, lat: 0.5, side: 'right' },
] as const;

export const TEAM = [
  { name: 'Ndong Mebenga Octave Nérée', role: 'Chief Executive Officer', image: '/team/ndong-mebenga.webp', crop: 'origin-[50%_85%] scale-[1.55]' },
  { name: 'Achuo Anang Stanislaus', role: 'Director, Project Finance Architecture & Design' },
  { name: 'Itoe Martin Ndobe', role: 'Risk, Compliance & Validation Expert' },
  { name: 'Nanga Nku', role: 'Finance & Healthcare Strategy', image: '/team/nanga-nku.webp' },
  { name: 'Kelly Hopkins Afukeze', role: 'Business Analyst, Junior Expert' },
];

export const QUESTIONS = [
  { q: 'How do I become an investor?', a: 'Apply through the investor portal. We work with accredited investors, family offices and institutions, and our team reviews every application before giving access.' },
  { q: 'What is the minimum investment?', a: 'It depends on the opportunity. Once you are approved, each one shows its own minimum and terms in the portal.' },
  { q: 'How long do you hold an investment?', a: 'We are patient capital, and the horizon depends on the sector and the stage of the company. Each opportunity states its own expected term.' },
  { q: 'I run a company. How do I pitch?', a: 'Read the investment criteria first. If there is a fit, email us your business plan. We look for strong teams, proven traction and real room to grow.' },
  { q: 'What do you offer beyond capital?', a: 'Strategic guidance, access to our network, help with hiring and financial planning, and introductions to customers and partners.' },
];

export const EMAIL = 'contact@terravest.cm';
