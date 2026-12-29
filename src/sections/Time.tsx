import { flushSync } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { ceremonyAt, dateParts, offsetMs, time12, type Config } from '../config';
import { Art, Cap, Doves, Drift, Hands } from '../components/Art';
import { burstAt, gsap, reduced, useSeen } from '../motion';

const UNITS = ['Days', 'Hours', 'Minutes', 'Seconds'];

function Flip({ v }: { v: string }) {
  const [pair, setPair] = useState({ now: v, was: v });
  if (pair.now !== v) setPair({ now: v, was: pair.now });
  return (
    <span className={`flip ${v.length > 2 ? 'long' : ''}`}>
      <b className="f-ghost">{v}</b>
      <b key={`o${pair.now}`} className={`f-out ${pair.was === pair.now ? 'idle' : ''}`}>{pair.was}</b>
      <b key={`i${pair.now}`} className={`f-in ${pair.was === pair.now ? 'idle' : ''}`}>{pair.now}</b>
    </span>
  );
}

export function Countdown({ c }: { c: Config }) {
  const target = ceremonyAt(c), clock = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(Date.now());
  const ref = useSeen<HTMLDivElement>(0.2);
  useEffect(() => {
    let id = 0;
    const tick = () => { setNow(Date.now()); id = window.setTimeout(tick, 1005 - (Date.now() % 1000)); };
    tick(); return () => clearTimeout(id);
  }, []);
  // the antique clock keeps the real time at the venue
  useEffect(() => {
    const s = ((now + offsetMs(c)) / 1000) % 43200, g = clock.current!;
    const set = (k: string, a: number) => { (g.querySelector(k) as SVGGElement).style.transform = `rotate(${a}deg)`; };
    const base = Math.floor((now + offsetMs(c)) / 60000) * 360; // keeps the second hand from winding back
    set('.h-hour', (s / 43200) * 360); set('.h-min', (s / 3600) * 360); set('.h-sec', base + Math.floor(s % 60) * 6);
  }, [now, c]);
  const left = Math.max(0, Math.floor((target - now) / 1000)), two = (n: number) => String(n).padStart(2, '0');
  const vals = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].map(two);
  return (
    <section className="countdown">
      <div className="time" ref={ref}>
        <div className="time-bg" aria-hidden="true"><i /><i /><i /><span className="sunlight" /></div>
        <div className="time-clock" ref={clock}><Hands view={[1122, 600]} at={[560.7, 285]} hour={84} minute={118} second={124} /></div>
        <div className="body time-body rv">
          <h2>{left ? 'Counting Down to My Big Day' : 'The Big Day Has Arrived!'}</h2>
          {left > 0 ? (
            <div className="holders" role="timer" aria-label={`${+vals[0]} days, ${+vals[1]} hours and ${+vals[2]} minutes to go`}>
              {UNITS.map((u, i) => (
                <div className="holder" key={u} aria-hidden="true">
                  <Art n="holder" /><Cap className="h-cap" style={{ animationDelay: `${-i * 0.9}s` }} />
                  <div className="h-num"><Flip v={vals[i]} /><span>{u}</span></div>
                  <Art n="glint" className="glint g1" style={{ animationDelay: `${-i * 0.8}s` }} /><Art n="glint" className="glint g2" style={{ animationDelay: `${-1.7 - i * 0.6}s` }} />
                </div>
              ))}
            </div>
          ) : <div className="arrived"><Art n="wreath" /><Cap v="B" /></div>}
        </div>
      </div>
    </section>
  );
}

const PAGE = 'M91 113 L324 104 L354 257 L118 268 Z'; // the page of the calendar artwork

