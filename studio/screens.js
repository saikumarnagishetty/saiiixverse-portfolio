import * as THREE from 'three'
import { C } from './kit.js'

const FONT = "'Mona Sans Variable', 'Anek Telugu Variable', sans-serif"
const latin = "540 40px 'Mona Sans Variable'", telugu = ["600 40px 'Anek Telugu Variable'", 'నమస్కారం']
const written = new Set() // pictures with words in them: drawn again when a late font arrives
const redraw = (onlyTelugu) => { for (const t of written) if (!onlyTelugu || t.telugu) t.redraw() }
/** The latin letters the 3D pictures are written in. Preloaded with the page; a slow one is not worth holding the stage for. */
export async function fontsReady() {
  const font = document.fonts.load(latin).catch(() => {})
  const late = await Promise.race([font.then(() => false), new Promise((go) => setTimeout(go, 2500, true))])
  if (late) font.then(() => redraw())
}
/** Telugu comes in its own, bigger font. Nothing waits for it: the pictures that speak Telugu are drawn again when it is here. */
export const teluguReady = () => document.fonts.load(...telugu).catch(() => {}).then(() => redraw(true))

export function canvas(w, h, draw, more = {}) {
  const el = document.createElement('canvas'); el.width = w; el.height = h
  const g = el.getContext('2d'); draw(g, w, h)
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  let last = draw
  Object.assign(t, more); t.again = (f) => { last = f; f(g, w, h); t.needsUpdate = true }; t.redraw = () => t.again(last)
  if (t.words || t.telugu) written.add(t)
  return t
}
const type = (g, size, weight = 540, wide = 100) => { g.font = `${weight} ${size}px ${FONT}`; try { g.fontStretch = wide > 110 ? 'expanded' : 'normal' } catch {} }
const pill = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill() } }

/** The phone during a call: the voice moves, the lines of the talk come one after another. */
export function call(g, w, h, t) {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2a0710'); bg.addColorStop(0.5, '#12070c'); bg.addColorStop(1, '#0a0709'); g.fillStyle = bg; g.fillRect(0, 0, w, h)
  const light = g.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.3, w * 0.8); light.addColorStop(0, 'rgba(216,31,63,.5)'); light.addColorStop(1, 'rgba(216,31,63,0)'); g.fillStyle = light; g.fillRect(0, 0, w, h)
  pill(g, w / 2 - 82, 34, 164, 44, 22, '#000')
  g.textAlign = 'center'; g.fillStyle = C.pearl; type(g, 50, 600); g.fillText('AI receptionist', w / 2, 190)
  g.fillStyle = '#cdb9b2'; type(g, 30, 420); const s = Math.floor(t) % 60; g.fillText(`Answering for you  0:${String(s).padStart(2, '0')}`, w / 2, 240)
  const n = 23
  for (let i = 0; i < n; i++) {
    const d = 1 - Math.abs(i - (n - 1) / 2) / (n / 2), a = 18 + d * 150 * (0.35 + 0.65 * Math.abs(Math.sin(t * 3.1 + i * 0.9) * Math.sin(t * 1.7 + i * 0.37)))
    pill(g, w / 2 + (i - (n - 1) / 2) * 21 - 5, 385 - a / 2, 10, a, 5, i % 2 ? '#ffd9cf' : '#ff8076')
  }
  const lines = [['నమస్కారం అండి!', 0], ['Appointment కావాలి', 1], ['రేపు 4:30 కి okay నా?', 0], ['Okay, book చెయ్యండి', 1]]
  const now = Math.min(4, Math.floor((t % 11) / 1.6) + 1)
  g.textAlign = 'left'
  for (let i = 0; i < now; i++) {
    const [text, me] = lines[i], y = 560 + i * 118; type(g, 33, 540); const tw = g.measureText(text).width + 56, x = me ? w - 46 - tw : 46
    pill(g, x, y, tw, 84, 30, me ? C.pearl : 'rgba(255,255,255,.13)'); g.fillStyle = me ? '#1a0d10' : C.pearl; g.fillText(text, x + 28, y + 54)
  }
  g.beginPath(); g.arc(w / 2, h - 150, 62, 0, 7); g.fillStyle = '#d81f3f'; g.fill()
  g.save(); g.translate(w / 2, h - 146); g.rotate(2.36); g.strokeStyle = '#fff'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 30, -1.1, 1.9); g.stroke(); g.restore()
}

