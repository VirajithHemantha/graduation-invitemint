import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { Config } from '../config';

export type MusicHandle = { start: () => void };

/** Background music. Browsers only allow sound after a tap, so start() is called by the tap that opens the invitation. */
export function Music({ m, ref }: { m: Config['music']; ref: Ref<MusicHandle> }) {
  const el = useRef<HTMLAudioElement>(null), fade = useRef(0), wanted = useRef(false);
  const [on, setOn] = useState(false), [shown, setShown] = useState(false);

  const to = useCallback((v: number, ms: number, done?: () => void) => {
    const a = el.current!, from = a.volume, t0 = performance.now();
    clearInterval(fade.current);
    fade.current = window.setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms); a.volume = from + (v - from) * k;
      if (k === 1) { clearInterval(fade.current); done?.(); }
    }, 40);
  }, []);
  const play = useCallback((ms: number) => {
    const a = el.current; if (!a) return;
    wanted.current = true; if (a.paused) a.volume = 0;
    a.play().then(() => { setOn(true); to(m.volume, ms); }).catch(() => { wanted.current = false; setOn(false); });
  }, [m.volume, to]);
  const stop = () => { wanted.current = false; setOn(false); to(0, 500, () => el.current?.pause()); };

  useImperativeHandle(ref, () => ({ start: () => { setShown(true); play(3500); } }), [play]);
  useEffect(() => {
    const f = () => { if (!wanted.current) return; if (document.hidden) { clearInterval(fade.current); el.current?.pause(); } else play(1200); };
    document.addEventListener('visibilitychange', f);
    return () => { document.removeEventListener('visibilitychange', f); clearInterval(fade.current); };
  }, [play]);

  if (!m.file) return null;
  return (
    <>
      <audio ref={el} src={m.file} loop preload="none" />
      {shown && (
        <button type="button" className={`music ${on ? 'on' : ''}`} aria-label={on ? 'Turn music off' : 'Turn music on'} onClick={() => (on ? stop() : play(900))}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5V5.5l10-2v12" /><ellipse cx="6.4" cy="17.6" rx="2.6" ry="2.1" /><ellipse cx="16.4" cy="15.6" rx="2.6" ry="2.1" />{!on && <path className="slash" d="M3 3l18 18" />}</svg>
        </button>
      )}
    </>
  );
}
