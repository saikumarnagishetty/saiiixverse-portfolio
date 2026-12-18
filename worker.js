import {whatsapp} from "./whatsapp.js";
import offers from "./offers.json" with { type: "json" };
const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url),
      path = url.pathname;
    const db = env.DB;
    if (path === "/api/whatsapp") return whatsapp(req, env);
    if (!path.startsWith("/api/")) {
      if (path === "/" && db && req.method === "GET")
        ctx.waitUntil(
          db.prepare("UPDATE traffic SET views=views+1 WHERE id=1").run(),
        );
      if (path === "/admin") url.pathname = "/";
      return env.ASSETS.fetch(new Request(url, req));
    }
    if (
      req.method !== "POST" ||
      req.headers.get("Origin") !== url.origin ||
      req.headers.get("Content-Type") !== "application/json"
    )
      return reply({}, 403);
    if (
      !env.LIMIT ||
      !(
        await env.LIMIT.limit({
          key: req.headers.get("CF-Connecting-IP") || "local",
        })
      ).success
    )
      return reply({}, 429);
    try {
      const raw = await req.text();
      if (raw.length > 5000) return reply({}, 413);
      const d = JSON.parse(raw);
      if (path === "/api/admin") {
        if (
          !env.ADMIN_TOKEN ||
          req.headers.get("Authorization") !== "Bearer " + env.ADMIN_TOKEN
        )
          return reply({}, 401);
        if (d.id && ["New", "Contacted", "Booked", "Closed"].includes(d.stage))
          await db
            .prepare("UPDATE leads SET stage=? WHERE id=?")
            .bind(d.stage, d.id)
            .run();
        return reply({
          rows: (
            await db
              .prepare("SELECT * FROM leads ORDER BY id DESC LIMIT 100")
              .all()
          ).results,
          views: (
            await db.prepare("SELECT views FROM traffic WHERE id=1").first()
          ).views,
        });
      }
      if (path === "/api/brief") {
        const { name, email, brief, service, slot } = d;
        if (
          ![name, email, brief, service, slot].every(
            (x) => typeof x === "string",
          ) ||
          !name.trim() ||
          name.length > 80 ||
          !brief.trim() ||
          brief.length > 1600 ||
          email.length > 160 ||
          !/^\S+@[^@\s]+\.\w+$/.test(email) ||
          !Object.hasOwn(offers, service) ||
          (slot &&
            (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(slot) ||
              !(Date.parse(slot + "+05:30") > Date.now())))
        )
          return reply({}, 400);
        await db
          .prepare(
            "INSERT INTO leads(name,email,brief,service,slot) VALUES(?,?,?,?,?)",
          )
          .bind(name, email, brief, service, slot)
          .run();
        return reply({ ok: true });
      }
      if (path === "/api/ask" && typeof d.q === "string" && d.q.length <= 300) {
        const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct-fast", {
          max_tokens: 160,
          messages: [
            {
              role: "system",
              content:
                "Only answer about Sai Kumar Nagishetty’s SAIIIXVERSE. Keep replies short. JARVIS is a voice assistant. TRACEBACK is campus lost and found. Never claim to book, guarantee, or invent facts. Refer unknowns to the enquiry form. Starting prices: " +
                JSON.stringify(offers),
            },
            { role: "user", content: d.q },
          ],
        });
        if (!result.response) return reply({}, 503);
        return reply({ answer: result.response });
      }
      return reply({}, 400);
    } catch {
      return reply({}, 503);
    }
  },
};
