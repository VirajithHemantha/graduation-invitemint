import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Config } from '../config';
import { Art, Cap } from '../components/Art';
import { Cert, unroll } from '../components/Cert';
import { burstAt, gsap, reduced } from '../motion';

export function Opening({ c, onTap, onReveal, onDone }: { c: Config; onTap: () => void; onReveal: () => void; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null), cert = useRef<HTMLDivElement>(null);
  const [tapped, setTapped] = useState(false), tl = useRef<gsap.core.Timeline>(null);
  useLayoutEffect(() => { unroll(cert.current!, 0); const f = () => { if (!tl.current) unroll(cert.current!, 0); }; addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  useEffect(() => () => { tl.current?.kill(); }, []);

  const open = () => {
    if (tapped) return;
    setTapped(true); onTap();
    const q = gsap.utils.selector(root);
    if (reduced) { onReveal(); gsap.to(root.current, { opacity: 0, duration: 0.6, onComplete: onDone }); return; }
    const el = cert.current!, st = { p: 0 }, vh = innerHeight;
    const r = el.getBoundingClientRect(), full = r.width * 0.98; // height once unrolled
    const lift = Math.min(0, vh * 0.5 - full * 0.5 - r.top);
    tl.current = gsap.timeline({ onComplete: onDone })
      .to(q('.o-hint'), { autoAlpha: 0, duration: 0.3 }, 0)
      // the cap rises and turns a little
      .to(q('.o-cap'), { y: -vh * 0.13, rotation: -9, duration: 1.7, ease: 'power2.inOut' }, 0)
      .to(q('.o-cap .tassel'), { keyframes: { rotation: [0, 13, -9, 6, 0] }, duration: 2.2, ease: 'sine.inOut' }, 0.1)
      // the ribbon unties
      .to(q('.o-bow-l'), { keyframes: { rotation: [0, -14, -38], xPercent: [0, -4, -26], yPercent: [0, 3, 34], autoAlpha: [1, 1, 0] }, duration: 1.05, ease: 'power1.inOut' }, 0.5)
      .to(q('.o-bow-r'), { keyframes: { rotation: [0, 14, 38], xPercent: [0, 4, 26], yPercent: [0, 3, 34], autoAlpha: [1, 1, 0] }, duration: 1.05, ease: 'power1.inOut' }, 0.58)
      // the certificate unrolls
      .to(q('.o-copy'), { autoAlpha: 0, duration: 0.8, ease: 'power1.inOut' }, 0.15).to(q('.o-books'), { autoAlpha: 0, duration: 0.9, ease: 'power1.inOut' }, 1.1)
      .to(el, { y: lift, duration: 1.7, ease: 'power2.inOut' }, 1.15)
      .to(st, { p: 1, duration: 1.7, ease: 'power2.inOut', onUpdate: () => unroll(el, st.p) }, 1.15)
      .fromTo(q('.o-cert .cert-text > *'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.18, ease: 'power2.out' }, 1.8)
      .to(q('.o-cap'), { autoAlpha: 0, y: -vh * 0.3, duration: 1.1, ease: 'power1.in' }, 1.9)
      .call(() => burstAt(el, 0.4, 70, 0, 0.9), [], 2.1).call(() => burstAt(el, 0.4, 50, 0, 1.1), [], 2.7)
      // soft light carries us into the hall
      .to(q('.o-light'), { autoAlpha: 1, scale: 1, duration: 1.5, ease: 'power1.inOut' }, 3)
      .call(onReveal, [], 4.3)
      .to(root.current, { autoAlpha: 0, duration: 1.1, ease: 'power1.inOut' }, 4.4);
  };

  return (
    <div className="opening" ref={root}>
      <div className="o-bg" /><div className="o-rays" aria-hidden="true"><i /><i /><i /></div>
      <Art n="ribbon5" eager className="o-ribbon a" /><Art n="ribbon0" eager className="o-ribbon b" />
      <div className="o-copy">
        <span className="medal"><img src={c.university.logo} alt={`${c.university.name} logo`} /></span>
        <p className="o-title">{c.opening.heading}</p>
        <h1 className="o-name">{c.graduate.name}</h1>
      </div>
      <div className="o-stage">
        <div className="o-books"><Art n="desk-base" eager /><Art n="desk-page" eager /></div>
        <button className="o-cap" onClick={open} disabled={tapped} aria-label={`${c.opening.hint}: open the invitation`}>
          <span className="o-halo" /><Cap eager />
        </button>
        <div className="o-cert">
          <Cert ref={cert}><p className="oc-title">{c.title}</p><p className="oc-tag">{c.tagline}</p></Cert>
          <div className="o-bow" aria-hidden="true"><Art n="gift-bow-l" eager className="o-bow-l" /><Art n="gift-bow-r" eager className="o-bow-r" /></div>
        </div>
      </div>
      <p className="o-hint">{c.opening.hint}</p>
      <div className="o-light" />
    </div>
  );
}
