import type { ReactNode, Ref } from 'react';
import { Art } from './Art';

/** The supplied certificate in three slices, so it can be any length, plus its bottom roller. */
export function Cert({ children, className = '', ref }: { children: ReactNode; className?: string; ref?: Ref<HTMLDivElement> }) {
  return (
    <div className={`cert ${className}`} ref={ref}>
      <div className="cert-in">
        <div className="cert-sheet">
          <i className="cs-top" /><i className="cs-mid" /><i className="cs-bot" />
          <div className="cert-text">{children}</div>
        </div>
        <Art n="cert-roll" eager className="cert-roll" />
        <Art n="cert-roller" eager className="cert-roller" />
      </div>
    </div>
  );
}

/** 0 = rolled up, 1 = fully open. */
export function unroll(cert: HTMLElement, p: number) {
  const sheet = cert.querySelector<HTMLElement>('.cert-sheet')!, roller = cert.querySelector<HTMLElement>('.cert-roller')!;
  if (p >= 1) { sheet.style.clipPath = ''; roller.style.transform = ''; return; }
  const W = sheet.offsetWidth, travel = sheet.offsetHeight - W * 0.136 - W * 0.112, d = (1 - p) * travel;
  sheet.style.clipPath = `inset(0 0 ${d + W * 0.07}px 0)`;
  roller.style.transform = `translate3d(0,${-d}px,0)`;
}
