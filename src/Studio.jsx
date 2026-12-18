import React, { useState } from "react";
import { profile } from "./content";
import offers from "../offers.json";
import "./studio.css";
const env = import.meta.env;
const quotes = []; // Only add {name,quote} with publication consent.
const studies = [
  [
    "JARVIS",
    "Hands-free commands can trigger unintended actions. JARVIS separates speech recognition from execution and asks for permission before desktop actions.",
    "Choose a command",
    ["Tell me the time", "Open a file"],
    [
      "Read-only response → speak the current time",
      "Desktop action → wait for approval before opening",
    ],
  ],
  [
    "TRACEBACK",
    "Students need to find missing items without confusing similar reports. This walkthrough pairs item descriptions with campus locations for a clearer handoff.",
    "Search sample reports",
    ["Keys", "Bottle"],
    [
      "Found • Library • Blue keyring → verify ownership",
      "Lost • Canteen • Steel flask → contact reporter",
    ],
  ],
];
function Study({ data: [name, story, label, options, results] }) {
  const [i, set] = useState(0);
  return (
    <article>
      <small>INTERACTIVE WALKTHROUGH</small>
      <h3>{name}</h3>
      <p>{story}</p>
      <label>
        {label}
        <select value={i} onChange={(e) => set(+e.target.value)}>
          {options.map((x, j) => (
            <option key={x} value={j}>
              {x}
            </option>
          ))}
        </select>
      </label>
      <output>{results[i]}</output>
    </article>
  );
}
export function Lab() {
  return (
    <section className="sx container">
      <h2>Inside the builds.</h2>
      <div className="pair">
        {studies.map((x) => (
          <Study key={x[0]} data={x} />
        ))}
      </div>
    </section>
  );
}
export function Reel() {
  const [split, set] = useState(55),
    [playing, play] = useState(false);
  return (
    <div className="sx">
      {env.VITE_REEL ? (
        <video controls playsInline preload="metadata" src={env.VITE_REEL} />
      ) : (
        <>
          <div
            className={"cut " + (playing ? "running" : "")}
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget.firstChild) play(false);
            }}
          >
            <strong>SAIIIXVERSE</strong>
            <strong>CODE / MOTION</strong>
            <strong>LET’S CREATE.</strong>
          </div>
          <button onClick={() => play(!playing)}>
            {playing ? "Stop" : "▶ Play motion teaser · 9s"}
          </button>{" "}
          <a href={profile.instagram}>See edits ↗</a>
        </>
      )}
      <div className="grade">
        <img src={env.VITE_BEFORE || "/hero.png"} alt="Original" />
        <img
          style={{
            clipPath: "inset(0 0 0 " + split + "%)",
            filter: env.VITE_AFTER
              ? "none"
              : "contrast(1.32) saturate(1.65) hue-rotate(-18deg)",
          }}
          src={env.VITE_AFTER || "/hero.png"}
          alt="Edited"
        />
        <i style={{ left: split + "%" }} />
      </div>
      <label>
        Before / After ·{" "}
        {env.VITE_AFTER ? "Edit comparison" : "Live colour grade demo"}
        <input
          type="range"
          value={split}
          onChange={(e) => set(e.target.value)}
        />
      </label>
    </div>
  );
}
async function api(path, body, token) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!r.ok || !r.headers.get("content-type")?.includes("application/json"))
    throw Error("Unavailable");
  return r.json();
}
function Assistant() {
  const [answer, set] = useState(""),
    [busy, wait] = useState(false);
  async function ask(e) {
    e.preventDefault();
    const q = e.target.elements.question.value;
    wait(true);
    try {
      set((await api("ask", { q })).answer);
    } catch {
      set(
        "AI is offline. For short videos choose Cinematic reel. For a company site choose Business website. Send a brief for a tailored quote.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <form onSubmit={ask}>
      <h3>Ask the studio AI</h3>
      <label>
        Ask about services or projects. Leave out private details.
        <input
          name="question"
          required
          maxLength={300}
          placeholder="What does a portfolio cost?"
        />
      </label>
      <button disabled={busy}>{busy ? "Thinking…" : "Ask"}</button>
      <output>{answer}</output>
    </form>
  );
}
export function Desk() {
  const [service, choose] = useState(Object.keys(offers)[0]),
    [status, set] = useState(""),
    [busy, wait] = useState(false);
  async function send(e) {
    e.preventDefault();
    const form = e.target,
      data = Object.fromEntries(new FormData(form));
    const channel = e.nativeEvent.submitter?.value;
    if (channel === "whatsapp" || channel === "email") {
      const message = [
        "Hi saiiiXverse Agent!",
        "Service: " + data.service,
        "Name: " + data.name,
        "Email: " + data.email,
        "Project: " + data.brief,
        data.slot && "Preferred call (IST): " + data.slot.replace("T", " "),
      ]
        .filter(Boolean)
        .join("\n");
      const base =
        channel === "whatsapp"
          ? "https://wa.me/" + profile.whatsapp + "?text="
          : "mailto:" + profile.email + "?subject=Project%20enquiry&body=";
      set(
        "Review the draft and press Send in your app. This option does not submit the website form.",
      );
      window.location.href = base + encodeURIComponent(message);
      return;
    }
    wait(true);
    try {
      await api("brief", data);
      set("Received. Any meeting time still needs confirmation by email.");
      form.reset();
    } catch {
      set("Could not confirm delivery. Please use Email me below.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="sx container" id="brief">
      <h2>Start a project.</h2>
      <p>Starting prices in INR. Final quotes depend on scope.</p>
      <div className="pair">
        <article>
          {Object.entries(offers).map(([name, price]) => (
            <button
              key={name}
              className="offer"
              aria-pressed={service === name}
              onClick={() => choose(name)}
            >
              {name}
              <b>{price}</b>
            </button>
          ))}
          <Assistant />
        </article>
        <form onSubmit={send}>
          <small>PROJECT ENQUIRY</small>
          <h3>{service}</h3>
          <input type="hidden" name="service" value={service} />
          <label>
            Your name
            <input required name="name" maxLength={80} />
          </label>
          <label>
            Email
            <input required type="email" name="email" maxLength={160} />
          </label>
          <label>
            Brief, timeline and budget
            <textarea required name="brief" rows="4" maxLength={1600} />
          </label>
          <label>
            Preferred call time in India (optional)
            <input
              type="datetime-local"
              name="slot"
              min={new Date(Date.now() + 19800000).toISOString().slice(0, 16)}
            />
          </label>
          {env.VITE_BOOKING && <a href={env.VITE_BOOKING}>Book directly ↗</a>}
          <p>Sai will use these details to reply to your enquiry.</p>
          <button disabled={busy}>
            {busy ? "Sending…" : "Send enquiry ↗"}
          </button>
          <p>
            Or open a draft with all your form details and send it yourself.
          </p>
          <button disabled={busy} value="email">
            Open email draft ↗
          </button>{" "}
          {profile.whatsapp && (
            <button disabled={busy} value="whatsapp">
              WhatsApp · saiiiXverse Agent ↗
            </button>
          )}
          <output aria-live="polite">{status}</output>
        </form>
      </div>
      {quotes.map((x) => (
        <blockquote key={x.name}>
          {x.quote} — {x.name}
        </blockquote>
      ))}
    </section>
  );
}
export function Admin() {
  const [token, key] = useState(""),
    [data, set] = useState(null),
    [error, msg] = useState("");
  async function load(change = {}) {
    try {
      set(await api("admin", change, token));
      msg("");
    } catch {
      set(null);
      msg("Check access or database configuration.");
    }
  }
  return (
    <main className="sx container">
      <h2>Studio inbox</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <label>
          Admin token
          <input
            type="password"
            required
            value={token}
            onChange={(e) => {
              key(e.target.value);
              set(null);
            }}
          />
        </label>
        <button>Load enquiries</button> {error}
      </form>
      {data && (
        <>
          <p>{data.views} page loads · Latest 100 enquiries</p>
          {data.rows.map((x) => (
            <article key={x.id}>
              <small>{x.created} UTC</small>
              <h3>
                {x.name} · {x.service}
              </h3>
              {x.email ? (
                <a href={"mailto:" + x.email}>{x.email}</a>
              ) : (
                <small>WhatsApp enquiry</small>
              )}
              <p>{x.brief}</p>
              {x.slot && <p>Call requested {x.slot} IST</p>}
              <select
                aria-label="Stage"
                value={x.stage}
                onChange={(e) => load({ id: x.id, stage: e.target.value })}
              >
                {["New", "Contacted", "Booked", "Closed"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </article>
          ))}
        </>
      )}
    </main>
  );
}
