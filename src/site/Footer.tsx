import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import { NAV, PAGES } from '../landing/content';
import SectionLink from './SectionLink';

export default function Footer({ className = '' }: { className?: string }) {
  return (
    <footer className={`bg-relief-ink text-white ${className}`}>
      <div className="mx-auto grid max-w-[1600px] gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.6fr_1fr_1fr] lg:px-12 lg:py-20">
        <div>
          <BrandLogo tone="light" />
          <p className="mt-6 max-w-[40ch] text-lg leading-relaxed text-white/80">Structured capital. Disciplined growth. Enduring value.</p>
          <p className="mt-3 text-white/70">Headquartered in Cameroon</p>
        </div>
        <nav aria-label="Sections" className="flex flex-col items-start">
          {NAV.map((item) => <SectionLink key={item.id} id={item.id} className="py-2 text-white/85 underline-offset-4 hover:underline">{item.label}</SectionLink>)}
        </nav>
        <nav aria-label="Pages" className="flex flex-col items-start">
          {PAGES.map((page) => <Link key={page.to} to={page.to} className="py-2 text-white/85 underline-offset-4 hover:underline">{page.label}</Link>)}
          <Link to="/portal/login" className="py-2 text-white/85 underline-offset-4 hover:underline">Investor portal</Link>
        </nav>
      </div>
      <div className="mx-auto max-w-[1600px] border-t border-white/20 px-5 py-7 text-[15px] leading-relaxed text-white/65 sm:px-8 lg:px-12">
        <p>© {new Date().getFullYear()} TerraVest Holdings. Investing puts capital at risk. Nothing on this page is an offer or investment advice. The mountain is an illustration, not survey data.</p>
      </div>
    </footer>
  );
}
