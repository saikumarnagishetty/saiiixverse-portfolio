# SAIIIVERSE

A premium, responsive creative portfolio built with React, Vite, React Three Fiber, Drei, Framer Motion and Lenis.

## Run locally

Requirements: Node.js 20.19+ or 22.12+ recommended.

```bash
npm install
npm run dev
```

Visit the local URL printed by Vite.

## Production

```bash
npm run build
npm run preview
```

Deploy to Vercel or Netlify as a Vite site: build command `npm run build`, output directory `dist`.

## Personalize before launch

Edit `src/content.js`:
- Add your verified email and WhatsApp number to enable contact buttons.
- Replace placeholder project descriptions with accurate details, screenshots and live links.
- Add editing showreel only when you have a real video to show.
- Update social links and availability.

The motion studio intentionally labels its showreel **coming soon** rather than pretending a video exists. The 3D visual is a procedural scene, not an external asset. No IRMS project is included.

## AI agent ("Talk to our agent")

Visitors talk to an AI in Telugu, Hindi or English, or type. It runs on Cloudflare, so no computer has to be on.

- `worker/clients.js`: what the agent knows (services, facts, prices, limits). One entry per business.
- `public/agent/`: the button, the voice call, and `leads.html` for the owner.
- `worker/`: gives out a temporary Gemini key for each call, answers typed messages, stores leads and transcripts.

**Secrets** (Cloudflare dashboard > Workers & Pages > saiiixverse-portfolio > Settings > Variables and Secrets, type *Secret*):

| Name | What |
|---|---|
| `GEMINI_API_KEY` | key from Google AI Studio |
| `AGENT_ADMIN_PASSWORD` | your own password for `/agent/leads.html`, 12 or more characters |

Never put a key in this repository.

**Test, then go live.** With `"AGENT_MODE": "test"` in `wrangler.jsonc` the button shows only at `/?agent=test`. Change it to `"live"` for everyone.
With a free Gemini key, Google may use the conversations to improve its products, and its terms ask not to send personal information. Names and numbers are therefore typed into a box that goes only to this site's own storage. For regular customer use, switch to a paid key and set `"GEMINI_TIER": "paid"`.

**If something fails:** voice moves to the next Gemini voice model, then to typing (two models), then to the number form.

**Limits per day** (in `clients.js`): 3 calls per visitor, 30 calls in all, 2 minutes per call. Conversations without a number are deleted after 30 days, leads after a year.

**Another website:** add a client in `worker/clients.js` with its address in `origins`, then paste
`<script type="module" src="https://THIS-SITE/agent/agent.js" data-agent="CLIENT-ID"></script>` into that site.

`npm test` checks the price rules, phone numbers and client facts.

## Accessibility & performance

- Semantic sections, keyboard-accessible links, responsive navigation and reduced-motion support.
- 3D Canvas has capped DPR; use the browser performance profiler on target devices.
- If low-end mobile performance needs improvement, conditionally hide the 3D Canvas and display a static hero gradient.

## Repository

Intended for `saikumarnagishetty/saiiixverse-portfolio`.

## New 3D home page (preview)

`/new/` is the proposed dark cinematic 3D design (`new/index.html`, `studio/`). It is hidden from search engines and nothing links to it. The live home page is still `index.html`.

## Pooja Beauty Parlour demo

`/pooja/` is a client demo: bridal photos in a gold arch with a 3D beauty kit around it that moves from section
to section as you scroll (`pooja/studio.js`), about, services, an album of their own work, the academy, Google reviews links,
pre-booking and a map. It is hidden from search engines. Files: `pooja/` (page, 3D kit, dashboard) and
`public/pooja/work/` (frames from @pooja_beauty_parlour_wgl reels and photos from the parlour's Google Maps listing, graded;
for this client only: do not reuse them in other demos). The album is a demo pick: Jalaja garu will choose the final photos.
The About portrait is cut from the parlour's own poster on Google Maps; "since 2005" is from their signboard.

- **Bookings** go to `/api/agent/booking` and are kept in the parlour's own store. The visitor can also send them on WhatsApp.
- **Dashboard** for the owner: `/pooja/dashboard/` (`#example` shows made-up data). Add the secret
  `POOJA_DASHBOARD_PASSWORD` (10 or more characters) in Cloudflare. The admin password opens it too.
- **AI button**: the `pooja` client in `worker/clients.js` is live for everyone. Until the secret `POOJA_GEMINI_API_KEY`
  (the parlour's own key) is added, it takes a name and number instead of talking.

## Aurelia demo

`/aurelia/` is a made-up bridal studio for showing new clients what we build: a different design from the Pooja page,
the same 3D beauty kit (`pooja/studio.js`, with its own places), and free Unsplash stock photos in `public/aurelia/`.
Its booking form sends nothing; the page says so.
