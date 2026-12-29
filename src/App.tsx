import { useEffect, useRef, useState } from 'react';
import { Dust } from './components/Art';
import { Music, type MusicHandle } from './components/Music';
import { guestName, type Config } from './config';
import { ScrollTrigger } from './motion';
import { Footer, Gratitude, Rsvp } from './sections/Closing';
import { Hero } from './sections/Hero';
import { Invitation } from './sections/Invitation';
import { Opening } from './sections/Opening';
import { Ceremony, Countdown, Gift, Venue } from './sections/Time';

export default function App({ c }: { c: Config }) {
  const [phase, setPhase] = useState<'closed' | 'revealed' | 'open'>('closed'), guest = guestName(c), music = useRef<MusicHandle>(null);
  useEffect(() => { history.scrollRestoration = 'manual'; scrollTo(0, 0); }, []);
  useEffect(() => {
    if (phase !== 'open') return;
    document.documentElement.classList.remove('locked');
    dispatchEvent(new Event('journey-open')); ScrollTrigger.refresh();
    document.querySelector<HTMLElement>('main')!.focus({ preventScroll: true });
  }, [phase]);
  return (
    <>
      <Dust />
      <main tabIndex={-1} inert={phase === 'closed'}>
        <Hero c={c} open={phase !== 'closed'} />
        <Invitation c={c} guest={guest.name} />
        <Countdown c={c} />
        <Ceremony c={c} />
        <Venue c={c} />
        <Gratitude c={c} />
        <Rsvp c={c} guest={guest.personal ? guest.name : ''} />
        <Gift c={c} />
        <Footer c={c} />
      </main>
      <Music m={c.music} ref={music} />
      {phase !== 'open' && <Opening c={c} onTap={() => music.current?.start()} onReveal={() => setPhase('revealed')} onDone={() => setPhase('open')} />}
    </>
  );
}
