/** Microphone with speech detection, and playback of the AI's voice. Used by agent.js. */
const RATE = 16000
const FRAME = 320 // 20 ms
const PAUSE = 22 // 440 ms of quiet ends a sentence; going on talking simply continues it
const REAL_SPEECH = 7 // 140 ms; anything shorter was a click or a cough
export const PAUSE_MS = PAUSE * 20

const TAP = `registerProcessor('agent-tap', class extends AudioWorkletProcessor {
  process(inputs) { const c = inputs[0] && inputs[0][0]; if (c) this.port.postMessage(c.slice(0)); return true }
})`

export class Mic {
  level = 0
  muted = false
  /** While the AI is speaking, sound must be louder and longer to count, so its own echo does not. */
  guarded = false
  onStart = () => {}
  onSound = () => {}
  onEnd = () => {}
  #noise = 0.004
  #run = 0
  #quiet = 0
  #loud = 0
  #speaking = false
  #sent = false
  #before = []
  #clip = []
  #rest = new Float32Array(0)
  #pos = 0

  async open(ctx) {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    })
    const url = URL.createObjectURL(new Blob([TAP], { type: 'application/javascript' }))
    await ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url))
    this.node = new AudioWorkletNode(ctx, 'agent-tap', { numberOfOutputs: 0 })
    this.step = ctx.sampleRate / RATE
    this.node.port.onmessage = (e) => this.#feed(e.data)
    this.source = ctx.createMediaStreamSource(this.stream)
    this.source.connect(this.node)
  }

  #feed(data) {
    if (this.muted) { this.level = 0; return }
    const all = new Float32Array(this.#rest.length + data.length)
    all.set(this.#rest)
    all.set(data, this.#rest.length)
    // Down to 16 kHz: each new sample is the average of the ones it covers.
    const need = this.step * FRAME
    let at = this.#pos
    while (at + need + 1 <= all.length) {
      const frame = new Float32Array(FRAME)
      for (let i = 0; i < FRAME; i++) {
        const from = at + i * this.step
        const a = Math.floor(from), b = Math.max(a + 1, Math.floor(from + this.step))
        let sum = 0
        for (let j = a; j < b; j++) sum += all[j]
        frame[i] = sum / (b - a)
      }
      this.level = this.#hear(frame)
      at += need
    }
    const used = Math.floor(at)
    this.#pos = at - used
    this.#rest = all.slice(used)
  }

  #hear(frame) {
    let sum = 0
    for (const v of frame) sum += v * v
    const rms = Math.sqrt(sum / FRAME)
    const limit = this.guarded && !this.#speaking ? Math.max(this.#noise * 5, 0.035) : Math.max(this.#noise * 3, 0.011)
    const loud = rms > limit
    if (!this.#speaking) {
      this.#before.push(frame)
      if (this.#before.length > 25) this.#before.shift()
      this.#run = loud ? this.#run + 1 : Math.max(0, this.#run - 2)
      if (!loud) this.#noise = this.#noise * 0.97 + rms * 0.03
      if (this.#run >= (this.guarded ? 10 : 4)) {
        this.#speaking = true
        this.#quiet = 0
        this.#loud = this.#run
        this.#clip = [...this.#before]
        this.#begin()
      }
      return rms
    }
    if (loud) this.#loud++
    this.#quiet = loud ? 0 : this.#quiet + 1
    if (this.#sent) this.onSound([frame])
    else { this.#clip.push(frame); this.#begin() }
    if (this.#quiet >= PAUSE) this.flush()
    return rms
  }

  #begin() {
    if (this.#sent || this.#loud < REAL_SPEECH) return
    this.#sent = true
    this.onStart()
    this.onSound(this.#clip)
    this.#clip = []
  }

  /** Ends a sentence that is still open. */
  flush() {
    const open = this.#sent
    this.#sent = this.#speaking = false
    this.#run = this.#quiet = this.#loud = 0
    this.#clip = []
    this.#before = []
    if (open) this.onEnd()
  }

  close() {
    this.stream?.getTracks().forEach((t) => t.stop())
    this.source?.disconnect()
    if (this.node) this.node.port.onmessage = null
    this.level = 0
  }
}

export function toBase64(frames) {
  const pcm = new Int16Array(frames.reduce((n, f) => n + f.length, 0))
  let o = 0
  for (const f of frames) for (const v of f) { const s = Math.max(-1, Math.min(1, v)); pcm[o++] = s < 0 ? s * 0x8000 : s * 0x7fff }
  const bytes = new Uint8Array(pcm.buffer)
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

export const fromBase64 = (b64) => new Int16Array(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer)

export class Speaker {
  onIdle = () => {}
  onFirst = () => {}
  #playing = new Set()
  #end = 0
  #timer = 0
  #bins = new Uint8Array(512)

  constructor(ctx) {
    this.ctx = ctx
    this.meter = ctx.createAnalyser()
    this.meter.fftSize = 512
    this.meter.connect(ctx.destination)
  }

  get speaking() { return this.#playing.size > 0 }

  get level() {
    if (!this.speaking) return 0
    this.meter.getByteTimeDomainData(this.#bins)
    return Math.sqrt(this.#bins.reduce((s, b) => s + ((b - 128) / 128) ** 2, 0) / this.#bins.length)
  }

  play(pcm, rate) {
    if (!pcm.length) return
    const buffer = this.ctx.createBuffer(1, pcm.length, rate)
    const out = buffer.getChannelData(0)
    for (let i = 0; i < pcm.length; i++) out[i] = pcm[i] / 32768
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    src.connect(this.meter)
    clearTimeout(this.#timer)
    if (!this.speaking) this.onFirst()
    this.#playing.add(src)
    src.onended = () => {
      if (!this.#playing.delete(src) || this.speaking) return
      this.#timer = setTimeout(() => { if (!this.speaking) this.onIdle() }, 120) // the next piece may be on its way
    }
    this.#end = Math.max(this.#end, this.ctx.currentTime + 0.04)
    src.start(this.#end)
    this.#end += buffer.duration
  }

  stop() {
    clearTimeout(this.#timer)
    const all = [...this.#playing]
    this.#playing.clear()
    for (const s of all) try { s.stop() } catch { /* already over */ }
    this.#end = 0
  }
}