export function Ceremony({ c }: { c: Config }) {
  const d = dateParts(c.event.date), months = [2, 1].map((n) => { const x = new Date(`${c.event.date}T12:00:00Z`); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() - n); return x.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }); });
  const ref = useSeen<HTMLDivElement>(0.15, (el) => {
    if (reduced) return;
    const q = gsap.utils.selector(el);
    gsap.timeline({ defaults: { ease: 'power2.out' } })
      .fromTo(q('.branch'), { '--grow': 0 }, { '--grow': 1, duration: 3.2, stagger: 0.2, ease: 'power1.inOut' }, 0)
      .from(q('.e-cap'), { y: 70, autoAlpha: 0, duration: 1.6 }, 0)
      .from(q('.e-cal'), { autoAlpha: 0, y: 30, duration: 1 }, 0.3)
      .to(q('.leaf-page'), { scaleY: 0.02, autoAlpha: 0, duration: 0.75, stagger: 0.55, ease: 'power2.in' }, 1.1)
      .from(q('.e-date > *'), { autoAlpha: 0, y: 14, duration: 0.8, stagger: 0.15 }, 1.9);
  });
  const [h, m] = c.event.ceremonyTime.split(':').map(Number);
  const clock = useSeen<HTMLDivElement>(0.6, (el) => {
    const to = { hour: ((h % 12) + m / 60) * 30 + 360, min: m * 6 + 1080 };
    gsap.fromTo(el.querySelector('.h-hour'), { rotation: 0, svgOrigin: '0 0' }, { rotation: to.hour, svgOrigin: '0 0', duration: reduced ? 0 : 3.2, ease: 'power2.inOut' });
    gsap.fromTo(el.querySelector('.h-min'), { rotation: 0, svgOrigin: '0 0' }, { rotation: to.min, svgOrigin: '0 0', duration: reduced ? 0 : 3.2, ease: 'power2.inOut' });
    if (!reduced) gsap.from(el.querySelectorAll('.e-times > *'), { autoAlpha: 0, x: 14, duration: 0.8, stagger: 0.2, delay: 0.5 });
  });
  const pin = useSeen<HTMLDivElement>(0.6, (el) => { if (!reduced) gsap.from(el.querySelector('.pin'), { y: -120, autoAlpha: 0, duration: 1.25, ease: 'bounce.out' }); });
  return (
    <section className="ceremony">
      <div className="bg glowbg" aria-hidden="true" />
      <Drift n="ribbon1" w={150} d={18} k="b" style={{ left: '-8%', top: '3%' }} />
      <div className="body e-body" ref={ref}>
        <Art n="laurel-l" className="branch bl" /><Art n="laurel-r" className="branch br" />
        <div className="e-cap"><Cap v="B" /></div>
        <h2>{c.event.name}</h2>
        <div className="e-cal" aria-hidden="true">
          <Art n="calendar" />
          <svg viewBox="0 0 358 302">
            <g transform="matrix(1.145 -.035 .1 1.11 94 111)"><text x="110" y="36" className="cm">{d.month.toUpperCase()}</text><text x="118" y="112" className="cd">{d.day}</text></g>
            {!reduced && months.slice().reverse().map((mo, i) => <g key={i} className="leaf-page"><path d={PAGE} className="cp" /><text x="226" y="200" className="cx">{mo}</text></g>).reverse()}
          </svg>
          <Art n="cal-sprig" className="sprig" />
        </div>
        <div className="e-date"><p>{d.weekday}</p><p className="big">{d.long}</p></div>
        <div className="e-time" ref={clock}>
          <div className="e-clock"><Art n="clock-mini" /><Hands view={[337, 335]} at={[168.5, 166]} hour={36} minute={56} /></div>
          <dl className="e-times"><div><dt>Guest Arrival</dt><dd>{time12(c.event.guestArrival)}</dd></div><div><dt>Ceremony Begins</dt><dd>{time12(c.event.ceremonyTime)}</dd></div></dl>
        </div>
        <div className="e-place" ref={pin}>
          <div className="e-pin" aria-hidden="true"><Art n="pin-base" /><Art n="pin" className="pin" /></div>
          <p className="big">{c.venue.name}</p><p className="addr">{c.venue.address}</p>
        </div>
      </div>
    </section>
  );
}

