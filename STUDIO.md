# Studio launch

Run npm ci and npm run build. Use Node 24 for node --test worker.test.mjs.
Preview the full site with npx wrangler dev after configuring D1. Vite preview alone only serves the front end.

1. Create a Cloudflare D1 database with npx wrangler d1 create studio-leads. Add the resulting d1_databases array to wrangler.jsonc with binding DB and the returned database ID. Keep the AI and rate limit bindings.
2. Run npx wrangler d1 execute studio-leads --local --file=schema.sql for local testing and repeat with --remote for production.
3. Use a long random ADMIN_TOKEN in local .dev.vars and set the production secret via npx wrangler secret put ADMIN_TOKEN. Never use a VITE_ variable for secrets. Protect /admin and /api/admin with Cloudflare Access as an additional layer. Limit retention of contact details.
4. Set public build variables VITE_WHATSAPP (digits with country code), VITE_BOOKING (calendar URL), VITE_REEL (licensed MP4 URL), VITE_BEFORE and VITE_AFTER (matched stills). Add approved quotes to src/Studio.jsx. Verify starting rates in offers.json. Rebuild before deployment.
5. Deploy the Worker and assets together. Check a test submission in /admin and update its stage. Confirm calls manually unless clients use the external calendar. There are no automatic email notifications. Views count homepage GET requests, including repeat visits and bots.
6. Verify AI responses and usage limits on Cloudflare before promotion. AI questions go to Workers AI. The model never receives lead records.
