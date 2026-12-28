import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useLocation, useNavigationType } from 'react-router-dom';
import Closing from './Closing';
import { PRINCIPLES } from './content';
import Header from '../site/Header';
import { prefersStill } from './prefersStill';
import { Approach, Headline, Hero } from './Opening';
import { Questions, Team } from './People';
import Relief from './Relief';
import type { SceneInput } from './relief/scene';
import Sectors from './Sectors';
import Statement from './Statement';
import { Governance, Portal, Presence } from './Trust';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  const { hash } = useLocation();
  const action = useNavigationType();
  const scene = useRef<SceneInput>({ climb: 0, summit: 0, visible: true });
  const headline = useRef<HTMLDivElement>(null);
  const approach = useRef<HTMLElement>(null);
  const closing = useRef<HTMLElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const input = scene.current;
    const still = prefersStill();

    let lenis: Lenis | undefined;
    const onTick = (time: number) => lenis?.raf(time * 1000);
    if (!still && window.matchMedia('(pointer: fine)').matches) {
      lenis = new Lenis({ lerp: 0.11, anchors: { duration: 1.4 } });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);
    }

    const showClosing = (shown: boolean) => page.current?.setAttribute('data-night', String(shown));
    const context = gsap.context(() => {
      gsap.to(headline.current, {
        y: () => window.innerHeight * 0.8,
        ease: 'none',
        scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom 20%', scrub: true, invalidateOnRefresh: true },
      });
      gsap.to('[data-hero-copy]', {
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: { trigger: '#hero', start: '12% top', end: '42% top', scrub: true },
      });
      ScrollTrigger.create({
        trigger: approach.current,
        start: 'top bottom',
        end: 'bottom bottom',
        onUpdate: ({ progress }) => { input.climb = progress; },
      });
      ScrollTrigger.create({
        trigger: approach.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: ({ progress }) => setStage(Math.min(PRINCIPLES.length - 1, Math.floor(progress * PRINCIPLES.length))),
      });
      // The relief is only drawn while a transparent section is on screen.
      ScrollTrigger.create({
        trigger: '#hero',
        endTrigger: approach.current,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: ({ isActive }) => {
          input.visible = isActive;
          headline.current?.classList.toggle('invisible', !isActive);
        },
      });
      ScrollTrigger.create({
        trigger: closing.current,
        start: 'top bottom',
        end: 'bottom bottom',
        onUpdate: ({ progress }) => { input.summit = Math.max(0.0011, progress); },
        onEnter: () => { input.visible = true; showClosing(true); },
        onLeaveBack: () => { input.visible = false; input.summit = 0; showClosing(false); },
      });
    });
    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 300);
    void document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      window.clearTimeout(refresh);
      context.revert();
      gsap.ticker.remove(onTick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis?.destroy();
    };
  }, []);

  // Arriving from another page at, for example, /#contact.
  useEffect(() => {
    if (!hash) {
      if (action === 'PUSH') window.scrollTo(0, 0);
      return;
    }
    const jump = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 350);
    return () => window.clearTimeout(jump);
  }, [hash, action]);

  return (
    <div ref={page} className="group/page relative isolate bg-relief-mist font-archivo text-relief-ink">
      <div aria-hidden="true" className="fixed inset-0 z-0 bg-gradient-to-b from-[#BFDCCF] via-[#D3E7DD] to-[#F1E3C8]" />
      <div aria-hidden="true" className="fixed inset-0 z-0 bg-gradient-to-b from-[#071511] via-relief-ink to-[#4A2A20] opacity-0 group-data-[night=true]/page:opacity-100" />
      <Headline innerRef={headline} />
      <Relief input={scene} />
      <Header />
      <main id="main" className="relative z-30">
        <Hero />
        <Approach active={stage} sectionRef={approach} />
        <Statement />
        <Sectors />
        <Governance />
        <Portal />
        <Presence />
        <Team />
        <Questions />
        <Closing sectionRef={closing} />
      </main>
    </div>
  );
}