export function Venue({ c }: { c: Config }) {
  const ref = useSeen<HTMLDivElement>(0.3);
  return (
    <section className="venue">
      <div className="bg champ" aria-hidden="true" />
      <div className="body v-body">
        <h2>The Venue</h2>
        <div className="v-wrap" ref={ref}>
          <Art n="ribbon4" className="rb v-rb1" /><Art n="ribbon0" className="rb v-rb2" />
          <div className="v-arch"><div className="v-photo">
            <img src={c.venue.photo} style={{ objectPosition: c.venue.photoFocus }} alt={c.venue.name} loading="lazy" />
            <span className="v-sun" /><Doves top={24} size={44} every={6} /><i className="curtain l" /><i className="curtain r" />
          </div></div>
          <Art n="laurel-bow" className="v-crest" />
        </div>
        <p className="big">{c.venue.name}</p>
        <p className="addr">{c.venue.address}, {c.venue.country}</p>
        <p className="quote">{c.venue.line}</p>
        <a className="gold-btn" href={c.venue.mapsUrl} target="_blank" rel="noopener noreferrer"><Art n="pin" />Get Directions</a>
      </div>
    </section>
  );
}

export function Gift({ c }: { c: Config }) {
  const box = useRef<HTMLButtonElement>(null), tl = useRef<gsap.core.Timeline>(null);
  const [open, setOpen] = useState(false), ref = useSeen<HTMLDivElement>(0.4);
  useEffect(() => () => { tl.current?.kill(); }, []);
  const play = () => {
    if (tl.current?.isActive()) return;
    flushSync(() => setOpen(true)); // the message must exist before it is animated
    const q = gsap.utils.selector(box);
    if (reduced) { gsap.set(q('.g-closed'), { autoAlpha: 0 }); gsap.set(q('.g-open, .g-cap'), { autoAlpha: 1 }); gsap.set(q('.g-cap'), { yPercent: -95 }); return; }
    tl.current?.revert();
    tl.current = gsap.timeline()
      .fromTo('.g-words span', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.35, ease: 'power2.out' }, 2.1)
      .to(q('.g-bl'), { keyframes: { rotation: [0, -10, -34], xPercent: [0, -4, -30], yPercent: [0, 0, 26], autoAlpha: [1, 1, 0] }, duration: 1, ease: 'power1.inOut' }, 0.1)
      .to(q('.g-br'), { keyframes: { rotation: [0, 10, 34], xPercent: [0, 4, 30], yPercent: [0, 0, 26], autoAlpha: [1, 1, 0] }, duration: 1, ease: 'power1.inOut' }, 0.16)
      .fromTo(q('.g-glow'), { autoAlpha: 0, scale: 0.5 }, { autoAlpha: 1, scale: 1, duration: 1 }, 0.9)
      .to(q('.g-lid'), { yPercent: -16, rotation: -7, duration: 0.7, ease: 'power2.out' }, 0.95)
      .to(q('.g-open'), { autoAlpha: 1, duration: 0.35 }, 1.5).to(q('.g-lid, .g-base'), { autoAlpha: 0, duration: 0.3 }, 1.55)
      .fromTo(q('.g-cap'), { autoAlpha: 0, yPercent: 40, scale: 0.55 }, { autoAlpha: 1, yPercent: -105, scale: 1, rotation: -5, duration: 1.7, ease: 'power2.out' }, 1.5)
      .call(() => burstAt(box.current!, 0.42, 45, 45, 1, 14), [], 1.7).call(() => burstAt(box.current!, 0.3, 30, 20, 1.1, 10), [], 2.4);
  };
  return (
    <section className="gift">
      <div className="bg glowbg" aria-hidden="true" />
      <div className="body rv" ref={ref}>
        <h2>A Little Celebration</h2>
        <button className={`g-box ${open ? 'open' : ''}`} ref={box} onClick={play} aria-label="Open the gift box">
          <span className="g-glow" />
          <Art n="gift-open" className="g-open" />
          <span className="g-cap"><Art n="cap-gold" /></span>
          <Art n="gift-base" className="g-base g-closed" /><Art n="gift-lid" className="g-lid g-closed" /><Art n="gift-bow-l" className="g-bl g-closed" /><Art n="gift-bow-r" className="g-br g-closed" />
        </button>
        <div className="g-msg" aria-live="polite">{open ? <p className="g-words">{c.gift.message.map((m) => <span key={m}>{m} </span>)}</p> : <p className="g-hint">Tap to reveal a surprise.</p>}</div>
      </div>
    </section>
  );
}
