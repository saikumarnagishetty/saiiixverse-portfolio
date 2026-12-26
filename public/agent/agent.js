/**
 * "Talk to our agent" button.
 *
 *   <script type="module" src="/agent/agent.js" data-agent="saiiixverse" data-name="saiiiXverse" data-owner="Sai Kumar"
 *     data-api="https://saiiixverse-ai-sales-agent.vercel.app/api/website/"></script>
 *
 * A small button that opens a small chat box: visitors talk, type, or leave their number. If voice is not
 * available it falls back to typing, and if the AI is not available it still takes the number.
 * Everything goes to the saiiiXverse AI dashboard (Conversations, Leads, Follow-ups), which also decides what
 * the agent may say. No key is stored here: the dashboard gives out one that works for a single call.
 *
 * /?agent=test marks the talks of this browser tab as tests. data-show="test" hides the button from everyone else.
 */
const tag = document.querySelector('script[data-agent]')
const API = tag?.dataset.api && new URL(tag.dataset.api, location.href).href // may be written as /api/agent/ on the same site
const page = new URL(location.href)
const store = { get: (k) => { try { return sessionStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { sessionStorage.setItem(k, v) } catch { /* private window */ } } }
if (page.searchParams.get('agent') === 'test') store.set('agent-test', '1')
const TEST = store.get('agent-test') === '1'

async function api(route, data, options = {}) {
  const body = { client: tag.dataset.agent, test: TEST, page: page.pathname, ...data }
  const url = new URL(route, API)
  if (!options.method) for (const k of ['client', 'test']) url.searchParams.set(k, body[k])
  // Sent as plain text, so the browser does not ask the other address for permission before every message.
  const res = await fetch(url, options.method ? { ...options, headers: { 'content-type': 'text/plain' }, body: JSON.stringify(body) } : {})
  const out = await res.json().catch(() => ({ error: 'failed' }))
  if (!res.ok) throw Object.assign(new Error(out.error), { code: out.error })
  return out
}
const send = (route, data, more) => api(route, data, { method: 'POST', ...more })

const icon = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const MIC = icon('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>')
const MIC_OFF = icon('<path d="M2 2l20 20M9 9v3a3 3 0 0 0 5 2.2M15 9.3V5a3 3 0 0 0-5.9-.7M19 10v2a7 7 0 0 1-.8 3.2M17 17a7 7 0 0 1-12-5v-2M12 19v3"/>')
const CLOSE = icon('<path d="M18 6L6 18M6 6l12 12"/>')
const SEND = icon('<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>')
const HANG = icon('<path d="M10.7 13.3a16 16 0 0 1-2.6-3.3l1.3-1.3a2 2 0 0 0 .4-2.1 12.8 12.8 0 0 1-.7-2.8A2 2 0 0 0 7.1 2h-3a2 2 0 0 0-2 2.2 19.8 19.8 0 0 0 3.1 8.6M13.3 16a16 16 0 0 0 2.7 1.2l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 8.6 19M22 2L2 22"/>')

const CSS = `
:host{all:initial;--line:#3a3448;--ink:#0d0c13;--raise:#1a1725;--text:#f4f1ff;--soft:#b6afc8;--go:#e9e3ff;--go-ink:#15101f;--mark:#a58bff;--go-hover:#fff;--own:#3b2c70;--button:#17122a;--button-hover:#261d45;--visitor-bar:#63e4e8;font-family:'DM Sans',system-ui,sans-serif}
*{box-sizing:border-box;margin:0}
button,input{font:inherit;color:inherit}
button{cursor:pointer;border:0;background:none}
:focus-visible{outline:2px solid var(--mark);outline-offset:2px}
[hidden]{display:none!important}
.open{position:fixed;z-index:1001;right:clamp(14px,3vw,40px);bottom:calc(var(--lift,16px) + env(safe-area-inset-bottom));display:flex;align-items:center;gap:7px;min-height:38px;padding:0 14px 0 11px;border-radius:40px;background:var(--button);border:1px solid var(--mark);color:var(--text);font-weight:600;font-size:13px;box-shadow:0 4px 18px #10082780}
.open svg{width:16px;height:16px}
.open:hover{background:var(--button-hover)}
.panel{position:fixed;z-index:1002;right:clamp(14px,3vw,40px);bottom:calc(16px + env(safe-area-inset-bottom));width:min(320px,calc(100vw - 28px));max-height:min(440px,calc(100dvh - 32px));display:flex;flex-direction:column;background:var(--ink);color:var(--text);border:1px solid var(--line);border-radius:16px;overflow:hidden;box-shadow:0 14px 44px #0009;font-size:14px;line-height:1.45}
header{display:flex;align-items:center;gap:8px;padding:8px 6px 8px 14px;border-bottom:1px solid var(--line)}
header div{flex:1;min-width:0}
header strong{display:block;font-size:14px;font-weight:700}
header span{display:block;font-size:12px;color:var(--soft)}
.round{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:var(--soft);flex:none}
.round:hover{background:var(--raise);color:var(--text)}
.log{flex:0 1 auto;min-height:76px;overflow-y:auto;overscroll-behavior:contain;padding:12px;display:flex;flex-direction:column;gap:8px}
.log>*{flex:none}
.log p{max-width:90%;padding:8px 11px;border-radius:12px;overflow-wrap:anywhere;white-space:pre-wrap}
.ai{align-self:flex-start;background:var(--raise)}
.visitor{align-self:flex-end;background:var(--own)}
.note{align-self:center;max-width:100%!important;text-align:center;font-size:13px;color:#f3d9a4;padding:4px 8px!important}
.wait::after{content:'…';animation:blink 1s steps(2) infinite}
@keyframes blink{50%{opacity:.2}}
.langs{display:flex;gap:6px;flex-wrap:wrap}
.langs button{padding:5px 11px;border:1px solid var(--line);border-radius:20px;font-size:13px;color:var(--soft)}
.langs button[aria-pressed=true]{border-color:var(--mark);color:var(--text);background:var(--raise)}
form.number{flex:none;margin:0 12px 10px;padding:11px;border:1px solid var(--line);border-radius:12px;background:var(--raise);display:grid;gap:8px;grid-template-columns:1fr 1fr}
form.number b{grid-column:1/-1;font-size:14px}
form.number label{font-size:13px;color:var(--soft);min-width:0}
input{width:100%;background:var(--ink);border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:16px}
input::placeholder{color:#857d99}
form.number input{margin-top:4px;color:var(--text)}
form.number button{grid-column:1/-1}
.err{grid-column:1/-1;color:#ffb4bf;font-size:14px}
.go{display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:0 13px;border-radius:10px;background:var(--go);color:var(--go-ink);font-weight:700}
.go:hover{background:var(--go-hover)}
.go:disabled{opacity:.55;cursor:default}
.call{flex:none;display:flex;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid var(--line);background:var(--raise)}
.call canvas{width:46px;height:24px;flex:none}
.call div{flex:1;min-width:0;font-size:13px;line-height:1.3}
.call time{display:block;color:var(--soft);font-variant-numeric:tabular-nums;font-size:12px}
.end{background:#c93a50;color:#fff;border-radius:10px;min-height:40px;padding:0 11px;display:flex;gap:6px;align-items:center;font-weight:700}
.end svg,.talk svg{width:17px;height:17px}
.end:hover{background:#dd4d63}
.write{flex:none;display:flex;gap:6px;padding:10px 12px;border-top:1px solid var(--line)}
.write input{flex:1;min-width:0}
.write .send{background:var(--raise);color:var(--text)}
.write .send:hover{background:var(--line)}
.link{color:var(--soft);flex:none;font-size:13px;text-decoration:underline;text-underline-offset:3px;padding:0 13px 6px;text-align:left}
.call:not([hidden])~.fine{padding-top:8px}
.link:hover{color:var(--text)}
.log a{color:var(--mark)}
.fine{flex:none;padding:0 13px 10px;font-size:11.5px;line-height:1.4;color:var(--soft)}
@media(max-width:520px){.open{min-height:44px}}
@media(prefers-reduced-motion:reduce){.wait::after{animation:none}}
`

const STATE = {
  connecting: 'Connecting', listening: 'Listening. Go ahead and speak.', hearing: 'Hearing you',
  thinking: 'Thinking', speaking: 'Speaking. You can interrupt.',
}

const hellos = (name) => ({
  te: `నమస్కారం, నేను ${name} AI assistant ని. మీకు ఏ విధంగా సహాయం చేయగలను?`,
  hi: `नमस्ते, मैं ${name} की AI assistant हूँ। मैं आपकी क्या मदद कर सकती हूँ?`,
  en: `Hello, I'm the ${name} AI assistant. How can I help you?`,
})

function build() {
  // Shown at once. The dashboard, which may need a few seconds to wake up, then sends the current details.
  const info = { name: tag.dataset.name, owner: tag.dataset.owner, ai: true, tier: 'free', prices: [], greetings: hellos(tag.dataset.name) }
  const host = document.createElement('div')
  host.setAttribute('data-agent-box', '') // a page can give this its own colours
  host.setAttribute('data-lenis-prevent', '') // the page's smooth scrolling leaves this panel alone
  if (tag.dataset.lift) host.style.setProperty('--lift', `${parseInt(tag.dataset.lift, 10)}px`)
  const root = host.attachShadow({ mode: 'open' })
  root.innerHTML = `<style>${CSS}</style>
    <button class="open" aria-haspopup="dialog">${MIC}<span>Talk to our agent</span></button>
    <section class="panel" role="dialog" aria-label="AI assistant" hidden>
      <header><div><strong></strong><span>AI assistant. Not a person.</span></div><button class="round x" aria-label="Close">${CLOSE}</button></header>
      <div class="log" role="log" aria-live="polite"></div>
      <form class="number" hidden novalidate><b></b>
        <label>Name<input name="name" autocomplete="name" maxlength="80"></label>
        <label>Phone<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="98765 43210"></label>
        <p class="err" role="alert" hidden></p><button class="go">Ask for a call</button></form>
      <div class="call" hidden><canvas width="128" height="68" aria-hidden="true"></canvas><div><span class="state" aria-live="polite"></span><time></time></div>
        <button class="round mute" aria-label="Mute" aria-pressed="false">${MIC}</button><button class="end">${HANG}<span>End</span></button></div>
      <form class="write"><button type="button" class="go talk">${MIC}<span>Talk</span></button><input name="text" aria-label="Your question" placeholder="Or type here" maxlength="500" autocomplete="off"><button class="go send" aria-label="Send">${SEND}</button></form>
      <button class="link">Leave my number</button>
      <p class="fine"></p>
    </section>`
  const $ = (q) => root.querySelector(q)
  const panel = $('.panel'), log = $('.log'), numberForm = $('form.number'), write = $('.write')
  let lang = 'te'
  let call = null
  let id = null // this conversation, on the server
  let talked = false
  let raf = 0

  const describe = () => {
    $('strong').textContent = `${info.name} assistant`
    $('form.number b').textContent = `${info.owner} will call you`
    $('.fine').textContent = `Google Gemini processes this chat${info.tier === 'free' ? ' and Google may use it to improve its products' : ''}. We keep it so ${info.owner} can follow up. Please share no private details.`
  }
  describe()

  const bottom = () => { log.scrollTop = log.scrollHeight }
  const add = (cls, text, before) => {
    const p = document.createElement('p')
    p.className = cls
    p.textContent = text
    log.insertBefore(p, before ?? null)
    bottom()
    return p
  }
  const notes = new Set()
  const note = (text) => { if (!notes.has(text)) { notes.add(text); add('note', text) } }

  // ---------------------------------------------------------------- start

  const hello = add('ai', info.greetings[lang])
  const langs = document.createElement('div')
  langs.className = 'langs'
  langs.setAttribute('role', 'group')
  langs.setAttribute('aria-label', 'Language')
  for (const [code, label] of [['te', 'తెలుగు'], ['hi', 'हिंदी'], ['en', 'English']]) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.lang = code
    b.setAttribute('aria-pressed', code === lang)
    b.onclick = () => {
      lang = code
      hello.textContent = info.greetings[code]
      langs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b))
    }
    langs.append(b)
  }
  log.append(langs)
  const begun = () => { if (!talked) { talked = true; langs.remove() } }

  const askNumber = (open = true) => {
    numberForm.hidden = !open
    $('.link').hidden = open || numberForm.dataset.done
    bottom()
  }
  const details = (left = 1) => api('config').then((now) => {
    if (!now.open) { host.remove(); return }
    Object.assign(info, now)
    describe()
    if (!talked) hello.textContent = info.greetings[lang]
    if (!info.ai && !talked) {
      write.hidden = langs.hidden = true
      hello.textContent = `Hello! Leave your number and ${info.owner} will call you.`
      askNumber()
    }
  }).catch((e) => {
    console.warn('Agent details:', e.message)
    if (left) return new Promise((next) => setTimeout(next, 2500)).then(() => details(left - 1))
    write.hidden = langs.hidden = $('.link').hidden = true
    hello.textContent = 'The assistant is resting right now. Please write to us: '
    const a = document.createElement('a')
    a.href = tag.dataset.form ?? '/'
    a.textContent = 'open the enquiry form'
    hello.append(a)
  })

  // ---------------------------------------------------------------- voice

  const showCall = (on) => {
    $('.call').hidden = !on
    write.hidden = on
    if (on) $('.link').hidden = true
    else askNumber(!numberForm.hidden)
  }
  const draw = () => {
    raf = requestAnimationFrame(draw)
    const g = $('canvas').getContext('2d')
    g.clearRect(0, 0, 128, 68)
    const level = Math.min(1, Math.sqrt(call?.level ?? 0) * 2)
    g.fillStyle = getComputedStyle(host).getPropertyValue(call?.aiSpeaking ? '--mark' : '--visitor-bar')
    for (let i = 0; i < 7; i++) {
      const h = 8 + 56 * level * (0.45 + 0.55 * Math.abs(Math.sin(performance.now() / 130 + i * 1.3)))
      g.beginPath()
      g.roundRect(4 + i * 18, 34 - h / 2, 10, h, 5)
      g.fill()
    }
    const left = Math.max(0, (call?.info.seconds ?? 0) - (call?.seconds ?? 0))
    $('time').textContent = call?.began ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left` : ''
  }
  const spoken = new Map()
  const line = (key, who, text, cut, before) => {
    if (!text) { spoken.get(key)?.remove(); spoken.delete(key); return }
    const p = spoken.get(key) ?? add(who, text, spoken.get(before))
    p.textContent = cut ? `${text.replace(/…$/, '')}…` : text
    spoken.set(key, p)
    bottom()
    if (who === 'ai' && /\bbox\b|బాక్స్|बॉक्स/i.test(text)) askNumber()
    const said = who === 'visitor' && /(?<!\d)(?:\+?91[\s-]?)?([6-9](?:[\s-]?\d){9})(?!\d)/.exec(text)
    if (said && !numberForm.dataset.done) { numberForm.phone.value = said[1].replace(/\D/g, ''); askNumber() } // they check it and send it
  }

  async function startCall() {
    $('.talk').disabled = true
    // Made here, inside the tap, or phones keep the sound off.
    const audio = new (window.AudioContext || window.webkitAudioContext)()
    void audio.resume()
    let going = null
    try {
      const { Call } = await import('./call.js')
      const first = await send('call', { lang })
      id = first.id
      begun()
      hello.hidden = true
      going = new Call({
        audio, info: first, lang, owner: info.owner, prices: info.prices,
        next: (refused) => send('call', { id, lang, refused }),
        hooks: {
          state: (s) => { $('.state').textContent = STATE[s] },
          line: (key, ...more) => line(`${first.id}${key}`, more[0], more[1], more[2], more[3] && `${first.id}${more[3]}`),
          saved: (lines, seconds, done) => {
            if (!lines.length) return
            const data = { id: first.id, seconds, done, tokens: going.tokens, model: going.info.model, lines: lines.map(({ who, text, cut, blocked }) => ({ who, text, cut, blocked })) }
            send('call-saved', data, { keepalive: JSON.stringify(data).length < 55_000 }).catch((e) => console.warn('Transcript not saved:', e.message))
          },
          ended: (reason) => finish(reason),
        },
      })
      call = going
      showCall(true)
      draw()
      await call.start()
    } catch (e) {
      console.warn('Voice is off:', e.code ?? e.name, e.message)
      going?.close()
      finish()
      const mic = ['NotAllowedError', 'NotFoundError', 'NotReadableError', 'SecurityError'].includes(e.name)
      note(mic ? 'The microphone is blocked. Allow it in the browser, or type here.'
        : e.code === 'visitorCalls' ? "You have used today's voice calls. You can type here."
          : 'Voice is busy right now. You can type here.')
      write.text.focus()
    } finally {
      $('.talk').disabled = false
    }
    function finish(reason) {
      cancelAnimationFrame(raf)
      call = null
      void audio.close().catch(() => {})
      showCall(false)
      $('.mute').setAttribute('aria-pressed', 'false')
      $('.mute').innerHTML = MIC
      if (reason && !numberForm.dataset.done) askNumber()
      if (reason === 'lost') note('The connection was lost. You can call again, or type here.')
    }
  }
  $('.talk').onclick = () => void startCall()
  $('.end').onclick = () => call?.hangUp('visitor')
  $('.mute').onclick = () => {
    const on = $('.mute').getAttribute('aria-pressed') !== 'true'
    $('.mute').setAttribute('aria-pressed', on)
    $('.mute').innerHTML = on ? MIC_OFF : MIC
    call?.mute(on)
  }

  // ---------------------------------------------------------------- typing

  let chatId = null
  const open = new Set() // talks the dashboard still has to sum up
  write.onsubmit = async (e) => {
    e.preventDefault()
    const text = write.text.value.trim()
    if (!text || write.dataset.busy) return
    write.dataset.busy = '1'
    write.text.value = ''
    begun()
    add('visitor', text)
    const p = add('ai wait', '')
    try {
      const out = await send('chat', { id: chatId ?? undefined, text, lang })
      id = chatId = out.id
      open.add(id)
      if (out.text === null) throw new Error('busy')
      p.className = 'ai'
      p.textContent = out.text
      if (/\bbox\b|బాక్స్|बॉक्स/i.test(out.text)) askNumber()
    } catch (err) {
      console.warn('No typed reply:', err.message)
      p.remove()
      note(`The AI is busy right now. Leave your number and ${info.owner} will call you.`)
      askNumber()
    } finally {
      delete write.dataset.busy
      bottom()
    }
  }

  // ---------------------------------------------------------------- number

  $('.link').onclick = () => { askNumber(); numberForm.name.focus() }
  // In a form, `form.name` is the field called "name".
  numberForm.onsubmit = async (e) => {
    e.preventDefault()
    const err = $('.err'), button = numberForm.querySelector('button')
    err.hidden = true
    button.disabled = true
    try {
      const out = await send('contact', { id: id ?? undefined, name: numberForm.name.value, phone: numberForm.phone.value, lang })
      id = out.id
      open.add(id)
      numberForm.dataset.done = '1'
      askNumber(false)
      add('ai', { te: `ధన్యవాదాలు అండి. ${info.owner} గారు మీకు call చేస్తారు.`, hi: `धन्यवाद। ${info.owner} जी आपको call करेंगे।`, en: `Thank you. ${info.owner} will call you.` }[call?.lang ?? lang])
      call?.numberGiven()
    } catch (e2) {
      err.textContent = e2.code === 'phone' ? 'Check the phone number. It needs 10 digits.' : 'This did not go through. Please try again.'
      err.hidden = false
      if (e2.code === 'phone') numberForm.phone.focus()
    } finally {
      button.disabled = false
    }
  }

  // ---------------------------------------------------------------- open and close

  const opener = $('.open')
  const wrapUp = () => {
    if (call) { open.delete(call.info.id); call.hangUp('visitor') } // hanging up saves that talk
    for (const talk of open) send('done', { id: talk }, { keepalive: true }).catch(() => {})
    open.clear()
  }
  const close = () => {
    wrapUp()
    panel.hidden = true
    opener.hidden = false
    opener.focus()
  }
  opener.onclick = () => { panel.hidden = false; opener.hidden = true; (write.hidden ? $('.x') : $('.talk')).focus(); bottom() }
  $('.x').onclick = close
  addEventListener('agent:open', () => { if (panel.hidden) opener.onclick() }) // for the page's own buttons
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') close() })
  addEventListener('pagehide', wrapUp)
  document.body.append(host)
  void details()
}

if (tag && API && (TEST || tag.dataset.show !== 'test')) build()
