import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef } from 'react';

gsap.registerPlugin(MotionPathPlugin, ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
export { gsap, ScrollTrigger };

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const rand = gsap.utils.random as (a: number, b: number) => number;

/** Adds .in the first time an element is seen (and calls onSeen), and .off while it is off screen (pauses CSS loops). */
export function useSeen<T extends HTMLElement>(threshold = 0.2, onSeen?: (el: T) => void) {
  const ref = useRef<T>(null), cb = useRef(onSeen);
  cb.current = onSeen;
  useEffect(() => {
    const el = ref.current!;
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || document.documentElement.classList.contains('locked')) return;
      el.classList.add('in'); seen.disconnect(); cb.current?.(el);
    }, { threshold });
    const vis = new IntersectionObserver(([e]) => el.classList.toggle('off', !e.isIntersecting), { rootMargin: '80px' });
    vis.observe(el);
    // sections only start once the opening scene has cleared
    const start = () => seen.observe(el);
    if (document.documentElement.classList.contains('locked')) addEventListener('journey-open', start, { once: true }); else start();
    return () => { removeEventListener('journey-open', start); seen.disconnect(); vis.disconnect(); };
  }, [threshold]);
  return ref;
}

/* One-shot golden bursts on a single overlay canvas; idle (no rAF) when nothing is flying. */
type P = { x: number; y: number; vx: number; vy: number; g: number; s: number; life: number; age: number; kind: number; r: number; vr: number; c: string };
const PAPER = ['#C9A45C', '#EBD29A', '#A97B2F', '#FAF4E8', '#E0B95F'];
let cv: HTMLCanvasElement | null = null, parts: P[] = [], raf = 0, last = 0, glow: HTMLCanvasElement;

export function glowSprite() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fffaf0'); r.addColorStop(0.16, '#ffe7ad'); r.addColorStop(0.42, 'rgba(222,176,88,.42)'); r.addColorStop(1, 'rgba(201,164,92,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return c;
}

/** kind 0 = glowing dust, 1 = confetti paper, 2 = star */
export function burst(x: number, y: number, dust = 40, paper = 30, power = 1, stars = 0) {
  if (reduced) return;
  if (!cv) { cv = document.createElement('canvas'); cv.className = 'fx'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); glow = glowSprite(); }
  const d = Math.min(devicePixelRatio, 2);
  cv.width = innerWidth * d; cv.height = innerHeight * d;
  for (let i = 0; i < dust + paper + stars; i++) {
    const kind = i < dust ? 0 : i < dust + paper ? 1 : 2, a = -Math.PI / 2 + rand(-1.1, 1.1), v = rand(90, kind ? 520 : 420) * power;
    parts.push({ x: x + rand(-20, 20), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: kind === 1 ? 210 : kind ? 60 : 40, s: kind === 1 ? rand(5, 10) : kind ? rand(6, 12) : rand(5, 22), life: rand(1.8, kind ? 4.2 : 3), age: 0, kind, r: rand(0, 6), vr: rand(-4, 4), c: PAPER[Math.floor(rand(0, 4.99))] });
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}

function tick(now: number) {
  const dt = Math.min(0.04, (now - last) / 1000); last = now;
  const c = cv!.getContext('2d')!, d = Math.min(devicePixelRatio, 2);
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => (p.age += dt) < p.life);
  for (const p of parts) {
    p.vy += p.g * dt; p.vx *= 0.975; p.vy *= 0.97; p.r += p.vr * dt;
    p.x += p.vx * dt + (p.kind === 1 ? Math.sin(p.r) * 0.6 : 0); p.y += p.vy * dt;
    c.globalAlpha = Math.min(1, (1 - p.age / p.life) * 2.2);
    if (!p.kind) { c.drawImage(glow, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); continue; }
    c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c;
    if (p.kind === 1) { c.scale(1, Math.cos(p.r * 1.7)); c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
    else { c.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? p.s * 0.42 : p.s, t = (k * Math.PI) / 5; c.lineTo(Math.sin(t) * q, -Math.cos(t) * q); } c.fill(); }
    c.restore();
  }
  if (parts.length) raf = requestAnimationFrame(tick);
  else { raf = 0; c.clearRect(0, 0, innerWidth, innerHeight); }
}

export function burstAt(el: Element, fy = 0.5, dust = 40, paper = 30, power = 1, stars = 0) {
  const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * fy, dust, paper, power, stars);
}
