import { useEffect, useLayoutEffect, type ReactNode } from 'react';
import { useNavigationType } from 'react-router-dom';
import ContourMap, { type MapView } from './ContourMap';
import Footer from './Footer';
import Header from './Header';

type PageShellProps = {
  title: string;
  heading: string;
  lead: string;
  /** Background and text colour of the opening. Keep it light: the header above it uses dark text. */
  tone: string;
  view: MapView;
  /** Links or buttons under the introduction. */
  actions?: ReactNode;
  children: ReactNode;
};

/** The frame shared by the public pages: header, opening with its own piece of the map, and footer. */
export default function PageShell({ title, heading, lead, tone, view, actions, children }: PageShellProps) {
  const action = useNavigationType();

  useLayoutEffect(() => {
    if (action === 'PUSH') window.scrollTo(0, 0);
  }, [action]);

  useEffect(() => {
    const previous = document.title;
    document.title = `${title} | TerraVest Holdings`;
    return () => { document.title = previous; };
  }, [title]);

  return (
    <div className="bg-white font-archivo text-relief-ink">
      <Header />
      <main id="main">
        <section className={`relative overflow-hidden ${tone}`}>
          <ContourMap view={view} className="relative mt-20 block h-52 w-full sm:h-72 lg:absolute lg:right-0 lg:top-20 lg:mt-0 lg:h-[calc(100%-5rem)] lg:w-[46%]" />
          <div className="relative mx-auto flex max-w-[1600px] flex-col justify-end px-5 pb-14 pt-10 sm:px-8 lg:min-h-[min(88svh,820px)] lg:px-12 lg:pb-20 lg:pt-36">
            <div className="lg:w-[52%]">
              <h1 className="animate-fade-up text-balance font-archivo text-[3.1rem] font-extrabold leading-[0.92] tracking-[-0.045em] motion-reduce:animate-none sm:text-7xl lg:text-[6.4vw] 2xl:text-[6.6rem]">{heading}</h1>
              <p className="mt-7 max-w-[44ch] animate-fade-up text-lg font-medium leading-relaxed [animation-delay:120ms] motion-reduce:animate-none sm:text-xl">{lead}</p>
              {actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
            </div>
          </div>
        </section>
        {children}
      </main>
      <Footer />
    </div>
  );
}