/** The website on the laptop. An example page, no real business. */
export const SITE = 0.52 // the part of the long page that is seen at once
export const site = () => canvas(1500, 1800, (g, w, h) => {
  g.fillStyle = '#f3ece4'; g.fillRect(0, 0, w, h)
  type(g, 34, 640, 120); g.fillStyle = '#1b1114'; g.fillText('Your clinic', 80, 92)
  type(g, 25, 500); g.fillStyle = '#6a5a57'; ;['Treatments', 'Doctors', 'Find us'].forEach((s, i) => g.fillText(s, 860 + i * 170, 92))
  pill(g, 80, 150, w - 160, 640, 36, '#1b0c11')
  const sun = g.createRadialGradient(1090, 480, 0, 1090, 480, 520); sun.addColorStop(0, '#e24a5c'); sun.addColorStop(0.45, '#8c1530'); sun.addColorStop(1, 'rgba(27,12,17,0)')
  g.save(); g.beginPath(); g.roundRect(80, 150, w - 160, 640, 36); g.clip(); g.fillStyle = sun; g.fillRect(80, 150, w, 640)
  g.lineWidth = 30; g.lineCap = 'round'
  for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(255,232,222,${0.9 - i * 0.14})`; g.beginPath(); g.arc(1090, 700, 120 + i * 62, Math.PI * 1.06, Math.PI * 1.94); g.stroke() }
  g.restore()
  type(g, 88, 560, 120); g.fillStyle = '#fbf4ee'; g.fillText('See a dentist', 140, 380); g.fillText('this week', 140, 478)
  pill(g, 140, 560, 270, 84, 42, '#fbf4ee'); type(g, 30, 620); g.fillStyle = '#1b1114'; g.fillText('Choose a time', 178, 612)
  type(g, 52, 560, 120); g.fillStyle = '#1b1114'; g.fillText('Pick a time', 80, 920)
  ;['10:00', '10:30', '11:00', '11:30', '4:00', '4:30', '5:00', '5:30'].forEach((s, i) => { const x = 80 + (i % 4) * 338, y = 968 + Math.floor(i / 4) * 112, on = i === 5; pill(g, x, y, 314, 88, 22, on ? '#b3172f' : '#e6dbd0'); type(g, 32, 560); g.fillStyle = on ? '#fff' : '#3a2a2c'; g.textAlign = 'center'; g.fillText(s, x + 157, y + 55); g.textAlign = 'left' })
  pill(g, 80, 1240, w - 160, 480, 36, '#e6dbd0'); type(g, 52, 560, 120); g.fillStyle = '#1b1114'; g.fillText('Ask our assistant', 140, 1350)
  pill(g, 140, 1410, 640, 92, 46, '#fffaf4'); type(g, 30, 480); g.fillStyle = '#6a5a57'; g.fillText('మీకు ఏ treatment కావాలి?', 184, 1466)
}, { wrapT: THREE.RepeatWrapping, words: true, telugu: true })

/** What the lens sees: soft lights of a street at night. */
export const lights = () => canvas(512, 512, (g, w) => {
  g.fillStyle = '#1a0508'; g.fillRect(0, 0, w, w); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const c = ['255,96,84', '255,190,130', '255,226,196', '214,30,62', '255,140,100']
  for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * w, r = 14 + rnd() * 46; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = `rgba(${c[i % 5]},${0.12 + rnd() * 0.4})`; g.fill(); g.lineWidth = 2; g.strokeStyle = `rgba(${c[i % 5]},.5)`; g.stroke() }
})
/** The writing around the front of the lens. */
export const engraving = () => canvas(2048, 2048, (g, w) => {
  g.clearRect(0, 0, w, w); g.translate(w / 2, w / 2); g.textAlign = 'center'; g.textBaseline = 'middle'
  const round = (text, from, colour, size) => { type(g, size, 560, 120); g.fillStyle = colour; let a = from; for (const ch of text) { const k = (g.measureText(ch).width + 7) / 930; a += k / 2; g.save(); g.rotate(a); g.fillText(ch, 0, -930); g.restore(); a += k / 2 } }
  round('saiiiXverse', -0.42, '#efe6da', 74); round('REELS AND ADS', 1.7, '#d8bf98', 52); round('WARANGAL', -2.25, '#d8bf98', 52)
}, { words: true })

const icons = {
  tooth: (g) => { g.moveTo(-70, -80); g.bezierCurveTo(-40, -105, -20, -78, 0, -78); g.bezierCurveTo(20, -78, 40, -105, 70, -80); g.bezierCurveTo(112, -42, 82, 20, 66, 60); g.bezierCurveTo(56, 104, 36, 112, 28, 76); g.bezierCurveTo(20, 34, -20, 34, -28, 76); g.bezierCurveTo(-36, 112, -56, 104, -66, 60); g.bezierCurveTo(-82, 20, -112, -42, -70, -80) },
  gym: (g) => { g.moveTo(-60, 0); g.lineTo(60, 0); for (const s of [-1, 1]) { g.roundRect(s * 78 - 18, -62, 36, 124, 14); g.moveTo(s * 98, -34); g.roundRect(s * 112 - 12, -34, 24, 68, 10) } },
  home: (g) => { g.moveTo(-104, -4); g.lineTo(0, -96); g.lineTo(104, -4); g.moveTo(-76, -26); g.lineTo(-76, 90); g.lineTo(76, 90); g.lineTo(76, -26); g.moveTo(-24, 90); g.lineTo(-24, 28); g.lineTo(24, 28); g.lineTo(24, 90) },
  plate: (g) => { g.moveTo(-100, 46); g.arc(0, 46, 92, Math.PI, 0); g.moveTo(-116, 46); g.lineTo(116, 46); g.moveTo(14, -58); g.arc(0, -58, 14, 0, 7); g.moveTo(-70, 78); g.lineTo(70, 78) },
  scissors: (g) => { g.moveTo(-40, 60); g.arc(-66, 62, 28, 0, 7); g.moveTo(94, 62); g.arc(66, 62, 28, 0, 7); g.moveTo(-50, 38); g.lineTo(56, -100); g.moveTo(50, 38); g.lineTo(-56, -100) },
  book: (g) => { g.moveTo(0, -56); g.bezierCurveTo(-34, -84, -76, -84, -108, -72); g.lineTo(-108, 66); g.bezierCurveTo(-76, 54, -34, 56, 0, 82); g.bezierCurveTo(34, 56, 76, 54, 108, 66); g.lineTo(108, -72); g.bezierCurveTo(76, -84, 34, -84, 0, -56); g.lineTo(0, 82) },
  hanger: (g) => { g.moveTo(-18, -78); g.arc(0, -78, 20, Math.PI, Math.PI * 2.45); g.lineTo(0, -34); g.lineTo(112, 44); g.quadraticCurveTo(122, 66, 96, 66); g.lineTo(-96, 66); g.quadraticCurveTo(-122, 66, -112, 44); g.lineTo(0, -34) },
  key: (g) => { g.moveTo(-14, -34); g.arc(-56, -34, 42, 0, 7); g.moveTo(-26, -4); g.lineTo(84, 92); g.moveTo(48, 62); g.lineTo(74, 34); g.moveTo(76, 86); g.lineTo(104, 56) },
  camera: (g) => { g.roundRect(-108, -58, 216, 138, 24); g.moveTo(-44, -58); g.lineTo(-28, -88); g.lineTo(28, -88); g.lineTo(44, -58); g.moveTo(42, 10); g.arc(0, 10, 42, 0, 7) },
  shop: (g) => { g.moveTo(-96, -20); g.lineTo(-96, 86); g.lineTo(96, 86); g.lineTo(96, -20); g.moveTo(-84, -86); g.lineTo(84, -86); g.lineTo(112, -28); for (let i = 0; i < 4; i++) g.arc(84 - i * 56, -28, 28, 0, Math.PI); g.lineTo(-84, -86); g.moveTo(-26, 86); g.lineTo(-26, 34); g.lineTo(26, 34); g.lineTo(26, 86) },
}
export const ICONS = ['tooth', 'gym', 'home', 'plate', 'scissors', 'book', 'hanger', 'key', 'camera', 'shop']
export const icon = (name) => canvas(384, 384, (g, w) => {
  g.clearRect(0, 0, w, w); g.translate(w / 2, w / 2); g.scale(1.25, 1.25); g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); icons[name](g); g.stroke()
})
/** The name of a skill, as wide as it needs to be. */
export const label = (text) => {
  const g = document.createElement('canvas').getContext('2d'); type(g, 64, 560, 110); const w = Math.ceil(g.measureText(text).width) + 104
  const t = canvas(w, 128, (c) => { c.clearRect(0, 0, w, 128); type(c, 64, 560, 110); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, 68) }, { words: true }); t.wide = w / 128; return t
}
/** A picture that is drawn as soon as it has arrived; nothing waits for it. */
export const picture = (src) => { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
