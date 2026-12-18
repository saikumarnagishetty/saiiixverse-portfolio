# Studio launch

Run npm ci and npm run build. Use Node 24 for node --test worker.test.mjs.
Preview the full site with npx wrangler dev after configuring D1. Vite preview alone only serves the front end.

1. Create a Cloudflare D1 database with npx wrangler d1 create studio-leads. Add the resulting d1_databases array to wrangler.jsonc with binding DB and the returned database ID. Keep the AI and rate limit bindings.
2. Run npx wrangler d1 execute studio-leads --local --file=schema.sql for local testing and repeat with --remote for production.
3. Use a long random ADMIN_TOKEN in local .dev.vars and set the production secret via npx wrangler secret put ADMIN_TOKEN. Never use a VITE_ variable for secrets. Protect /admin and /api/admin with Cloudflare Access as an additional layer. Limit retention of contact details.
4. Set public build variables VITE_WHATSAPP (digits with country code), VITE_BOOKING (calendar URL), VITE_REEL (licensed MP4 URL), VITE_BEFORE and VITE_AFTER (matched stills). Add approved quotes to src/Studio.jsx. Verify starting rates in offers.json. Rebuild before deployment.
5. Deploy the Worker and assets together. Check a test submission in /admin and update its stage. Confirm calls manually unless clients use the external calendar. There are no automatic email notifications. Views count homepage GET requests, including repeat visits and bots.
6. Verify AI responses and usage limits on Cloudflare before promotion. AI questions go to Workers AI. The model never receives lead records.

## Inbound WhatsApp assistant

The portfolio link alone does not activate replies. Use a dedicated business number registered with WhatsApp Cloud API. All incoming chats for that phone ID are eligible, including chats outside the portfolio. Do not migrate a personal account automatically.

- Apply schema.sql again for wa_events and wa_sessions. Set up D1, Workers AI and the admin secret as above.
- Set WA_PHONE_ID to Meta's phone number ID and WA_VERSION to the supported Graph API version shown in your app (including the v prefix). Set WA_APP_SECRET, WA_VERIFY_TOKEN (a random challenge secret you generate) and WA_TOKEN (access token with WhatsApp messaging permission) using wrangler secret put. Keep them out of Git and Vite.
- Deploy and configure the Meta callback at https://YOUR-WORKER/api/whatsapp with the same verify token. Subscribe the app to the WhatsApp Business Account and the messages field.
- Test using a test number before production. Try Hi, 2, BRIEF website for a cafe under INR 20000 by May, MENU, 6. Verify each handoff appears at /admin. Staff should monitor the inbox manually. No private phone notifications are sent.
- AI classifies unrecognized text into service categories only. Prices come from offers.json. Only BRIEF and 6 create leads. STOP pauses replies until START or MENU. No outbound marketing or scheduled messages.
- Review data handling before launch. Remove expired wa_events after the retry period, delete old leads and clear inactive sessions under your retention policy. Preserve paused sessions to honor STOP. Monitor failed sends and stale in-progress records. Test with node --test *.test.mjs using Node 24.
