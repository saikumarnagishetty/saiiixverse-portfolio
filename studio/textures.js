import * as THREE from 'three'

export const C = {
  turmeric: '#f4b41a', turmericDeep: '#dc9a0c', peacock: '#0b5a61', peacockDeep: '#063c42', peacockLight: '#17808a',
  oxide: '#9b3527', kumkum: '#cf2f3c', white: '#fdfdf8', leaf: '#4b9b3f', leafDeep: '#2f7331', marigold: '#ff8a1f',
  wood: '#8a4f2a', woodDark: '#5b3019', ink: '#062c31', steel: '#c9d3d3', night: '#0a1c3a',
}
const LATIN = '"Anek Latin Variable", sans-serif'
const TELUGU = '"Anek Telugu Variable", "Anek Latin Variable", sans-serif'

function canvas(w, h, draw, { repeat, mip = true } = {}) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')
  draw(g, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter }
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat) }
  return t
}

let seed = 7
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

/** Lime wash: one colour, laid on unevenly by hand. */
export const plaster = (colour, repeat) => canvas(512, 512, (g, w, h) => {
  g.fillStyle = colour; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 160; i++) {
    const x = rnd() * w, y = rnd() * h, r = 50 + rnd() * 130
    const light = rnd() > 0.5
    for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r)
      grad.addColorStop(0, light ? 'rgba(255,255,255,.045)' : 'rgba(90,40,0,.03)'); grad.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = grad; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r)
    }
  }
}, { repeat })

/** Muggu: the pattern drawn at the doorstep to welcome people. */
export const muggu = () => canvas(1024, 1024, (g, w) => {
  g.translate(w / 2, w / 2)
  g.strokeStyle = g.fillStyle = C.white
  g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'
  const petal = (r0, r1, half) => {
    g.beginPath(); g.moveTo(0, -r0)
    g.bezierCurveTo(half, -r0 - (r1 - r0) * 0.3, half * 0.9, -r1 + (r1 - r0) * 0.25, 0, -r1)
    g.bezierCurveTo(-half * 0.9, -r1 + (r1 - r0) * 0.25, -half, -r0 - (r1 - r0) * 0.3, 0, -r0); g.stroke()
  }
  const around = (n, f, turn = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * Math.PI * 2 + turn); f(i); g.restore() } }
  const dot = (y, r = 8) => { g.beginPath(); g.arc(0, -y, r, 0, 7); g.fill() }
  g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke(); dot(0, 14)
  around(8, () => { petal(58, 190, 62); petal(84, 160, 26); dot(212) })
  around(8, () => { petal(200, 330, 70); dot(268, 10); dot(352) }, Math.PI / 8)
  around(16, () => { g.beginPath(); g.arc(0, -392, 58, Math.PI * 0.06, Math.PI * 0.94, true); g.stroke(); dot(404); dot(474) })
})

export const durrie = () => canvas(768, 1152, (g, w, h) => {
  const blue = '#1d3f8f', red = '#c43a35', cream = '#f5efdc', yellow = C.turmeric
  g.fillStyle = blue; g.fillRect(0, 0, w, h)
  const band = (y, hh, c) => { g.fillStyle = c; g.fillRect(0, y, w, hh) }
  const teeth = (y, size, c, up) => {
    g.fillStyle = c
    for (let x = 0; x < w; x += size) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + size / 2, y + (up ? -size / 2 : size / 2)); g.lineTo(x + size, y); g.fill() }
  }
  const end = (dir) => {
    g.save(); if (dir) { g.translate(0, h); g.scale(1, -1) }
    band(0, 34, cream); band(48, 26, red); band(88, 70, yellow); teeth(158, 64, yellow, false); teeth(88, 64, blue, false)
    band(214, 14, cream); band(240, 40, red); band(292, 10, cream); g.restore()
  }
  end(0); end(1)
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    const x = w / 6 + (col * w) / 3, y = h / 2 + (row - 1) * 178
    for (const [r, c] of [[104, cream], [84, red], [58, yellow], [34, blue], [14, cream]]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r * 0.82); g.lineTo(x + r, y); g.lineTo(x, y + r * 0.82); g.lineTo(x - r, y); g.fill()
    }
  }
  g.globalAlpha = 0.09; g.fillStyle = '#000'
  for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2)
})

