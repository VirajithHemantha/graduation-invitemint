# The Golden Journey: graduation invitation

A mobile-first animated graduation invitation (React, Vite, GSAP).

```
npm install
npm run dev      # http://localhost:3000
npm run build
npm start        # serves dist/ and stores RSVPs
```

## Make it yours

Everything personal is in **`static/invitation.json`**: names, university, logo, faculty, degree, dates, venue, map link, messages, signature and theme colours. The details in it now are **samples**, and the graduate's portrait is an AI-generated person who does not exist.

| Field | Format |
| --- | --- |
| `graduate.photo` | Put a square picture (about 800px) in `static/photos/` and write `/photos/file.jpg` |
| `university.logo` | Transparent PNG, WebP or SVG in `static/art/` |
| `music` | `file` is any MP3 in `static/music/`; `volume` 0 to 1 (iPhones ignore it and use the phone's volume). Leave `file` empty for no music |
| `event.*` | `2027-02-20`, `09:00` (24-hour); `utcOffset` `+05:30` is Asia/Colombo |
| `site.url` | Your public address, so WhatsApp previews can show the portrait |
| `fonts.rsAlecFile` | Put the licensed RS Alec web font in `static/fonts/` and write e.g. `/fonts/rs-alec.woff2`. Marcellus is used until then |

**Guest names:** send each guest their own link, e.g. `https://your-site/?to=Mr.%20%26%20Mrs.%20Silva`.

## RSVPs

- **Own server** (`npm start`) or local development: replies are saved to `data/rsvps.csv`.
- **Static hosting** (Vercel, Netlify): follow `google-apps-script/Code.gs` to save replies to a Google Sheet, then put its URL in `rsvp.endpoint`. Until then the form shows an error instead of pretending it worked.

## Music

Pachelbel's Canon in D (public domain), arranged for this site and rendered by `tools/build_music.py` from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) samples (CC0; piano recorded by Simon Dalzell, Ivy Audio). It starts when a guest taps the cap, and the round button turns it off.

## Folders

- `static/` is what gets published. `public/` holds the original art sheets and is **not** published.
- `tools/build_grad_art.py` cuts the sheets into `static/art/`; run `tools/build_grad_photos.py` after it.
