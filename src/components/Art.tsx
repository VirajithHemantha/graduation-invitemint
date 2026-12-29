import { useEffect, useRef, type CSSProperties } from 'react';
import sizes from '../art-sizes.json';
import { gsap, reduced, rand, glowSprite, useSeen } from '../motion';

const S = sizes as Record<string, number[]>;

export function Art({ n, className, style, eager }: { n: string; className?: string; style?: CSSProperties; eager?: boolean }) {
  const [w, h] = S[n] ?? [];
  return <img src={`/art/${n}.webp`} width={w} height={h} alt="" aria-hidden="true" draggable={false} loading={eager ? 'eager' : 'lazy'} decoding="async" className={className} style={style} />;
}

/** A cap whose tassel hangs from its cord and swings like a pendulum. */
export function Cap({ v = 'A', className = '', style, eager }: { v?: 'A' | 'B'; className?: string; style?: CSSProperties; eager?: boolean }) {
  return (
    <span className={`cap ${className}`} style={style} aria-hidden="true">
      <Art n={`cap${v}-body`} eager={eager} />
      <Art n={`cap${v}-tassel`} eager={eager} className={`tassel t${v}`} />
    </span>
  );
}

/** Slow decorative drifters. Kept beside or behind the copy; two or three per section. */
export function Drift({ n, w, d = 14, k = 'a', delay = 0, style, cap }: { n?: string; cap?: 'A' | 'B'; w: number; d?: number; k?: 'a' | 'b' | 'c'; delay?: number; style: CSSProperties }) {
  return (
    <span className={`drift d-${k}`} style={{ width: `${w}px`, animationDuration: `${d}s`, animationDelay: `${-delay}s`, ...style }} aria-hidden="true">
      {cap ? <Cap v={cap} /> : <Art n={n!} />}
    </span>
  );
}

/** Two satin ribbons that breathe along the outer edges. */
export function Ribbons({ a = 'ribbon4', b = 'ribbon1', top = '8%', bottom = '7%' }: { a?: string; b?: string; top?: string; bottom?: string }) {
  return (
    <div className="ribbons" aria-hidden="true">
      <Art n={a} className="rb rb-a" style={{ top }} /><Art n={b} className="rb rb-b" style={{ bottom }} />
    </div>
  );
}

/** White doves that cross the sky now and then, only while their section is on screen. */
export function Doves({ top = 12, count = 2, size = 74, every = 9 }: { top?: number; count?: number; size?: number; every?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced) return;
    const box = ref.current!;
    const ctx = gsap.context(() => {
      const birds = gsap.utils.toArray<HTMLElement>('.dove', box);
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: every, delay: 1.2 });
      birds.forEach((b, i) => {
        const w = box.offsetWidth, dip = 26 + i * 18;
        tl.fromTo(b, { x: -size * 2, y: 0 }, { motionPath: { path: [{ x: -size * 2, y: 0 }, { x: w * 0.28, y: -dip }, { x: w * 0.62, y: dip * 0.4 }, { x: w + size * 2, y: -dip * 2.2 }], curviness: 1.3 }, duration: 11 + i * 1.5, ease: 'none' }, i * 1.4);
      });
      const io = new IntersectionObserver(([e]) => (e.isIntersecting ? tl.play() : tl.pause()));
      io.observe(box);
      return () => io.disconnect();
    }, box);
    return () => ctx.revert();
  }, [every, size]);
  if (reduced) return null;
  return (
    <div className="doves" ref={ref} style={{ top: `${top}%` }} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="dove" style={{ width: size * (1 - i * 0.24), top: i * 46 }}><Art n={i ? 'dove0' : 'dove4'} style={{ animationDelay: `${-i * 0.4}s` }} /></span>
      ))}
    </div>
  );
}

/** Portrait artwork used as a full-bleed backdrop: sharp in the middle, softly extended on wide screens. */
export function Backdrop({ n, className = '', eager }: { n: string; className?: string; eager?: boolean }) {
  const url = `url(/art/${n}.webp)`, ref = useSeen<HTMLDivElement>(0);
  void eager;
  return (
    <div className={`bg ${className}`} ref={ref} aria-hidden="true">
      <div className="bg-soft" style={{ backgroundImage: url }} /><div className="bg-main" style={{ backgroundImage: url }} />
    </div>
  );
}

export const Paper = () => <div className="bg paper" aria-hidden="true"><i /><i /></div>;

/** Fine golden dust over the whole page. It sits above backdrops and below all copy. */
export function Dust() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (reduced) return;
    const cv = ref.current!, c = cv.getContext('2d')!, spr = glowSprite(), d = Math.min(devicePixelRatio, 1.5);
    let w = 0, h = 0, raf = 0, t0 = 0, sy = scrollY;
    const size = () => { w = innerWidth; h = innerHeight; cv.width = w * d; cv.height = h * d; };
    size(); addEventListener('resize', size);
    const ps = Array.from({ length: innerWidth < 700 ? 24 : 44 }, () => ({ x: Math.random(), y: Math.random(), s: rand(3, 13), v: rand(0.006, 0.02), a: rand(0, 6), w: rand(0.3, 1) }));
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - t0 < 30) return;
      const dt = Math.min(0.06, (t - t0) / 1000), dy = (scrollY - sy) / h; t0 = t; sy = scrollY;
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.a += dt * p.w; p.y -= p.v * dt + dy * 0.16 * p.w; p.x += Math.sin(p.a) * 0.00035;
        p.y = ((p.y % 1.1) + 1.1) % 1.1;
        c.globalAlpha = 0.28 + 0.42 * Math.abs(Math.sin(p.a * 1.3));
        c.drawImage(spr, p.x * w, p.y * h - 10, p.s, p.s);
      }
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(tick); };
    vis(); document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); };
  }, []);
  return <canvas className="dust" ref={ref} aria-hidden="true" />;
}

/** Hands for the supplied clock faces; angles are set from outside. */
export function Hands({ view, at, hour, minute, second, className = '' }: { view: [number, number]; at: [number, number]; hour: number; minute: number; second?: number; className?: string }) {
  const hand = (l: number, w: number, tail: number) => `M${-w} ${tail} L${-w * 0.7} ${-l * 0.42} Q${-w * 2.6} ${-l * 0.55} 0 ${-l * 0.68} Q${w * 2.6} ${-l * 0.55} ${w * 0.7} ${-l * 0.42} L${w} ${tail} Z M${-w * 0.45} ${-l * 0.6} L0 ${-l} L${w * 0.45} ${-l * 0.6} Z`;
  return (
    <svg className={`hands ${className}`} viewBox={`0 0 ${view[0]} ${view[1]}`} aria-hidden="true">
      <g transform={`translate(${at[0]} ${at[1]})`}>
        <g className="h-hour"><path d={hand(hour, hour * 0.055, hour * 0.16)} /></g>
        <g className="h-min"><path d={hand(minute, minute * 0.036, minute * 0.14)} /></g>
        {second && <g className="h-sec"><path d={`M-.7 ${second * 0.2} L0 ${-second} L.7 ${second * 0.2} Z`} /></g>}
        <circle r={hour * 0.13} className="h-pin" /><circle r={hour * 0.055} className="h-dot" />
      </g>
    </svg>
  );
}
