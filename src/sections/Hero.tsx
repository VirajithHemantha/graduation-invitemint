import { useEffect, useRef } from 'react';
import { dateParts, type Config } from '../config';
import { Art, Backdrop, Doves, Drift } from '../components/Art';
import { gsap, reduced } from '../motion';

export function Hero({ c, open }: { c: Config; open: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open || reduced) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power2.out' } })
        .from('.h-logo', { scale: 0.7, autoAlpha: 0, duration: 1.4 }, 0.3)
        .from('.h-eyebrow', { autoAlpha: 0, duration: 1 }, 0.7)
        .from('.h-did', { autoAlpha: 0, y: 24, duration: 1.2 }, 0.8)
        .from('.h-photo', { autoAlpha: 0, scale: 0.92, duration: 1.4 }, 1)
        .fromTo('.h-ring', { '--sweep': '0deg' }, { '--sweep': '182deg', duration: 2.4, ease: 'power1.inOut' }, 1.2)
        .from('.h-text > *', { autoAlpha: 0, y: 18, duration: 0.9, stagger: 0.14 }, 1.8)
        .from('.h-scroll', { autoAlpha: 0, duration: 1 }, 2.9);
      gsap.to('.bg-main, .bg-soft', { yPercent: 9, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } });
    }, ref);
    return () => ctx.revert();
  }, [open]);
  return (
    <section className={`hero ${open ? 'in' : ''}`} ref={ref}>
      <Backdrop n="hero" eager /><div className="sunlight" />
      <Doves top={6} size={60} count={1} />
      <Drift cap="B" w={62} d={13} style={{ left: '3%', top: '30%' }} /><Drift n="cap6" w={54} d={17} k="b" delay={5} style={{ right: '2%', top: '46%' }} />
      <Art n="ribbon3" className="rb rb-b hero-rb" />
      <div className="body h-body">
        <span className="h-logo medal"><img src={c.university.logo} alt={`${c.university.name} logo`} /></span>
        <p className="h-eyebrow">{c.hero.eyebrow}</p>
        <p className="h-did script">{c.hero.heading}</p>
        <div className="h-frame">
          <img className="h-photo" src={c.graduate.photo} style={{ objectPosition: c.graduate.photoFocus }} alt={c.graduate.name} />
          <Art n="ring" eager className="h-ring" />
        </div>
        <div className="h-text">
          <h1 className="h-name">{c.graduate.name}</h1>
          <p className="h-uni">{c.university.name}</p>
          <p>{c.university.degree}</p>
          <p>{c.university.faculty}</p>
          <p className="h-class">{c.university.classOf}</p>
          <p className="h-date">{dateParts(c.event.date).long}</p>
        </div>
        <button type="button" className="h-scroll" onClick={() => ref.current?.nextElementSibling?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })}>
          {c.hero.scroll}
          <svg viewBox="0 0 28 58" aria-hidden="true"><rect x="3" y="2" width="22" height="36" rx="11" /><path className="hs-dot" d="M14 10v6" /><path className="hs-arrow" d="M7 45l7 7 7-7" /></svg>
        </button>
      </div>
    </section>
  );
}
