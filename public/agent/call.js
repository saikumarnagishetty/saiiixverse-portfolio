import { fromBase64, Mic, PAUSE_MS, Speaker, toBase64 } from './audio.js'
import { findProblem, safeWords, scriptOf } from './guard.js'

const VOICE_RATE = 24000
const HEAD_START_MS = 700 // sound that may play before any of its words were checked
const MS_PER_LETTER = 75 // careful estimate of how much speech one written letter covers
const MAX_HOLD_MS = 800 // words that never arrive must not silence the agent
const GREETING_FIRST_MS = 5000 // an early "hello?" does not cut off the greeting, which says this is an AI
const NO_ANSWER_MS = 7000
const SILENCE_MS = 12000
const CLOSING_MS = 15000 // before the end, the agent rounds off

const SAY = {
  check: { te: 'హలో, మీరు వింటున్నారా?', hi: 'हेलो, क्या आप सुन रहे हैं?', en: 'Hello, are you there?' },
  close: {
    te: (o) => `ఇక్కడ మన time అయిపోయింది. మీ పేరు, నంబర్ screen మీద box లో పెట్టండి, ${o} గారు మీకు call చేస్తారు. ధన్యవాదాలు.`,
    hi: (o) => `हमारा time पूरा हो गया। अपना नाम और नंबर screen के box में लिख दीजिए, ${o} जी आपको call करेंगे। धन्यवाद।`,
    en: (o) => `Our time is up. Please type your name and number in the box on the screen, and ${o} will call you. Thank you.`,
  },
  bye: { te: 'సరే అండి, మళ్ళీ మాట్లాడదాం. ధన్యవాదాలు.', hi: 'ठीक है, फिर बात करते हैं। धन्यवाद।', en: "Okay, let's talk later. Thank you." },
}

/**
 * One voice call. The browser talks straight to Gemini with a key that works for this call only.
 * The words of every reply are checked before their sound is played.
 */
export class Call {
  /** hooks: state(name), line(id, who, text, cut), ended(reason), saved(lines, seconds, done) */
  constructor({ audio, info, lang, owner, prices, next, hooks }) {
    Object.assign(this, { audio, info, lang, owner, prices, next, hooks })
    this.mic = new Mic()
    this.speaker = new Speaker(audio)
    this.turn = null
    this.turns = 0
    this.lines = []
    this.quiet = 0
    this.tokens = this.turnTokens = 0
    this.timers = {}
  }

  get level() { return Math.max(this.mic.level, this.speaker.level) }
  get aiSpeaking() { return this.speaker.speaking }
  get seconds() { return this.began ? Math.round((performance.now() - this.began) / 1000) : 0 }

  async start() {
    this.hooks.state('connecting')
    this.mic.onStart = () => this.#visitorStarts()
    this.mic.onSound = (frames) => { if (this.talking) this.#send({ realtimeInput: { audio: { data: toBase64(frames), mimeType: 'audio/pcm;rate=16000' } } }) }
    this.mic.onEnd = () => this.#visitorStops()
    this.speaker.onFirst = () => { this.mic.guarded = true; clearTimeout(this.timers.silence); this.hooks.state('speaking') }
    this.speaker.onIdle = () => this.#aiQuiet()
    const mic = this.mic.open(this.audio)
    mic.catch(() => {})
    try {
      await this.#connect()
      await mic
    } catch (e) {
      this.close()
      throw e
    }
    if (this.over) return
    this.began = performance.now()
    this.timers.closing = setTimeout(() => this.#timeUp(), this.info.seconds * 1000 - CLOSING_MS)
    this.timers.end = setTimeout(() => this.hangUp('time'), this.info.seconds * 1000 + 10_000)
    this.#tell(`The visitor has just connected. Greet them now with exactly these words: ${this.info.greeting}`)
  }

  async #connect() {
    const refused = []
    for (;;) {
      try {
        return await this.#open()
      } catch (e) {
        if (this.over) throw e
        refused.push(this.info.model)
        console.warn(`Voice model ${this.info.model}: ${e.message}`)
        this.info = await this.next(refused) // throws when no model is left
      }
    }
  }

  #open() {
    return new Promise((done, fail) => {
      const ws = new WebSocket(this.info.url)
      ws.binaryType = 'arraybuffer'
      this.ws = ws
      const late = setTimeout(() => { ws.close(); fail(new Error('no answer')) }, 8000)
      ws.onopen = () => ws.send(JSON.stringify({ setup: { model: `models/${this.info.model}` } })) // the rest is locked in the key
      ws.onmessage = ({ data }) => {
        let m
        try { m = JSON.parse(typeof data === 'string' ? data : new TextDecoder().decode(data)) } catch { return }
        if (m.setupComplete) { clearTimeout(late); this.ready = true; done(); return }
        this.turnTokens = Math.max(this.turnTokens, m.usageMetadata?.totalTokenCount ?? 0) // for the owner's cost page
        if (m.serverContent) this.#content(m.serverContent)
      }
      ws.onclose = (e) => {
        clearTimeout(late)
        if (this.ws !== ws) return
        if (!this.ready) fail(new Error(`closed ${e.code} ${e.reason}`.slice(0, 160)))
        else if (!this.over) this.hangUp('lost')
      }
    })
  }

