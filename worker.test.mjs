import worker from "./worker.js";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("schema.sql", "utf8"));
const env = {
  ADMIN_TOKEN: "test",
  LIMIT: { limit: () => ({ success: true }) },
  DB: {
    prepare(query) {
      const stmt = sql.prepare(query);
      return {
        bind: (...args) => ({ run: () => stmt.run(...args) }),
        first: () => stmt.get(),
        all: () => ({ results: stmt.all() }),
      };
    },
  },
};
function post(path, data = {}, token = "") {
  return worker.fetch(
    new Request("https://example.org/api/" + path, {
      method: "POST",
      headers: {
        Origin: "https://example.org",
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(data),
    }),
    env,
  );
}
assert.equal((await post("admin")).status, 401);
assert.equal((await post("brief", {})).status, 400);
assert.equal(
  (
    await post("brief", {
      name: "Test",
      email: "a@example.org",
      service: "Cinematic reel",
      slot: "",
      brief: "test",
    })
  ).status,
  200,
);
const inbox = await (
  await post("admin", { id: 1, stage: "Contacted" }, "test")
).json();
assert.equal(inbox.rows[0].stage, "Contacted");
assert.equal(inbox.rows[0].brief, "test");
assert.equal((await post("ask", { q: "hello" })).status, 503);
assert.equal((await worker.fetch(new Request("https://example.org/api/whatsapp",{method:"POST"}),env)).status,404);
