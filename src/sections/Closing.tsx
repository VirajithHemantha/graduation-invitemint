import { useEffect, useRef, useState, type FormEvent } from 'react';
import { dateParts, type Config } from '../config';
import { Art, Cap, Doves, Paper } from '../components/Art';
import { burstAt, gsap, rand, reduced, useSeen } from '../motion';

export function Gratitude({ c }: { c: Config }) {
  const g = c.gratitude, ref = useSeen<HTMLDivElement>(0.2);
  return (
    <section className="thanks">
      <Paper />
      <div className="body rv slow" ref={ref}>
        <h2>{g.heading}</h2>
        {g.lines.map((l) => <p key={l}>{l}</p>)}
        <p className="closing">{g.closing}</p><p className="script t-sign">{c.graduate.firstName}</p>
        <div className="t-book" aria-hidden="true"><span className="t-glow" /><span className="bk l"><Art n="book" /></span><span className="bk r"><Art n="book" /></span></div>
      </div>
    </section>
  );
}

const SEAL = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2, r = 92 + 5 * Math.sin(i * 1.9) + 3.5 * Math.sin(i * 0.7 + 1); return `${i ? 'L' : 'M'}${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`; }).join('') + 'Z';
const Seal = () => (
  <svg viewBox="0 0 200 200" className="seal-art" aria-hidden="true">
    <defs><radialGradient id="wax" cx=".36" cy=".28" r=".85"><stop offset="0" stopColor="#f6dfa6" /><stop offset=".38" stopColor="#d2a550" /><stop offset=".8" stopColor="#a5762a" /><stop offset="1" stopColor="#83591a" /></radialGradient>
      <linearGradient id="dish" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a97c30" /><stop offset=".5" stopColor="#d9b061" /><stop offset="1" stopColor="#f0d494" /></linearGradient></defs>
    <path d={SEAL} fill="url(#wax)" strokeLinejoin="round" stroke="#8d6120" /><circle cx="100" cy="100" r="75" fill="url(#dish)" /><circle cx="100" cy="100" r="75" fill="none" stroke="#7d5518" strokeOpacity=".55" strokeWidth="2" /><circle cx="100" cy="100" r="69" fill="none" stroke="#fbeabd" strokeOpacity=".7" />
  </svg>
);

export function Rsvp({ c, guest }: { c: Config; guest: string }) {
  const [name, setName] = useState(guest), [going, setGoing] = useState<'yes' | 'no' | ''>(''), [guests, setGuests] = useState(1), [wish, setWish] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle'), [error, setError] = useState('');
  const done = useRef<HTMLDivElement>(null), max = c.rsvp.maxGuests || 10, ref = useSeen<HTMLDivElement>(0.12);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === 'sending') return;
    if (!name.trim()) return setError('Please add your name.');
    if (!going) return setError('Please choose whether you can attend.');
    setError(''); setState('sending');
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      // text/plain keeps this a simple request, which Google Apps Script needs. The reply is always checked.
      const res = await fetch(c.rsvp.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ name: name.trim(), attending: going, guests: going === 'yes' ? guests : 0, wish: wish.trim() }), signal: stop.signal });
      const out = await res.json();
      if (!res.ok || !out.ok) throw new Error(out.error || `HTTP ${res.status}`);
      setState('done');
    } catch (err) {
      console.error('RSVP failed:', err);
      setState('idle'); setError('Your reply was not saved. Please check your connection and try again.');
    } finally { clearTimeout(timer); }
  };

  useEffect(() => {
    if (state !== 'done') return;
    const el = done.current!;
    el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    if (reduced) return;
    const ctx = gsap.context(() => {
      gsap.timeline()
        .from('.d-seal', { scale: 2.1, autoAlpha: 0, rotation: -24, duration: 0.7, ease: 'power3.in' }, 0.5)
        .to('.d-seal', { keyframes: { scale: [1, 0.95, 1] }, duration: 0.4 }, 1.2)
        .from('.d-text > *', { autoAlpha: 0, y: 14, duration: 0.8, stagger: 0.18 }, 1.2)
        .fromTo('.d-sign', { '--w': 0 }, { '--w': 1, duration: 1.8, ease: 'none' }, 1.9);
    }, el);
    const t = setTimeout(() => burstAt(el, 0.35, 40, 60, 0.9, 6), 1200);
    return () => { ctx.revert(); clearTimeout(t); };
  }, [state]);

  return (
    <section className="rsvp">
      <div className="bg champ" aria-hidden="true" />
      <div className="body gb-wrap" ref={ref}>
        <div className="gb">
          <div className="gb-bg" aria-hidden="true"><i /><i /><i /></div>
          <div className="gb-half l" aria-hidden="true"><Art n="book" /></div><div className="gb-half r" aria-hidden="true"><Art n="book" /></div>
          {state === 'done' ? (
            <div className="done" ref={done} tabIndex={-1} role="status">
              <div className="d-seal"><Seal /><Art n="capB-body" /></div>
              <div className="d-text"><h2>Thank You!</h2><p>Your response has been received. Thank you for being part of my special journey.</p></div>
              <p className="d-sign sign"><span className="script">{c.graduate.firstName}</span></p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <div className="leaf">
                <h2>Will You Celebrate With Me?</h2>
                <p>Kindly confirm your attendance before {dateParts(c.rsvp.deadline).long}.</p>
                <label className="field"><span>Guest name</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" required aria-invalid={!!error && !name.trim()} /></label>
                <fieldset><legend>Attendance</legend>
                  {([['yes', 'Joyfully Accept'], ['no', 'Regretfully Decline']] as const).map(([v, t]) => (
                    <label key={v} className={`pick ${going === v ? 'on' : ''}`}><input type="radio" name="attending" value={v} checked={going === v} onChange={() => { setGoing(v); setError(''); }} /><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M7 12.5l3.4 3.4L17.4 8.6" /></svg>{t}</label>
                  ))}
                </fieldset>
              </div>
              <div className="leaf">
                {going !== 'no' && (
                  <div className="field count"><span id="gl">Number of guests</span>
                    <div role="group" aria-labelledby="gl"><button type="button" onClick={() => setGuests(guests - 1)} disabled={guests <= 1} aria-label="Fewer guests">−</button><output aria-live="polite">{guests}</output><button type="button" onClick={() => setGuests(guests + 1)} disabled={guests >= max} aria-label="More guests">+</button></div>
                  </div>
                )}
                <label className="field"><span>Congratulation message <small>(optional)</small></span><textarea rows={3} value={wish} onChange={(e) => setWish(e.target.value)} maxLength={500} /></label>
                {error && <p className="err" role="alert">{error}</p>}
                <button className="seal" disabled={state === 'sending'}><Seal /><b>{state === 'sending' ? 'Signing…' : 'Sign the Guestbook'}</b></button>
              </div>
            </form>
          )}
          {state !== 'done' && <Art n="pen" className="gb-pen" />}
        </div>
      </div>
    </section>
  );
}