/** The Kakatiya gateway, Warangal's own landmark, seen from the window. */
function gateway(g, cx, base, s, colour) {
  g.fillStyle = colour
  const r = (x, y, w, h) => g.fillRect(cx + x * s, base - y * s, w * s, h * s)
  for (const side of [-1, 1]) {
    const x = side * 62
    r(x - 11, 150, 22, 150); r(x - 17, 12, 34, 12); r(x - 15, 100, 30, 7); r(x - 17, 156, 34, 8)
    r(side * 34 - 5, 118, 10, 118); r(side * 34 - 9, 124, 18, 7)
    g.beginPath(); g.moveTo(cx + (x + side * 11) * s, base - 150 * s); g.quadraticCurveTo(cx + (x + side * 44) * s, base - 146 * s, cx + (x + side * 40) * s, base - 112 * s)
    g.quadraticCurveTo(cx + (x + side * 30) * s, base - 132 * s, cx + (x + side * 11) * s, base - 124 * s); g.fill()
  }
  r(-104, 170, 208, 14); r(-92, 184, 184, 9); r(-70, 130, 140, 8)
  for (const x of [-84, -42, 0, 42, 84]) { r(x - 5, 200, 10, 17); g.beginPath(); g.arc(cx + x * s, base - 206 * s, 7 * s, 0, 7); g.fill() }
}
export const view = (night) => canvas(768, 640, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h)
  const stops = night ? [[0, '#071230'], [0.6, '#1b2f63'], [1, '#4a4a86']] : [[0, '#6fc3d6'], [0.5, '#ffd98a'], [0.85, '#ff9f57'], [1, '#f0713f']]
  stops.forEach(([at, c]) => sky.addColorStop(at, c)); g.fillStyle = sky; g.fillRect(0, 0, w, h)
  if (night) {
    g.fillStyle = '#fff'
    for (let i = 0; i < 70; i++) { g.globalAlpha = 0.3 + rnd() * 0.7; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.6, 0.8 + rnd() * 1.8, 0, 7); g.fill() }
    g.globalAlpha = 1; g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(w * 0.8, h * 0.2, 34, 0, 7); g.fill()
  } else { g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(w * 0.5, h * 0.66, 62, 0, 7); g.fill() }
  g.fillStyle = night ? '#0b1638' : '#a2502f'
  g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.84); g.quadraticCurveTo(w * 0.25, h * 0.74, w * 0.5, h * 0.83); g.quadraticCurveTo(w * 0.78, h * 0.9, w, h * 0.78); g.lineTo(w, h); g.fill()
  gateway(g, w / 2, h * 0.9, 1.75, night ? '#060d22' : '#5d2417')
  if (night) { const glow = g.createRadialGradient(w / 2, h * 0.9, 0, w / 2, h * 0.9, 300); glow.addColorStop(0, 'rgba(255,176,64,.55)'); glow.addColorStop(1, 'rgba(255,176,64,0)'); g.fillStyle = glow; g.fillRect(0, 0, w, h) }
  g.fillStyle = night ? '#050a1b' : '#46190f'; g.fillRect(0, h * 0.9, w, h)
})

const round = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
const text = (g, s, x, y, size, c, { weight = 600, align = 'left', font = LATIN } = {}) => { g.font = `${weight} ${size}px ${font}`; g.fillStyle = c; g.textAlign = align; g.fillText(s, x, y) }

/** A clinic's website, long enough to scroll on the laptop. */
export const website = () => canvas(1024, 2048, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h)
  round(g, 0, 0, w, 84, 0, '#fff'); text(g, 'Your clinic', 44, 56, 38, C.peacockDeep, { weight: 750 }); round(g, w - 260, 20, 216, 46, 23, C.kumkum); text(g, 'Book a visit', w - 152, 51, 25, '#fff', { align: 'center' })
  round(g, 0, 84, w, 560, 0, '#dff1ee')
  text(g, 'See a dentist', 60, 260, 92, C.peacockDeep, { weight: 780 }); text(g, 'this week', 60, 352, 92, C.peacockDeep, { weight: 780 })
  round(g, 60, 410, 290, 74, 37, C.peacock); text(g, 'Choose a time', 205, 457, 31, '#fff', { align: 'center' })
  round(g, 610, 160, 350, 410, 175, C.turmeric); round(g, 700, 300, 170, 190, 60, '#fff'); round(g, 700, 430, 62, 110, 30, '#fff'); round(g, 808, 430, 62, 110, 30, '#fff')
  text(g, 'Pick a time', 60, 750, 52, C.ink, { weight: 720 })
  for (let i = 0; i < 8; i++) { const x = 60 + (i % 4) * 232, y = 800 + Math.floor(i / 4) * 104, on = i === 5; round(g, x, y, 208, 78, 14, on ? C.peacock : '#eef3f2'); text(g, ['10:00', '10:30', '11:00', '11:30', '4:00', '4:30', '5:00', '5:30'][i], x + 104, y + 51, 34, on ? '#fff' : C.ink, { align: 'center' }) }
  text(g, 'Treatments', 60, 1140, 52, C.ink, { weight: 720 })
  for (let i = 0; i < 3; i++) { round(g, 60 + i * 308, 1190, 284, 330, 18, ['#fde9bd', '#d6ecea', '#f8d9d8'][i]); text(g, ['Cleaning', 'Braces', 'Root canal'][i], 84 + i * 308, 1484, 34, C.ink) }
  round(g, 0, 1610, w, 438, 0, C.peacockDeep); text(g, 'Questions? Ask our assistant', 60, 1740, 50, '#fff', { weight: 700 }); round(g, 60, 1790, 620, 84, 42, '#0f6a72'); text(g, 'మీకు ఏ విధంగా సహాయం చేయగలను?', 96, 1845, 34, '#fff', { font: TELUGU })
})

