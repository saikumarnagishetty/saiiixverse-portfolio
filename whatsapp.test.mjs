import { createHmac } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "./worker.js";
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("schema.sql", "utf8"));
const env = {
  WA_VERIFY_TOKEN: "verify",
  WA_APP_SECRET: "secret",
  WA_PHONE_ID: "123",
  WA_TOKEN: "mock",
  WA_VERSION: "v25.0",
  AI: { run: async () => ({ response: "4" }) },
  DB: {
    prepare(q) {
      const s = sql.prepare(q);
      return {
        bind: (...a) => ({
          run: () => ({ meta: s.run(...a) }),
          first: () => s.get(...a),
        }),
      };
    },
  },
};
const sent = [];
let fail = false;
globalThis.fetch = async (url, o) => {
  if (fail) return { ok: false };
  sent.push(JSON.parse(o.body).text.body);
  return { ok: true };
};
const url = "https://example.org/api/whatsapp";
assert.equal(
  await (
    await worker.fetch(
      new Request(
        url + "?hub.mode=subscribe&hub.verify_token=verify&hub.challenge=123",
      ),
      env,
    )
  ).text(),
  "123",
);
async function post(id, text, secret = "secret") {
  const body = JSON.stringify({
    entry: [
      {
        changes: [
          {
            field: "messages",
            value: {
              metadata: { phone_number_id: "123" },
              messages: [
                {
                  from: "12025550123",
                  timestamp: Math.floor(Date.now() / 1000),
                  id,
                  text: { body: text },
                },
              ],
            },
          },
        ],
      },
    ],
  });
  return (
    await worker.fetch(
      new Request(url, {
        method: "POST",
        body,
        headers: {
          "x-hub-signature-256":
            "sha256=" + createHmac("sha256", secret).update(body).digest("hex"),
        },
      }),
      env,
    )
  ).status;
}
assert.equal(await post("a", "Hi", "wrong"), 401);
assert.equal(await post("a", "Hi"), 200);
await post("a", "Hi");
assert.equal(sent.length, 1);
assert.match(sent[0], /Welcome/);
await post("b", "animation");
assert.match(sent.at(-1), /Motion graphics/);
await post("c", "2");
assert.match(sent.at(-1), /₹4,999/);
fail = true;
assert.equal(await post("d", "BRIEF client site"), 503);
fail = false;
assert.equal(await post("d", "BRIEF client site"), 200);
assert.match(sent.at(-1), /Saved/);
assert.equal(sql.prepare("SELECT count(*) n FROM leads").get().n, 1);
await post("e", "hi");
assert.equal(sent.length, 4);
await post("f", "MENU");
await post("g", "STOP");
await post("h", "5");
assert.equal(sent.length, 6);
await post("i", "START");
await post("j", "6");
assert.equal(sql.prepare("SELECT count(*) n FROM leads").get().n, 2);