const TOSS = [['cap1', 1, 74, 0.85], ['cap3', 17, 80, 0.3], ['cap6', 80, 70, 0.9], ['cap2', 66, 84, 0.32]] as const;

export function Footer({ c }: { c: Config }) {
  const root = useRef<HTMLElement>(null), text = useSeen<HTMLDivElement>(0.3), orn = useSeen<HTMLDivElement>(0.6);
  useEffect(() => {
    if (reduced) return;
    const el = root.current!;
    const ctx = gsap.context(() => {
      const caps = gsap.utils.toArray<HTMLElement>('.toss', el), tls = caps.map((k, i) => {
        const H = () => el.offsetHeight, dx = rand(-14, 14);
        return gsap.timeline({ repeat: -1, delay: i * 1.5, paused: true, repeatDelay: rand(0.6, 2) })
          .fromTo(k, { y: 0, x: 0, rotation: rand(-20, 20), autoAlpha: 0 }, { y: () => -H() * TOSS[i][3], x: dx, rotation: `+=${rand(-70, 70)}`, duration: 5.4, ease: 'power2.out' }, 0)
          .to(k, { autoAlpha: 1, duration: 0.7 }, 0.2)
          .to(k, { y: () => `+=${H() * 0.2}`, x: `+=${dx * 0.5}`, rotation: `+=${rand(-40, 40)}`, duration: 3.6, ease: 'power1.in' }, 5.4)
          .to(k, { autoAlpha: 0, duration: 1.2, ease: 'none' }, 7.7);
      });
      let id = 0;
      const io = new IntersectionObserver(([e]) => {
        clearInterval(id);
        tls.forEach((t) => (e.isIntersecting ? t.play() : t.pause()));
        if (e.isIntersecting) id = window.setInterval(() => { if (!document.hidden) burstAt(el, 0.75, 10, 14, 1.2, 2); }, 5200);
      }, { threshold: 0.25 });
      io.observe(el);
      return () => { io.disconnect(); clearInterval(id); };
    }, el);
    return () => ctx.revert();
  }, []);
  const f = c.footer;
  return (
    <footer className="foot" ref={root}>
      <div className="foot-bg" aria-hidden="true" /><div className="foot-sun" aria-hidden="true" />
      <svg className="foot-edge" viewBox="0 0 1000 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H1000V34C760 104 520 78 330 44S90 26 0 66Z" className="fe-fill" /><path d="M0 66C90 26 140 10 330 44S760 104 1000 34" className="fe-line" /></svg>
      <Doves top={64} count={2} size={58} every={5} />
      <div className="tosses" aria-hidden="true">{TOSS.map(([n, x, w]) => <span className="toss" key={n} style={{ left: `${x}%`, width: w }}><Art n={n} /></span>)}</div>
      <div className="body f-body rv" ref={text}>
        <h2>{f.heading}</h2>
        {f.lines.map((l) => <p key={l} className="f-line">{l}</p>)}
        <p className="f-name">{c.graduate.name}</p><p>{c.university.name}</p><p>{c.university.classOf}</p>
        <p className="f-thanks">{f.thanks}</p>
      </div>
      <div className="body f-orn" ref={orn}><Art n="laurel-l" className="fl" /><Cap v="B" /><Art n="laurel-r" className="fr" /></div>
    </footer>
  );
}