export const dashboard = () => canvas(1024, 600, (g, w, h) => {
  g.fillStyle = '#06343a'; g.fillRect(0, 0, w, h)
  text(g, 'Today', 44, 74, 44, '#fff', { weight: 700 })
  ;[['Calls answered', C.turmeric], ['Bookings', '#7fd6c9'], ['To call back', '#ff9d8f']].forEach(([t, c], i) => { round(g, 44 + i * 318, 104, 300, 130, 14, '#0c4a51'); text(g, t, 68 + i * 318, 150, 27, '#cfe7e6'); round(g, 68 + i * 318, 176, [170, 120, 80][i], 26, 13, c) })
  ;[0.42, 0.55, 0.48, 0.7, 0.62, 0.84, 0.95].forEach((v, i) => round(g, 60 + i * 134, 556 - v * 270, 86, v * 270, 10, i === 6 ? C.turmeric : '#1d7f88'))
})

export const phoneScreen = () => canvas(540, 1110, (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0f7681'); bg.addColorStop(1, '#042e33'); g.fillStyle = bg; g.fillRect(0, 0, w, h)
  text(g, 'AI receptionist', w / 2, 170, 50, '#fff', { align: 'center', weight: 700 }); text(g, 'Answering for you', w / 2, 222, 33, '#bfe3e2', { align: 'center' })
  round(g, 40, 560, 380, 104, 24, '#ffffff'); text(g, 'నమస్కారం అండి!', 70, 625, 40, C.ink, { font: TELUGU })
  round(g, 120, 690, 380, 104, 24, C.turmeric); text(g, 'Appointment కావాలి', 146, 754, 36, C.ink, { font: TELUGU })
  round(g, 40, 820, 400, 104, 24, '#ffffff'); text(g, 'రేపు 4:30 కి okay నా?', 70, 885, 38, C.ink, { font: TELUGU })
  round(g, w / 2 - 60, 970, 120, 90, 45, C.kumkum); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(w / 2 - 34, 1006, 68, 18, 9); g.fill()
})

export const reel = () => canvas(540, 960, (g, w, h) => {
  g.fillStyle = C.kumkum; g.fillRect(0, 0, w, h)
  g.fillStyle = C.turmeric; g.beginPath(); g.arc(w / 2, 400, 210, 0, 7); g.fill()
  g.fillStyle = C.white; g.beginPath(); g.moveTo(w / 2 - 56, 300); g.lineTo(w / 2 + 104, 400); g.lineTo(w / 2 - 56, 500); g.fill()
  round(g, 40, 700, 460, 88, 12, C.white); text(g, 'మీ shop కి ఒక reel', w / 2, 760, 46, C.ink, { align: 'center', weight: 700, font: TELUGU })
  round(g, 40, 860, 460, 10, 5, 'rgba(255,255,255,.4)'); round(g, 40, 860, 210, 10, 5, C.white)
})

export const poster = (name, line, bg, fg, mark) => canvas(560, 760, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.strokeStyle = fg
  mark(g, w)
  text(g, name, 40, 640, 66, fg, { weight: 780 }); text(g, line, 42, 696, 32, fg, { weight: 500 })
})
export const marks = {
  voice: (g, w) => { [0.3, 0.6, 1, 0.75, 0.45, 0.85, 0.35].forEach((v, i) => { g.beginPath(); g.roundRect(56 + i * 66, 300 - v * 190, 40, v * 380, 20); g.fill() }) },
  trace: (g, w) => { g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(90, 470); g.bezierCurveTo(60, 200, 330, 460, 300, 260); g.bezierCurveTo(280, 100, 470, 90, 460, 190); g.stroke(); g.beginPath(); g.arc(90, 470, 34, 0, 7); g.fill(); g.beginPath(); g.arc(460, 190, 50, 0, 7); g.fill() },
  learn: (g) => { const p = [[100, 160], [100, 300], [100, 440], [280, 230], [280, 370], [460, 300]]; g.lineWidth = 7; g.globalAlpha = 0.55; for (const a of p.slice(0, 3)) for (const b of p.slice(3, 5)) { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke() } for (const a of p.slice(3, 5)) { g.beginPath(); g.moveTo(...a); g.lineTo(...p[5]); g.stroke() } g.globalAlpha = 1; for (const [x, y] of p) { g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill() } },
}

export const sign = (label, bg, fg = C.white) => canvas(320, 88, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); text(g, label, w / 2, 60, 46, fg, { align: 'center', weight: 740 }) })

export const shade = () => canvas(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,.5)'); r.addColorStop(0.55, 'rgba(0,0,0,.22)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w) })

export const picture = async (url, w, h, draw) => {
  const img = new Image(); img.src = url; await img.decode()
  return canvas(w, h, (g) => draw(g, img, w, h))
}
export const fontsReady = () => Promise.all([
  document.fonts.load(`700 40px ${LATIN}`, 'Book'), document.fonts.load(`700 40px ${TELUGU}`, 'నమస్కారం'),
]).catch(() => {})
