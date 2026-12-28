import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import SectionLink from './SectionLink';
import { NAV, PAGES } from '../landing/content';

export default function Header() {
  const [bar, setBar] = useState<'top' | 'shown' | 'hidden'>('top');
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < window.innerHeight * 0.6) setBar('top');
      else if (Math.abs(y - last) > 6) setBar(y > last ? 'hidden' : 'shown');
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // A modal dialog keeps focus inside the menu and closes on Escape.
  useEffect(() => {
    const menu = menuRef.current;
    if (open) menu?.showModal();
    else menu?.close();
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 font-archivo transition duration-500 ease-settle focus-within:translate-y-0 motion-reduce:transition-none ${
        bar === 'hidden' ? '-translate-y-full' : ''
      } ${bar === 'top' ? '' : 'bg-relief-mist'}`}
    >
      <a href="#main" className="absolute left-4 top-3 z-10 -translate-y-24 bg-relief-ink px-4 py-3 text-white focus:translate-y-0">
        Skip to content
      </a>
      <div className="mx-auto flex h-20 max-w-[1600px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
        <SectionLink id="hero" aria-label="TerraVest home"><BrandLogo /></SectionLink>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[15px] font-medium text-relief-ink lg:flex">
          {NAV.map((item) => (
            <SectionLink key={item.id} id={item.id} className="py-3 underline decoration-transparent decoration-2 underline-offset-8 transition-colors hover:decoration-relief-laterite">
              {item.label}
            </SectionLink>
          ))}
          <Link to="/investment-criteria" className="py-3 underline decoration-transparent decoration-2 underline-offset-8 transition-colors hover:decoration-relief-laterite">
            Investment criteria
          </Link>
          <Link to="/portal/login" className="bg-relief-ink px-5 py-3 text-white transition-colors hover:bg-relief-laterite">Investor portal</Link>
        </nav>
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="h-11 bg-relief-ink px-5 text-[15px] font-medium text-white lg:hidden">
          Menu
        </button>
      </div>

      <dialog
        ref={menuRef}
        onClose={() => setOpen(false)}
        aria-label="Menu"
        data-lenis-prevent
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-relief-forest text-white open:animate-fade-up motion-reduce:animate-none"
      >
        <div className="flex min-h-full flex-col px-5 pb-8 sm:px-8">
          <div className="flex h-20 shrink-0 items-center justify-between">
            <BrandLogo tone="light" />
            <button type="button" onClick={() => setOpen(false)} className="h-11 bg-white px-5 text-[15px] font-medium text-relief-ink">Close</button>
          </div>
          <nav aria-label="Menu" className="mt-6 flex flex-1 flex-col">
            {NAV.map((item) => (
              <SectionLink key={item.id} id={item.id} onClick={() => setOpen(false)} className="border-b border-white/15 py-3 text-4xl font-bold tracking-tight [font-stretch:112%]">
                {item.label}
              </SectionLink>
            ))}
            <div className="mt-6 grid grid-cols-2 gap-x-6">
              {PAGES.map((page) => <Link key={page.to} to={page.to} className="py-2.5 text-base text-relief-pale">{page.label}</Link>)}
            </div>
            <Link to="/portal/login" className="mt-auto bg-relief-laterite px-6 py-4 text-lg font-semibold">Investor portal</Link>
          </nav>
        </div>
      </dialog>
    </header>
  );
}