  #send(message) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message)) }

  mute(on) {
    this.mic.muted = on
    if (on) this.mic.flush()
  }

  /** The visitor left their number while talking. */
  numberGiven() {
    if (!this.over && !this.talking) this.#tell(`The visitor has typed their number in the box. Thank them in one short sentence and say ${this.owner} will call them.`)
  }

  // ------------------------------------------------------------ the visitor

  #visitorStarts() {
    if (this.over || !this.began) return
    clearTimeout(this.timers.silence)
    this.quiet = 0
    const t = this.turn
    if (t?.id === 1 && !t.started && !t.done && performance.now() - t.asked < GREETING_FIRST_MS) return
    this.talking = true
    const samePause = t?.visitor && !t.started && !t.done // they only paused: still the same question
    if (!samePause) {
      if (t?.started && (this.speaker.speaking || !t.done)) this.#cut(t)
      this.#newTurn({ visitor: true })
    }
    clearTimeout(this.timers.answer)
    this.mic.guarded = false
    this.hooks.state('hearing')
    this.#send({ realtimeInput: { activityStart: {} } })
  }

  #visitorStops() {
    if (!this.talking) return
    this.talking = false
    this.turn.asked = performance.now() - PAUSE_MS
    this.answering = true
    this.hooks.state('thinking')
    this.#send({ realtimeInput: { activityEnd: {} } })
    this.#expectAnswer(this.turn)
  }

  // ------------------------------------------------------------ the agent

  #newTurn(more = {}) {
    this.turn = { id: ++this.turns, said: '', text: '', held: [], heldMs: 0, playedMs: 0, asked: performance.now(), ...more }
    return this.turn
  }

  #tell(what, more) {
    const t = this.#newTurn(more)
    const text = `${this.info.control}: ${what}`
    this.answering = true
    this.#send({ clientContent: { turns: [{ role: 'user', parts: [{ text }] }], turnComplete: true } })
    this.#expectAnswer(t, text)
  }

  #expectAnswer(t, text) {
    clearTimeout(this.timers.answer)
    const waiting = () => t === this.turn && !t.started && !t.done && !this.over && !this.talking
    this.timers.answer = setTimeout(() => {
      if (!waiting()) return
      if (text) this.#send({ realtimeInput: { text } }) // some models take written messages only this way
      this.timers.answer = setTimeout(() => {
        if (!waiting()) return
        if (this.lines.some((l) => l.who === 'ai')) { t.done = true; this.answering = false; this.#listen() } else this.hangUp('lost')
      }, NO_ANSWER_MS)
    }, text ? NO_ANSWER_MS / 2 : NO_ANSWER_MS)
  }

  #content(c) {
    const t = this.turn
    if (!t || this.over) return
    if (c.inputTranscription?.text && t.visitor) {
      t.said += c.inputTranscription.text
      this.#line(t, 'visitor', t.said)
    }
    if (!this.talking && !t.done) {
      if (c.outputTranscription?.text && !t.stopped) this.#words(t, c.outputTranscription.text)
      for (const p of c.modelTurn?.parts ?? []) if (p.inlineData?.data && !t.stopped) this.#sound(t, fromBase64(p.inlineData.data))
      if (c.generationComplete && t.started && !t.stopped) this.#release(t, true)
    }
    if (c.turnComplete) {
      this.answering = false
      this.tokens += this.turnTokens // Google counts the whole talk again with every reply
      this.turnTokens = 0
      if (!this.talking && !t.done) {
        if (t.started || t.stopped || t.text) this.#complete(t)
        else if (!c.interrupted) { clearTimeout(this.timers.answer); this.#listen() }
      }
    }
  }

  #words(t, words) {
    t.text += words
    const problem = findProblem(t.text, this.prices, true)
    const leak = t.text.includes(this.info.control)
    if (!problem && !leak) {
      this.#line(t, 'ai', t.text)
      this.#release(t)
      return
    }
    t.stopped = true
    t.held = []
    this.speaker.stop()
    const line = this.lines.find((l) => l.id === `ai${t.id}`) ?? this.#line(t, 'ai', '…')
    Object.assign(line, { text: problem?.before || '…', cut: true, blocked: t.text }) // the owner sees what was stopped
    this.hooks.line(line.id, 'ai', problem?.before ?? '', true)
    this.#complete(t)
    const lang = scriptOf(t.text) === 'en' ? this.lang : scriptOf(t.text)
    const safe = problem ? safeWords(problem.kind, lang, this.owner) : SAY.check[this.lang]
    if (t.fix) this.#listen() // it failed twice: say nothing rather than something wrong
    else this.#tell(`What you just said is not allowed (a price, a discount or a promise). Correct yourself now. Say only: ${safe}`, { fix: true })
  }

  #sound(t, pcm) {
    if (!t.started) {
      t.started = true
      clearTimeout(this.timers.answer)
    }
    t.held.push(pcm)
    this.#release(t)
  }

  /** Plays the sound whose words have been checked. */
  #release(t, all = false) {
    clearTimeout(this.timers.hold)
    const until = all ? Infinity : HEAD_START_MS + MS_PER_LETTER * t.text.length
    while (t.held.length && t.playedMs < until) {
      const pcm = t.held.shift()
      t.playedMs += (pcm.length / VOICE_RATE) * 1000
      if (!t.wait && t.visitor) { t.wait = Math.round(performance.now() - t.asked); this.wait = t.wait }
      this.speaker.play(pcm, VOICE_RATE)
    }
    if (t.held.length) this.timers.hold = setTimeout(() => { if (t === this.turn && !t.stopped) this.#release(t, true) }, MAX_HOLD_MS)
  }

  #complete(t) {
    if (t.done) return
    if (!t.stopped) this.#release(t, true)
    t.done = true
    this.answering = false
    clearTimeout(this.timers.answer)
    this.hooks.saved(this.lines, this.seconds, false)
    if (!this.speaker.speaking && !t.stopped) this.#aiQuiet()
  }

  #cut(t) {
    this.speaker.stop()
    const line = this.lines.find((l) => l.id === `ai${t.id}`)
    if (line) { line.cut = true; this.hooks.line(line.id, 'ai', line.text, true) }
    if (!t.done) { t.stopped = true; t.held = []; this.#complete(t) }
  }

  #aiQuiet() {
    this.mic.guarded = false
    if (this.over || this.talking) return
    if (!this.turn?.done) return // more of this reply is still coming
    if (this.turn.end) this.hangUp(this.turn.end)
    else this.#listen()
  }

  #listen() {
    if (this.over || this.talking) return
    this.hooks.state('listening')
    clearTimeout(this.timers.silence)
    this.timers.silence = setTimeout(() => {
      if (this.over || this.talking || this.answering || this.speaker.speaking || this.mic.muted) return
      if (++this.quiet >= 2) this.#tell(`Still no answer. Say only: ${SAY.bye[this.lang]}`, { end: 'silence' })
      else this.#tell(`The visitor is silent. Say only: ${SAY.check[this.lang]}`)
    }, SILENCE_MS)
  }

  #timeUp() {
    if (this.over) return
    if (this.talking || this.answering || this.speaker.speaking) { this.timers.closing = setTimeout(() => this.#timeUp(), 700); return }
    this.#tell(`The time for this call is over. Say only: ${SAY.close[this.lang](this.owner)}`, { end: 'time' })
  }

  #line(t, who, raw, cut) {
    const text = raw.replace(/\s+/g, ' ').trim()
    const id = `${who}${t.id}`
    let line = this.lines.find((l) => l.id === id)
    if (!text) return
    if (!line) {
      line = { id, who, text }
      // The visitor's words can arrive after the reply to them has begun.
      const reply = who === 'visitor' ? this.lines.findIndex((l) => l.id === `ai${t.id}`) : -1
      if (reply >= 0) this.lines.splice(reply, 0, line)
      else this.lines.push(line)
      line.before = reply >= 0 ? `ai${t.id}` : undefined
    }
    Object.assign(line, { text, ...(cut && { cut }) })
    if (scriptOf(text) !== 'en') this.lang = scriptOf(text)
    this.hooks.line(id, who, text, cut, line.before)
    return line
  }

  // ------------------------------------------------------------ the end

  hangUp(reason) {
    if (this.over) return
    const seconds = this.seconds
    this.close()
    this.hooks.saved(this.lines, seconds, true)
    this.hooks.ended(reason)
  }

  close() {
    this.over = true
    Object.values(this.timers).forEach(clearTimeout)
    this.mic.close()
    this.speaker.stop()
    this.ws?.close()
  }
}
