import offers from "./offers.json" with { type: "json" };
const menu = `👋 Welcome to SAIIIXVERSE! I’m saiiiXverse Agent, Sai’s automated assistant.
1 · Video editing
2 · Website development
3 · AI & automation
4 · Motion graphics
5 · Starting prices
6 · Request a reply from Sai
Reply with a number or describe the service you need. AI may classify your request. Send MENU to restart or STOP to pause. Please leave out sensitive details.`;
const groups = [
  ["Cinematic reel", "YouTube edit"],
  ["Portfolio website", "Business website"],
  ["AI chatbot", "Automation"],
  ["Motion graphics"],
  Object.keys(offers),
];
const bytes = new TextEncoder();
async function intent(text, env) {
  if (/^[1-6]$/.test(text)) return Number(text);
  if (/^(hi|hello|hey|menu|start|namaste)\b/i.test(text) && text.length < 10)
    return 0;
  if (/\b(human|talk to sai|contact sai)\b/i.test(text)) return 6;
  if (/\b(price|prices|pricing|cost|rates)\b/i.test(text)) return 5;
  if (/motion graphics/i.test(text)) return 4;
  if (/website|portfolio/i.test(text)) return 2;
  if (/video|reel|youtube/i.test(text)) return 1;
  if (/chatbot|automation|\bai\b/i.test(text)) return 3;
  try {
    const r = await env.AI.run("@cf/meta/llama-3.1-8b-instruct-fast", {
      max_tokens: 6,
      messages: [
        {
          role: "system",
          content:
            "Classify a service enquiry. Return one digit only: 1 video editing, 2 websites, 3 AI automation, 4 motion graphics, 5 pricing, 0 other or unclear.",
        },
        { role: "user", content: text.slice(0, 400) },
      ],
    });
    return /^[1-5]$/.test(r.response.trim()) ? Number(r.response) : 0;
  } catch {
    return 0;
  }
}
async function handle(m, env) {
  const db = env.DB,
    phone = m.from,
    text = m.text?.body?.trim() || "";
  const run = (q, ...args) =>
    db
      .prepare(q)
      .bind(...args)
      .run();
  const session = await db
    .prepare("SELECT service FROM wa_sessions WHERE phone=?")
    .bind(phone)
    .first();
  const save = (service) =>
    run(
      "INSERT OR REPLACE INTO wa_sessions(phone,service) VALUES(?,?)",
      phone,
      service,
    );
  if (/^stop$/i.test(text)) {
    await save("paused");
    return "Automatic replies paused. Send MENU to restart.";
  }
  if (/^(menu|start)$/i.test(text)) {
    await save("");
    return menu;
  }
  if (session?.service === "paused") return null;
  if (!text) return "Please send a text message.\n" + menu;
  const brief = text.match(/^brief[:\s]+([\s\S]+)/i)?.[1]?.trim();
  if (brief || text === "6") {
    const service = session?.service || "General enquiry";
    await run(
      "INSERT INTO leads(name,email,service,brief,slot) VALUES(?,'',?,?,'')",
      "WhatsApp +" + phone,
      service,
      brief || "Please contact me on WhatsApp.",
    );
    await save("paused");
    return "Saved in Sai’s inbox. Automatic replies are paused for human follow-up. Send MENU to restart.";
  }
  const n = await intent(text, env);
  if (!n) return menu;
  if (n === 6)
    return "Reply 6 to share your WhatsApp number with Sai for follow-up.";
  const names = groups[n - 1];
  if (n !== 5) await save(names.join(" / "));
  return (
    "👋 saiiiXverse Agent · Starting prices\n" +
    names.map((k) => k + " — " + offers[k]).join("\n") +
    "\nFinal quote depends on scope. To share your WhatsApp number and project with Sai, send BRIEF followed by your requirements, budget and deadline in one message. Or reply 6 for a callback request."
  );
}
export async function whatsapp(req, env) {
  const res = (status) => new Response(null, { status });
  if (!env.WA_VERIFY_TOKEN) return res(503);
  if (req.method === "GET") {
    const q = new URL(req.url).searchParams;
    return q.get("hub.mode") === "subscribe" &&
      q.get("hub.verify_token") === env.WA_VERIFY_TOKEN &&
      q.has("hub.challenge")
      ? new Response(q.get("hub.challenge"))
      : res(403);
  }
  if (req.method !== "POST") return res(405);
  if (
    !env.WA_APP_SECRET ||
    !env.WA_TOKEN ||
    !env.WA_PHONE_ID ||
    !/^v\d+\.\d+$/.test(env.WA_VERSION) ||
    !env.DB
  )
    return res(503);
  const sig = req.headers.get("x-hub-signature-256");
  if (!/^sha256=[a-f0-9]{64}$/.test(sig)) return res(401);
  const raw = await req.arrayBuffer();
  const key = await crypto.subtle.importKey(
    "raw",
    bytes.encode(env.WA_APP_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  if (
    !(await crypto.subtle.verify(
      "HMAC",
      key,
      Uint8Array.from(sig.slice(7).match(/../g), (s) => parseInt(s, 16)),
      raw,
    ))
  )
    return res(401);
  try {
    const body = JSON.parse(new TextDecoder().decode(raw));
    for (const entry of body.entry || [])
      for (const change of entry.changes || []) {
        const v = change.value;
        if (
          change.field !== "messages" ||
          v?.metadata?.phone_number_id !== env.WA_PHONE_ID
        )
          continue;
        for (const m of v.messages || []) {
          if (
            !m.id ||
            !/^\d{6,15}$/.test(m.from) ||
            !(Math.abs(Date.now() / 1000 - Number(m.timestamp)) < 86400) ||
            m.type === "system"
          )
            continue;
          const db = env.DB;
          const claim = await db
            .prepare("INSERT OR IGNORE INTO wa_events(id) VALUES(?)")
            .bind(m.id)
            .run();
          let answer;
          if (!claim.meta.changes) {
            const retry = await db
              .prepare(
                "UPDATE wa_events SET sent=0 WHERE id=? AND sent=-1 RETURNING answer",
              )
              .bind(m.id)
              .first();
            if (!retry) continue;
            answer = retry.answer;
          }
          try {
            answer ??= await handle(m, env);
            if (answer) {
              const response = await fetch(
                "https://graph.facebook.com/" +
                  env.WA_VERSION +
                  "/" +
                  env.WA_PHONE_ID +
                  "/messages",
                {
                  method: "POST",
                  headers: {
                    Authorization: "Bearer " + env.WA_TOKEN,
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    messaging_product: "whatsapp",
                    to: m.from,
                    type: "text",
                    text: { body: answer },
                  }),
                },
              );
              if (!response.ok) throw Error("Delivery failed");
            }
            await db
              .prepare("UPDATE wa_events SET sent=1 WHERE id=?")
              .bind(m.id)
              .run();
          } catch {
            if (answer)
              await db
                .prepare("UPDATE wa_events SET sent=-1,answer=? WHERE id=?")
                .bind(answer, m.id)
                .run();
            else
              await db
                .prepare("DELETE FROM wa_events WHERE id=? AND sent=0")
                .bind(m.id)
                .run();
            return res(503);
          }
        }
      }
    return res(200);
  } catch {
    return res(503);
  }
}
