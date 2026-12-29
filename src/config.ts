export interface Config {
  site: { url: string };
  theme: Record<string, string>;
  fonts: { rsAlecFile: string };
  title: string; tagline: string;
  opening: { heading: string; hint: string };
  music: { file: string; volume: number };
  graduate: { name: string; firstName: string; signature: string; photo: string; photoFocus?: string };
  university: { name: string; logo: string; faculty: string; degree: string; classOf: string };
  hero: { eyebrow: string; heading: string; scroll: string };
  event: { name: string; date: string; guestArrival: string; ceremonyTime: string; utcOffset: string };
  venue: { name: string; address: string; country: string; line: string; photo: string; photoFocus?: string; mapsUrl: string };
  message: string;
  invitation: { guestFallback: string; paragraphs: string[]; closing: string };
  gratitude: { heading: string; lines: string[]; closing: string };
  rsvp: { deadline: string; endpoint: string; maxGuests: number };
  gift: { message: string[] };
  footer: { heading: string; lines: string[]; thanks: string };
}

/** Every personal detail lives in static/invitation.json. */
export async function loadConfig(): Promise<Config> {
  const res = await fetch('/invitation.json');
  if (!res.ok) throw new Error(`invitation.json: ${res.status}`);
  const c: Config = await res.json();
  for (const [k, v] of Object.entries(c.theme)) document.documentElement.style.setProperty(`--${k}`, v);
  // RS Alec is a licensed font: once its file is supplied it takes over from Marcellus everywhere.
  if (c.fonts?.rsAlecFile) new FontFace('RS Alec', `url("${c.fonts.rsAlecFile}")`, { display: 'swap' }).load().then((f) => document.fonts.add(f)).catch((e) => console.error('RS Alec could not be loaded:', e));
  document.title = `${c.graduate.name} | ${c.title}`;
  return c;
}

/** Personal links: https://your-site/?to=Mr.%20%26%20Mrs.%20Silva */
export function guestName(c: Config) {
  const p = new URLSearchParams(location.search);
  const name = (p.get('to') || p.get('guest') || '').trim().slice(0, 60);
  return { name: name || c.invitation.guestFallback, personal: !!name };
}

export const time12 = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export function dateParts(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  const f = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
  return { weekday: f({ weekday: 'long' }), day: f({ day: 'numeric' }), month: f({ month: 'long' }), long: f({ day: 'numeric', month: 'long', year: 'numeric' }) };
}

/** The exact moment the ceremony starts, wherever the guest's phone is. */
export const ceremonyAt = (c: Config) => new Date(`${c.event.date}T${c.event.ceremonyTime}:00${c.event.utcOffset}`).getTime();

/** Milliseconds to add to UTC for the event's own clock. */
export const offsetMs = (c: Config) => {
  const [, s, h, m] = /^([+-])(\d\d):(\d\d)$/.exec(c.event.utcOffset) ?? ['', '+', '0', '0'];
  return (s === '-' ? -1 : 1) * (+h * 60 + +m) * 60000;
};
