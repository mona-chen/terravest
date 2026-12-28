import { useState } from 'react';
import PageShell from '../site/PageShell';
import { BAND, FILTER, HEADING } from '../site/styles';

type NewsItem = { id: number; title: string; excerpt: string; category: string; date: string; image?: string };

// Newest first: the first item leads the page.
const newsItems: NewsItem[] = [
  {
    id: 1,
    title: 'TerraVest Announces $50M Fund II for Renewable Energy Projects',
    excerpt: 'The new fund will focus on solar and wind energy infrastructure across West and East Africa, building on the success of our first energy fund.',
    category: 'Company News',
    date: '2024-02-15',
    image: '/sectors/energy.jpg',
  },
  {
    id: 2,
    title: 'AfriCapital Finance Reaches 250,000 Digital Customers Milestone',
    excerpt: 'Our portfolio company celebrates a major milestone in financial inclusion, just two years after our initial investment.',
    category: 'Portfolio',
    date: '2024-02-08',
  },
  {
    id: 3,
    title: 'Jean-Pierre Moussa Named African CEO of the Year 2023',
    excerpt: 'TerraVest founder recognized for outstanding leadership in developing African enterprises and creating sustainable value.',
    category: 'Awards',
    date: '2024-01-22',
  },
  {
    id: 4,
    title: 'TerraVest Expands into Nigeria with Lagos Office Opening',
    excerpt: 'Strategic expansion into Africa\'s largest economy marks a new chapter in our regional growth strategy.',
    category: 'Company News',
    date: '2024-01-15',
  },
  {
    id: 5,
    title: 'GreenEnergy Cameroon Connects 150,000 People to Clean Power',
    excerpt: 'Our portfolio company achieves major impact milestone with solar mini-grids across rural Cameroon.',
    category: 'Portfolio',
    date: '2023-12-20',
  },
  {
    id: 6,
    title: 'TerraVest Releases 2023 ESG Impact Report',
    excerpt: 'Annual report highlights our commitment to sustainable investing and measurable social impact across our portfolio.',
    category: 'ESG',
    date: '2023-12-10',
  },
];

const categories = ['All', ...new Set(newsItems.map((item) => item.category))];
const [lead] = newsItems;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function News() {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const words = query.trim().toLowerCase();
  const filtering = category !== 'All' || words !== '';
  const items = newsItems.filter(
    (item) =>
      (filtering || item !== lead) &&
      (category === 'All' || item.category === category) &&
      `${item.title} ${item.excerpt}`.toLowerCase().includes(words),
  );

  return (
    <PageShell
      title="News"
      heading="News from TerraVest"
      lead="Investments, portfolio milestones and announcements."
      tone="bg-[#8FB07A]"
      view={{ x: -9, z: 9, span: 26 }}
    >
      {!filtering && (
        <article className="bg-relief-forest text-white">
          <div className="mx-auto grid max-w-[1600px] lg:grid-cols-2">
            <img src={lead.image} alt="" width={1344} height={768} className="h-64 w-full object-cover sm:h-96 lg:h-full" />
            <div className="px-5 py-14 sm:px-8 lg:px-16 lg:py-28">
              <p className="text-relief-pale"><time dateTime={lead.date}>{formatDate(lead.date)}</time>, {lead.category}</p>
              <h2 className="mt-5 font-archivo text-4xl font-bold leading-[1.02] tracking-[-0.03em] lg:text-5xl">{lead.title}</h2>
              <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-white/85">{lead.excerpt}</p>
            </div>
          </div>
        </article>
      )}

      <section aria-labelledby="news-title" className={BAND}>
        <div className="flex flex-wrap items-end justify-between gap-8">
          <h2 id="news-title" className={HEADING}>{filtering ? 'Results' : 'Earlier'}</h2>
          <label className="block w-full sm:w-80">
            <span className="mb-2 block font-semibold">Search news</span>
            <input id="news-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} className="h-12 w-full border-2 border-relief-ink bg-white px-4 text-base focus:outline focus:outline-[3px] focus:outline-relief-sage" />
          </label>
        </div>
        <div role="group" aria-label="Filter by category" className="mt-8 flex flex-wrap gap-2">
          {categories.map((name) => (
            <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(name)} className={`${FILTER} bg-relief-mist hover:bg-relief-pale`}>{name}</button>
          ))}
        </div>
        <p role="status" className="sr-only">{items.length} {items.length === 1 ? 'article' : 'articles'}</p>

        <ul className="mt-10 border-b-2 border-relief-ink">
          {items.map((item) => (
            <li key={item.id} className="border-t-2 border-relief-ink">
              <article className="grid gap-x-12 gap-y-3 py-8 md:grid-cols-[13rem_1fr] lg:py-10">
                <p className="text-[17px]"><time dateTime={item.date} className="block font-semibold">{formatDate(item.date)}</time><span className="text-relief-ink/75">{item.category}</span></p>
                <div>
                  <h3 className="max-w-[32ch] font-archivo text-2xl font-bold leading-[1.08] tracking-[-0.025em] lg:text-4xl">{item.title}</h3>
                  <p className="mt-4 max-w-[62ch] text-[17px] leading-relaxed text-relief-ink/85">{item.excerpt}</p>
                </div>
              </article>
            </li>
          ))}
          {items.length === 0 && (
            <li className="border-t-2 border-relief-ink py-14">
              <p className="text-xl font-semibold">No articles match.</p>
              <button type="button" onClick={() => { setQuery(''); setCategory('All'); }} className="mt-3 py-2 font-semibold text-relief-laterite underline underline-offset-4">Clear search and filters</button>
            </li>
          )}
        </ul>
      </section>
    </PageShell>
  );
}
