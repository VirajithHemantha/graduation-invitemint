import { useLayoutEffect, useRef } from 'react';
import type { Config } from '../config';
import { Art, Paper } from '../components/Art';
import { Cert, unroll } from '../components/Cert';
import { gsap, reduced, useSeen } from '../motion';

export function Invitation({ c, guest }: { c: Config; guest: string }) {
  const cert = useRef<HTMLDivElement>(null), played = useRef(false);
  const ref = useSeen<HTMLDivElement>(0.12, (el) => {
    if (reduced) return;
    played.current = true;
    const st = { p: 0 }, q = gsap.utils.selector(el), sign = q('.sign')[0] as HTMLElement;
    gsap.timeline()
      .from(cert.current, { autoAlpha: 0, y: -30, duration: 0.9, ease: 'power2.out' }, 0)
      .to(st, { p: 1, duration: 2.6, ease: 'power2.inOut', onUpdate: () => unroll(cert.current!, st.p) }, 0.7)
      .from(q('.cert-text > *:not(.sign)'), { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.28, ease: 'power2.out' }, 1.4)
      .fromTo(q('.pen-w'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 3.4)
      .fromTo(sign, { '--w': 0 }, { '--w': 1, duration: 2.8, ease: 'none' }, 3.7)
      .to(q('.pen-w img'), { keyframes: { y: [0, -7, 3, -9, 2, -6, 0] }, duration: 0.7, repeat: 3, ease: 'sine.inOut' }, 3.7)
      .to(q('.pen-w'), { x: 16, y: 10, rotation: 4, duration: 0.9, ease: 'power2.out' }, 6.6);
  });
  useLayoutEffect(() => {
    if (reduced) return;
    const f = () => { if (!played.current) unroll(cert.current!, 0); };
    f(); document.fonts?.ready.then(f); addEventListener('resize', f);
    return () => removeEventListener('resize', f);
  }, []);
  return (
    <section className="invite">
      <Paper />
      <p className="body lead">{c.message}</p>
      <div className="body" ref={ref}>
        <Cert ref={cert} className="cert-invite">
          <h2>Dear {guest},</h2>
          {c.invitation.paragraphs.map((p) => <p key={p}>{p}</p>)}
          <p className="closing">{c.invitation.closing}</p>
          <div className="sign"><span className="script">{c.graduate.signature}</span><span className="pen-w"><Art n="pen" /></span></div>
        </Cert>
      </div>
    </section>
  );
}
