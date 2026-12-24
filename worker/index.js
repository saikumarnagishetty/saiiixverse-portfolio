import { CLIENTS, TEST_LIMITS, greeting } from './clients.js'
import { AiUnavailable, openCall, reply, summarise } from './gemini.js'
import { AgentStore, LOGIN_HOURS } from './store.js'
import { phoneNumber } from './text.js'

export { AgentStore }

const LANGS = ['te', 'hi', 'en']
/** Google allows only the paid key for visitors from these countries. */
const PAID_ONLY = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH GB'.split(' '))

class Refused extends Error {
  constructor(status, code) { super(code); this.status = status }
}
const need = (ok, status, code) => { if (!ok) throw new Refused(status, code) }
const clean = (v, most) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, most)

async function sha(text) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function cookie(request) {
  return /(?:^|;\s*)agent_login=([\w-]+)/.exec(request.headers.get('cookie') ?? '')?.[1] ?? ''
}

async function body(request) {
  need(Number(request.headers.get('content-length') ?? 0) < 100_000, 413, 'too_large')
  const text = await request.text()
  need(text.length < 100_000, 413, 'too_large')
  try {
    const value = JSON.parse(text || '{}')
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
  } catch { /* refused below */ }
  throw new Refused(400, 'bad_request')
}

async function visitorApi(request, env, ctx, route, origin) {
  const url = new URL(request.url)
  const data = request.method === 'GET' ? Object.fromEntries(url.searchParams) : await body(request)
  const client = Object.hasOwn(CLIENTS, data.client) ? CLIENTS[data.client] : null
  need(client, 404, 'unknown_client')
  need(!origin || origin === url.origin || client.origins.includes(origin), 403, 'wrong_site')
  const test = env.AGENT_MODE !== 'live'
  if (test && String(data.test) !== 'true') {
    need(route === 'config', 404, 'not_open')
    return { open: false }
  }

  const store = env.AGENT_STORE.get(env.AGENT_STORE.idFromName(data.client))
  const lang = LANGS.includes(data.lang) ? data.lang : 'te'
  const limits = test ? { ...client.limits, ...TEST_LIMITS } : client.limits
  const ai = Boolean(env.GEMINI_API_KEY) && (env.GEMINI_TIER === 'paid' || !PAID_ONLY.has(request.cf?.country))
  const visitor = (await sha(`${data.client}|${request.headers.get('cf-connecting-ip') ?? ''}|${env.GEMINI_API_KEY ?? ''}`)).slice(0, 24)
  const begin = async (kind, control) => {
    const id = crypto.randomUUID()
    await store.start({ id, kind, visitor, lang, page: clean(data.page, 200), test, control })
    return id
  }
  const mine = async () => {
    const talk = /^[\w-]{36}$/.test(data.id ?? '') ? await store.talk(data.id) : null
    need(talk && talk.visitor === visitor, 404, 'unknown_talk')
    return talk
  }
  const summary = (id) => ctx.waitUntil((async () => {
    if (!ai || !(await store.claimSummary(id))) return
    try {
      await store.saveSummary(id, await summarise(env, (await store.talk(id)).lines))
    } catch (e) {
      console.warn('No summary:', e.message) // the transcript is kept either way
      await store.releaseSummary(id)
    }
  })())

  switch (`${request.method} ${route}`) {
    case 'GET config':
      return { open: true, name: client.name, owner: client.owner, ai, test, tier: env.GEMINI_TIER === 'paid' ? 'paid' : 'free',
        missing: test && !env.GEMINI_API_KEY ? 'GEMINI_API_KEY' : undefined,
        prices: client.prices.map((p) => p.inr), greetings: Object.fromEntries(LANGS.map((l) => [l, greeting(client, l)])) }

    case 'POST call': {
      need(ai, 503, 'no_ai')
      let id = data.id
      let refused = []
      let control
      if (id) { // the browser could not connect with the first model: same call, next model
        const talk = await mine()
        need(talk.kind === 'call' && !talk.lines.length && Date.now() - talk.started < 60_000, 409, 'too_late')
        refused = (Array.isArray(data.refused) ? data.refused : []).slice(0, 5).map(String)
        control = talk.control
      } else {
        const full = await store.use([[`visitorCalls:${visitor}`, limits.callsPerVisitor], ['calls', limits.callsPerDay]])
        need(!full, 429, full)
        control = `CALL-${crypto.randomUUID().slice(0, 8)}`
        id = await begin('call', control)
      }
      return { id, control, ...await openCall(env, client, { lang, control, refused }) }
    }

    case 'POST call-saved': {
      const talk = await mine()
      const lines = (Array.isArray(data.lines) ? data.lines : []).slice(0, 120)
        .map((l) => ({ who: l?.who === 'ai' ? 'ai' : 'visitor', text: clean(l?.text, 800), ...(l?.cut && { cut: true }), ...(l?.blocked && { blocked: clean(l.blocked, 400) }) }))
        .filter((l) => l.text)
      need(await store.saveCall(talk.id, lines, Math.min(3600, Math.max(0, Math.round(Number(data.seconds)) || 0))), 409, 'too_late')
      if (data.done) summary(talk.id)
      return { ok: true }
    }

    case 'POST chat': {
      const text = clean(data.text, 500)
      need(text, 400, 'empty')
      const known = data.id ? await mine() : null
      const full = await store.use([[`visitorMessages:${visitor}`, limits.messagesPerVisitor], ['messages', limits.messagesPerDay]])
      need(!full, 429, full)
      const id = known?.id ?? await begin('chat')
      const talk = await store.addLines(id, [{ who: 'visitor', text }])
      if (!ai) return { id, text: null }
      try {
        const answer = await reply(env, client, lang, talk.lines)
        await store.addLines(id, [{ who: 'ai', text: answer.text, ...(answer.blocked && { blocked: answer.blocked }) }])
        return { id, text: answer.text }
      } catch (e) {
        if (!(e instanceof AiUnavailable)) throw e
        return { id, text: null } // the button then asks for a number instead
      }
    }

    case 'POST contact': {
      const phone = phoneNumber(data.phone)
      need(phone, 422, 'phone')
      const full = await store.use([[`visitorContacts:${visitor}`, 10], ['contacts', 300]])
      need(!full, 429, full)
      const id = data.id ? (await mine()).id : await begin('form')
      await store.saveContact(id, { name: clean(data.name, 80), phone, wants: clean(data.wants, 500) })
      summary(id)
      return { id, ok: true }
    }

    case 'POST done':
      summary((await mine()).id)
      return { ok: true }
  }
  throw new Refused(404, 'not_found')
}

