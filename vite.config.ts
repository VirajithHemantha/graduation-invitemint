import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { handleRsvp } from './server/rsvp.mjs';

// The RSVP endpoint also works in `npm run dev` and `npm run preview`.
const rsvp = (): Plugin => ({
  name: 'rsvp-endpoint',
  configureServer(s) { s.middlewares.use('/api/rsvp', handleRsvp); },
  configurePreviewServer(s) { s.middlewares.use('/api/rsvp', handleRsvp); },
});

// Link previews (WhatsApp etc.) read the raw HTML, so the names are filled in from invitation.json at build time.
const meta = (): Plugin => ({
  name: 'invitation-meta',
  transformIndexHtml(html) {
    const c = JSON.parse(readFileSync('static/invitation.json', 'utf8'));
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const url = String(c.site?.url || '').replace(/\/$/, '');
    return html.replaceAll('%NAME%', esc(c.graduate.name)).replaceAll('%TITLE%', esc(c.title))
      .replaceAll('%DESC%', esc(`${c.tagline}. Join me in celebrating my graduation from the ${c.university.name}, ${c.university.classOf}.`))
      .replace('<!--OGIMAGE-->', url ? `<meta property="og:image" content="${esc(url + c.graduate.photo)}" />` : '');
  },
});

export default defineConfig({
  plugins: [react(), rsvp(), meta()],
  // Everything the site ships lives in static/. public/ only holds the original
  // full-size art sheets (and files from earlier projects), so it is not deployed.
  publicDir: 'static',
  server: { hmr: process.env.DISABLE_HMR !== 'true' },
});