async function ownerApi(request, env, route, origin) {
  const url = new URL(request.url)
  need(!origin || origin === url.origin, 403, 'wrong_site')
  const password = env.AGENT_ADMIN_PASSWORD ?? ''
  need(password.length >= 12, 503, 'no_password')
  const which = (name) => { need(Object.hasOwn(CLIENTS, name), 404, 'unknown_client'); return env.AGENT_STORE.get(env.AGENT_STORE.idFromName(name)) }
  const gate = env.AGENT_STORE.get(env.AGENT_STORE.idFromName('#owner'))
  const token = cookie(request) && await sha(cookie(request))

  if (request.method === 'POST' && route === 'owner/login') {
    const full = await gate.use([[`tries:${await sha(request.headers.get('cf-connecting-ip') ?? '')}`, 10], ['allTries', 100]])
    need(!full, 429, 'tries')
    const given = clean((await body(request)).password, 200)
    need(await sha(`login|${given}`) === await sha(`login|${password}`), 401, 'password')
    const fresh = crypto.randomUUID() + crypto.randomUUID()
    await gate.login(await sha(fresh))
    return { ok: true, cookie: `agent_login=${fresh}; Path=/api/agent; HttpOnly; Secure; SameSite=Strict; Max-Age=${LOGIN_HOURS * 3600}` }
  }
  need(token && await gate.loggedIn(token), 401, 'login')
  const name = url.searchParams.get('client') ?? Object.keys(CLIENTS)[0]
  const id = url.searchParams.get('id') ?? ''
  switch (`${request.method} ${route}`) {
    case 'POST owner/logout':
      await gate.logout(token)
      return { ok: true, cookie: 'agent_login=; Path=/api/agent; HttpOnly; Secure; SameSite=Strict; Max-Age=0' }
    case 'GET owner/talks':
      return { client: name, clients: Object.entries(CLIENTS).map(([k, c]) => [k, c.name]), mode: env.AGENT_MODE,
        limits: CLIENTS[name]?.limits, ...await which(name).list() }
    case 'POST owner/status': {
      const status = (await body(request)).status
      need(['new', 'called', 'won', 'closed'].includes(status), 422, 'status')
      await which(name).setStatus(id, status)
      return { ok: true }
    }
    case 'DELETE owner/talks':
      await which(name).remove(id)
      return { ok: true }
  }
  throw new Refused(404, 'not_found')
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/agent/')) return env.ASSETS.fetch(request)
    const route = url.pathname.slice('/api/agent/'.length)
    const origin = request.headers.get('origin')
    const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }
    const owner = route.startsWith('owner/')
    if (!owner && origin && Object.values(CLIENTS).some((c) => c.origins.includes(origin))) {
      Object.assign(headers, { 'access-control-allow-origin': origin, vary: 'Origin', 'access-control-allow-headers': 'content-type' })
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    try {
      const { cookie: login, ...out } = await (owner ? ownerApi(request, env, route, origin) : visitorApi(request, env, ctx, route, origin))
      if (login) headers['set-cookie'] = login
      return new Response(JSON.stringify(out), { headers })
    } catch (e) {
      if (e instanceof Refused) return new Response(JSON.stringify({ error: e.message }), { status: e.status, headers })
      if (e instanceof AiUnavailable) return new Response(JSON.stringify({ error: 'busy' }), { status: 503, headers })
      console.error('Agent error:', e.stack ?? e)
      return new Response(JSON.stringify({ error: 'failed' }), { status: 500, headers })
    }
  },
}
