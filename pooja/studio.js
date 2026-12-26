import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * The first screen: a vanity in a bright beauty studio. A mirror whose bulbs come on one by one, a marble counter
 * on a wine lacquer cabinet, and on it the tools of the trade. Everything is drawn here, no model files to wait for.
 */

const COLOURS = { wine: '#6a1230', gold: '#d6ab62', rose: '#dba390', ivory: '#f7f0e9', blush: '#efd6cc' }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (x) => 1 - (1 - clamp(x)) ** 3
const soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
let seed = 11
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function picture(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat) }
  return t
}

/** Ivory marble with grey and gold veins. */
const marble = () => picture(1024, 512, (g, w, h) => {
  const base = g.createLinearGradient(0, 0, w, h); base.addColorStop(0, '#f8f3ec'); base.addColorStop(1, '#efe5da'); g.fillStyle = base; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 26; i++) { const x = rand() * w, y = rand() * h, r = 60 + rand() * 180, s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, 'rgba(190,175,165,.10)'); s.addColorStop(1, 'rgba(190,175,165,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h) }
  const vein = (colour, width, blur) => {
    g.strokeStyle = colour; g.lineWidth = width; g.shadowColor = colour; g.shadowBlur = blur; g.beginPath()
    let x = rand() * w, y = rand() < 0.5 ? 0 : rand() * h; g.moveTo(x, y)
    for (let k = 0; k < 9; k++) { const nx = x + (rand() - 0.25) * 170, ny = y + (rand() - 0.3) * 120; g.quadraticCurveTo(x + (rand() - 0.5) * 120, y + (rand() - 0.5) * 120, nx, ny); x = nx; y = ny }
    g.stroke()
  }
  for (let i = 0; i < 10; i++) vein('rgba(150,132,124,.28)', 1 + rand() * 2.5, 6)
  for (let i = 0; i < 6; i++) vein('rgba(196,150,74,.55)', 0.8 + rand() * 1.4, 3)
  g.shadowBlur = 0
})

/** A blush wall of fluted panels, the look of a good salon. */
const wall = () => picture(256, 512, (g, w, h) => {
  const base = g.createLinearGradient(0, 0, 0, h); base.addColorStop(0, '#f3dfd6'); base.addColorStop(1, '#e8c9bd'); g.fillStyle = base; g.fillRect(0, 0, w, h)
  const flute = 32
  for (let x = 0; x < w; x += flute) {
    const f = g.createLinearGradient(x, 0, x + flute, 0)
    f.addColorStop(0, 'rgba(120,60,50,.10)'); f.addColorStop(0.18, 'rgba(255,255,255,.22)'); f.addColorStop(0.55, 'rgba(255,255,255,0)'); f.addColorStop(1, 'rgba(120,60,50,.12)')
    g.fillStyle = f; g.fillRect(x, 0, flute, h)
  }
}, [14, 1])

/** What the mirror shows: soft light of the room, a bright streak of a window. */
const reflection = () => picture(512, 384, (g, w, h) => {
  const base = g.createLinearGradient(0, 0, w, h); base.addColorStop(0, '#f3e6e1'); base.addColorStop(0.55, '#d9c9c6'); base.addColorStop(1, '#ead8d1'); g.fillStyle = base; g.fillRect(0, 0, w, h)
  const warm = g.createRadialGradient(w * 0.5, h * 0.95, 0, w * 0.5, h * 0.95, w * 0.6); warm.addColorStop(0, 'rgba(235,196,180,.55)'); warm.addColorStop(1, 'rgba(235,196,180,0)'); g.fillStyle = warm; g.fillRect(0, 0, w, h)
  g.save(); g.translate(w * 0.3, 0); g.rotate(0.5)
  for (const [x, wd, a] of [[0, 70, 0.75], [100, 26, 0.55], [250, 110, 0.3]]) { const s = g.createLinearGradient(x, 0, x + wd, 0); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.5, `rgba(255,255,255,${a})`); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x, -h, wd, h * 3) }
  g.restore()
})

const glowDot = () => picture(128, 128, (g, w) => {
  const s = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); s.addColorStop(0, 'rgba(255,240,215,1)'); s.addColorStop(0.25, 'rgba(255,214,160,.55)'); s.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = s; g.fillRect(0, 0, w, w)
})
const softShadow = () => picture(128, 128, (g, w) => {
  const s = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); s.addColorStop(0, 'rgba(60,25,20,.42)'); s.addColorStop(0.55, 'rgba(60,25,20,.16)'); s.addColorStop(1, 'rgba(60,25,20,0)'); g.fillStyle = s; g.fillRect(0, 0, w, w)
})

function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2)
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
  return s
}

export async function buildStudio(canvas, { lite }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setClearColor('#f1ddd4')
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose()
  scene.environmentIntensity = 0.85
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80)

  // ---------------------------------------------------------------- materials
  const gold = new THREE.MeshStandardMaterial({ color: COLOURS.gold, metalness: 1, roughness: 0.26 })
  const roseGold = new THREE.MeshStandardMaterial({ color: COLOURS.rose, metalness: 1, roughness: 0.3 })
  const lacquer = (color, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08, ...more })
  const wine = lacquer(COLOURS.wine)
  const ink = lacquer('#2b1a20', { roughness: 0.4 })
  const ivory = new THREE.MeshStandardMaterial({ color: COLOURS.ivory, roughness: 0.55 })
  const shadowMap = softShadow()
  const put = (parent, geometry, material, at = [0, 0, 0], turn) => { const m = new THREE.Mesh(geometry, material); m.position.set(...at); if (turn) m.rotation.set(...turn); parent.add(m); return m }
  const shadow = (parent, w, d, at = [0, 0.002, 0], strength = 1) => { const m = put(parent, new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, opacity: strength, toneMapped: false }), at, [-Math.PI / 2, 0, 0]); m.renderOrder = 1; return m }

  // ---------------------------------------------------------------- the room
  put(scene, new THREE.PlaneGeometry(30, 14), new THREE.MeshStandardMaterial({ map: wall(), roughness: 0.9 }), [0, 2.2, -0.9])
  put(scene, new THREE.PlaneGeometry(30, 14), new THREE.MeshStandardMaterial({ color: '#e7d6cb', roughness: 0.7 }), [0, -1.9, 4], [-Math.PI / 2, 0, 0])
  // the counter: marble on a wine cabinet with gold lines
  const counter = new THREE.Group(); scene.add(counter)
  const top = put(counter, new RoundedBoxGeometry(6.6, 0.13, 1.75, 3, 0.03), new THREE.MeshPhysicalMaterial({ map: marble(), roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.12 }), [0, -0.065, -0.02])
  top.receiveShadow = false
  put(counter, new THREE.BoxGeometry(6.4, 1.77, 1.55), wine, [0, -1.0, -0.08])
  put(counter, new THREE.BoxGeometry(6.62, 0.025, 0.025), gold, [0, -0.13, 0.86])
  for (const x of [-1.1, 1.1]) put(counter, new THREE.BoxGeometry(0.02, 1.6, 0.02), gold, [x, -1.0, 0.7])
  put(counter, new THREE.BoxGeometry(6.3, 0.02, 0.02), gold, [0, -0.62, 0.7])
  for (const x of [-2.2, 0, 2.2]) put(counter, new THREE.CapsuleGeometry(0.025, 0.42, 4, 12), gold, [x, -0.4, 0.74], [0, 0, Math.PI / 2])

  // ---------------------------------------------------------------- the mirror and its bulbs
  const mirror = new THREE.Group(); mirror.position.set(0, 1.58, -0.8); scene.add(mirror)
  const frame = roundedShape(3.1, 2.3, 0.2); frame.holes.push(roundedShape(2.62, 1.82, 0.1))
  put(mirror, new THREE.ExtrudeGeometry(frame, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 16 }), gold)
  const glassShape = new THREE.ShapeGeometry(roundedShape(2.64, 1.84, 0.1), 12), uv = glassShape.attributes.uv, at = glassShape.attributes.position
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 2.64 + 0.5, at.getY(i) / 1.84 + 0.5)
  put(mirror, glassShape, new THREE.MeshBasicMaterial({ map: reflection() }), [0, 0, 0.03])
  // now and then a sweep of light crosses the glass
  const streak = picture(512, 256, (g, w, h) => { const s = g.createLinearGradient(w * 0.3, h, w * 0.7, 0); s.addColorStop(0.35, 'rgba(255,255,255,0)'); s.addColorStop(0.5, 'rgba(255,250,240,.75)'); s.addColorStop(0.65, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h) })
  streak.wrapS = streak.wrapT = THREE.ClampToEdgeWrapping
  const sheen = put(mirror, glassShape, new THREE.MeshBasicMaterial({ map: streak, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 }), [0, 0, 0.035])
  const bulbs = [], glow = glowDot(), bulbShape = new THREE.SphereGeometry(0.072, 20, 14)
  const places = [...[-1, 1].flatMap((s) => [-0.78, -0.39, 0, 0.39, 0.78].map((y) => [s * 1.43, y])), ...[-0.96, -0.48, 0, 0.48, 0.96].map((x) => [x, 1.03])]
  places.forEach(([x, y], i) => {
    const m = new THREE.MeshStandardMaterial({ color: '#fff6e8', emissive: '#ffdca8', emissiveIntensity: 0, roughness: 0.2 })
    put(mirror, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), gold, [x, y, 0.12], [Math.PI / 2, 0, 0])
    const bulb = put(mirror, bulbShape, m, [x, y, 0.18])
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false }))
    halo.position.set(x, y, 0.22); halo.scale.setScalar(0.46); mirror.add(halo)
    bulbs.push({ m, halo, at: i * 0.075, twinkle: rand() * 6 })
  })
  const warm = new THREE.PointLight('#ffd6a6', 0, 7, 1.6); warm.position.set(0, 1.5, 0.6); scene.add(warm)
  const key = new THREE.DirectionalLight('#fff1e4', 1.5); key.position.set(-3, 5, 6); scene.add(key)
  scene.add(new THREE.HemisphereLight('#fff6ef', '#c99a8c', 0.45))

  // ---------------------------------------------------------------- the tools of the trade
  const items = {}
  const item = (name) => { const g = new THREE.Group(); scene.add(g); items[name] = g; return g }

  // lipsticks: gold cases, glossy colours
  const bullet = new THREE.LatheGeometry([[0, 0], [0.047, 0], [0.047, 0.1], [0.04, 0.15], [0.022, 0.18], [0, 0.185]].map(([x, y]) => new THREE.Vector2(x, y)), 28)
  const lipstick = (colour, open) => {
    const g = item(`lipstick-${colour}`)
    put(g, new THREE.CylinderGeometry(0.072, 0.072, 0.24, 32), gold, [0, 0.12, 0])
    put(g, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 32), wine, [0, 0.21, 0])
    if (open) { put(g, new THREE.CylinderGeometry(0.056, 0.056, 0.1, 28), gold, [0, 0.29, 0]); put(g, bullet, lacquer(colour, { roughness: 0.25, clearcoatRoughness: 0.05 }), [0, 0.34, 0]) }
    else put(g, new THREE.CylinderGeometry(0.075, 0.075, 0.26, 32), lacquer(colour), [0, 0.37, 0])
    shadow(g, 0.34, 0.34)
    return g
  }
  lipstick('#8e1236', true); lipstick('#c2344d', true); lipstick('#b0706a', false)

  // the eyeshadow palette, lid open
  {
    const g = item('palette')
    put(g, new RoundedBoxGeometry(0.92, 0.06, 0.62, 3, 0.02), roseGold, [0, 0.03, 0])
    const pans = ['#e9c3ab', '#d79a86', '#b46c64', '#8b3346', '#6a1f37', '#c99a66', '#f0d7b8', '#a7746a', '#d4a06c', '#7a4a52', '#e2b2a4', '#5a1d2a']
    pans.forEach((c, i) => put(g, new THREE.CylinderGeometry(0.075, 0.075, 0.016, 24), new THREE.MeshStandardMaterial({ color: c, roughness: i % 3 === 0 ? 0.35 : 0.75, metalness: i % 3 === 0 ? 0.55 : 0 }), [-0.315 + (i % 4) * 0.21, 0.064, -0.17 + Math.floor(i / 4) * 0.17]))
    const lid = new THREE.Group(); lid.position.set(0, 0.06, -0.31); lid.rotation.x = -1.95; g.add(lid); g.userData.lid = lid
    put(lid, new RoundedBoxGeometry(0.92, 0.04, 0.62, 3, 0.015), roseGold, [0, 0.02, 0.31])
    put(lid, new THREE.PlaneGeometry(0.78, 0.5), new THREE.MeshStandardMaterial({ color: '#e9e4e2', metalness: 1, roughness: 0.06 }), [0, -0.002, 0.31], [Math.PI / 2, 0, 0])
    shadow(g, 1.3, 1.0)
  }

  // brushes in a rose gold cup
  {
    const g = item('brushes')
    put(g, new THREE.CylinderGeometry(0.17, 0.15, 0.42, 36, 1, true), new THREE.MeshStandardMaterial({ color: COLOURS.rose, metalness: 1, roughness: 0.28, side: THREE.DoubleSide }), [0, 0.21, 0])
    put(g, new THREE.CylinderGeometry(0.15, 0.15, 0.02, 36), roseGold, [0, 0.01, 0])
    const heads = [[0.075, '#f1d9c9'], [0.05, '#2c1b20'], [0.06, '#e8c2b6'], [0.035, '#3a2228'], [0.068, '#f5e6dc']]
    heads.forEach(([r, c], i) => {
      const b = new THREE.Group(), a = (i / heads.length) * Math.PI * 2
      b.position.set(Math.cos(a) * 0.06, 0.05, Math.sin(a) * 0.06); b.rotation.set(Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16); g.add(b)
      put(b, new THREE.CylinderGeometry(0.016, 0.022, 0.62, 12), i % 2 ? ink : wine, [0, 0.31, 0])
      put(b, new THREE.CylinderGeometry(0.026, 0.02, 0.1, 14), gold, [0, 0.66, 0])
      const tuft = put(b, new THREE.SphereGeometry(r, 18, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }), [0, 0.71 + r * 0.9, 0]); tuft.scale.set(1, 1.55, 1)
    })
    shadow(g, 0.6, 0.6)
  }

  // perfume: faceted glass with a gold cap
  {
    const g = item('perfume')
    const glass = lite
      ? new THREE.MeshPhysicalMaterial({ color: '#f3b9c3', roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.62 })
      : new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, thickness: 0.4, ior: 1.5, roughness: 0.04, attenuationColor: new THREE.Color('#f2a3b4'), attenuationDistance: 0.35, clearcoat: 1 })
    put(g, new RoundedBoxGeometry(0.4, 0.44, 0.2, 4, 0.05), glass, [0, 0.22, 0])
    if (lite) put(g, new RoundedBoxGeometry(0.3, 0.28, 0.12, 3, 0.04), lacquer('#e48aa0', { transparent: true, opacity: 0.55 }), [0, 0.17, 0])
    put(g, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 20), gold, [0, 0.47, 0])
    put(g, new RoundedBoxGeometry(0.2, 0.16, 0.16, 3, 0.03), gold, [0, 0.57, 0])
    shadow(g, 0.6, 0.45)
  }

  // the hair dryer, standing on its handle
  {
    const g = item('dryer'), body = lacquer('#e9b7bb', { roughness: 0.3 })
    const handle = new THREE.Group(); handle.rotation.z = 0.16; g.add(handle)
    put(handle, new THREE.CylinderGeometry(0.075, 0.09, 0.62, 28), body, [0, 0.33, 0])
    put(handle, new THREE.CylinderGeometry(0.1, 0.1, 0.04, 28), gold, [0, 0.02, 0])
    put(handle, new THREE.CylinderGeometry(0.092, 0.092, 0.02, 28), gold, [0, 0.5, 0])
    const head = new THREE.Group(); head.position.set(-0.06, 0.76, 0); g.add(head)
    put(head, new THREE.CylinderGeometry(0.17, 0.17, 0.62, 40), body, [0, 0, 0], [0, 0, Math.PI / 2])
    put(head, new THREE.SphereGeometry(0.17, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), body, [-0.31, 0, 0], [0, 0, Math.PI / 2])
    put(head, new THREE.CylinderGeometry(0.17, 0.17, 0.025, 40), gold, [0.3, 0, 0], [0, 0, Math.PI / 2])
    put(head, new THREE.CylinderGeometry(0.1, 0.15, 0.2, 36), ink, [0.42, 0, 0], [0, 0, Math.PI / 2])
    put(head, new THREE.TorusGeometry(0.1, 0.012, 10, 36), gold, [0.52, 0, 0], [0, Math.PI / 2, 0])
    const cord = new THREE.CatmullRomCurve3([[0.02, 0.02, 0], [0.1, 0.0, 0.25], [-0.2, 0.0, 0.5], [-0.65, 0.0, 0.42], [-0.9, 0.0, 0.62]].map((p) => new THREE.Vector3(...p)))
    put(g, new THREE.TubeGeometry(cord, 40, 0.018, 8), ink)
    shadow(g, 1.0, 0.7, [0.05, 0.002, 0.05])
  }

  // the straightener, lying open
  {
    const g = item('straightener'), arm = lacquer(COLOURS.wine), plateMat = new THREE.MeshStandardMaterial({ color: '#f2d6cf', roughness: 0.35, metalness: 0.2 })
    const half = (up) => {
      const a = new THREE.Group(); a.rotation.z = up ? 0.17 : 0; g.add(a)
      put(a, new RoundedBoxGeometry(1.05, 0.07, 0.15, 3, 0.03), arm, [0.52, up ? 0.0 : 0.035, 0])
      put(a, new THREE.BoxGeometry(0.46, 0.012, 0.12), plateMat, [0.76, up ? -0.04 : 0.075, 0])
      put(a, new THREE.BoxGeometry(0.02, 0.072, 0.152), gold, [0.5, up ? 0.0 : 0.035, 0])
      return a
    }
    const low = half(false), high = half(true); high.position.y = 0.075; low.position.y = 0
    put(g, new THREE.CylinderGeometry(0.05, 0.05, 0.17, 20), gold, [0.0, 0.07, 0], [Math.PI / 2, 0, 0])
    const cord = new THREE.CatmullRomCurve3([[-0.02, 0.04, 0], [-0.3, 0.0, 0.08], [-0.55, 0.0, -0.18], [-0.85, 0.0, -0.1]].map((p) => new THREE.Vector3(...p)))
    put(g, new THREE.TubeGeometry(cord, 30, 0.016, 8), ink)
    shadow(g, 1.5, 0.5, [0.5, 0.002, 0])
  }

  // gold dust in the light
  const many = lite ? 70 : 140, where = new Float32Array(many * 3), kind = new Float32Array(many)
  for (let i = 0; i < many; i++) { where.set([(rand() - 0.5) * 7, rand() * 3.4 - 0.2, rand() * 2.2 - 0.2], i * 3); kind[i] = rand() }
  const dustShape = new THREE.BufferGeometry(); dustShape.setAttribute('position', new THREE.BufferAttribute(where, 3)); dustShape.setAttribute('kind', new THREE.BufferAttribute(kind, 1))
  const dust = new THREE.Points(dustShape, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, on: { value: 0 }, dpr: { value: 1 } },
    vertexShader: 'attribute float kind; uniform float t, dpr; varying float k; void main(){ vec3 q = position; q.y = mod(q.y + t * (.05 + kind * .06), 3.4) - .2; q.x += sin(t * .3 + kind * 20.) * .12; vec4 m = modelViewMatrix * vec4(q, 1.); k = kind; gl_Position = projectionMatrix * m; gl_PointSize = dpr * (10. + 22. * kind) / -m.z; }',
    fragmentShader: 'uniform float on; varying float k; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .82, .52, smoothstep(.5, .0, d) * (.25 + .5 * k) * on); }',
  }))
  dust.frustumCulled = false; scene.add(dust)

  // ---------------------------------------------------------------- where things stand: a phone keeps them closer together
  const LAYOUT = {
    wide: { 'lipstick-#8e1236': [0.42, 0.28, 0], 'lipstick-#c2344d': [0.6, 0.42, 0], 'lipstick-#b0706a': [0.78, 0.22, 0.3], palette: [-0.4, 0.3, 0.18], brushes: [-1.2, -0.55, 0], perfume: [1.15, -0.42, -0.3], dryer: [1.72, -0.15, -0.5], straightener: [-1.72, 0.42, 0.8] },
    narrow: { 'lipstick-#8e1236': [0.35, 0.42, 0], 'lipstick-#c2344d': [0.53, 0.55, 0], 'lipstick-#b0706a': [0.7, 0.36, 0.3], palette: [-0.42, 0.42, 0.18], brushes: [-0.95, -0.42, 0], perfume: [0.78, -0.4, -0.3], dryer: [1.42, -0.05, -0.55], straightener: [-1.95, 0.42, 0.42] },
  }
  const arrange = (narrow) => {
    counter.scale.x = narrow ? 1 : 0.74 // on a wide screen the vanity keeps to the right, clear of the words
    for (const [name, [x, z, turn]] of Object.entries(LAYOUT[narrow ? 'narrow' : 'wide'])) { items[name].position.set(x, 0, z); items[name].rotation.y = turn; items[name].userData.turn = turn } }

  // ---------------------------------------------------------------- camera
  let w = 1, h = 1, narrow = false, far = 10
  const target = new THREE.Vector3(0, 1.0, 0)
  function resize(width, height, dpr) {
    w = width; h = height; narrow = w / h < 0.9 || w < 700
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h
    arrange(narrow)
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    // what has to fit: the whole vanity on a wide screen; on a phone the middle of it, mirror to counter
    far = narrow ? Math.max(4.1 / (2 * tan), 4.5 / (2 * tan * camera.aspect)) : Math.max(4.3 / (2 * tan), 6.9 / (2 * tan * camera.aspect))
    // between a tablet and a laptop the words take more of the width: the vanity steps back and further right
    const tight = narrow ? 0 : clamp((1240 - w) / 400)
    far *= 1 + 0.14 * tight
    camera.setViewOffset(w, h, narrow ? 0 : -w * (Math.min(0.2, 0.15 + 0.08 * (camera.aspect - 1.3)) + 0.07 * tight), narrow ? h * 0.25 : h * 0.02, w, h)
    camera.updateProjectionMatrix()
    dust.material.uniforms.dpr.value = dpr * h / 800
  }

  // the order the things land on the counter when the page opens
  const ARRIVAL = ['palette', 'lipstick-#8e1236', 'lipstick-#c2344d', 'lipstick-#b0706a', 'perfume', 'brushes', 'dryer', 'straightener']

  /** t: seconds since the page opened. scroll: 0 at the top, 1 when the first screen has gone. born: 0 to 1 while the lights come on. */
  function draw(t, { scroll = 0, pointer = { x: 0, y: 0 }, still = false, born = 1 }) {
    const come = ease(born)
    const sway = still ? 0 : Math.sin(t * 0.35) * 0.12
    camera.position.set(sway + pointer.x * 0.6, 1.05 + 0.35 * come + pointer.y * -0.25 + scroll * 0.5, far * (1.18 - 0.18 * come) * (1 - 0.16 * scroll))
    camera.lookAt(target.x, target.y + scroll * 0.25, target.z)
    let on = 0
    bulbs.forEach((b) => {
      const k = still ? 1 : clamp((born * 2.1 - b.at) / 0.25), twinkle = still ? 1 : 0.93 + 0.07 * Math.sin(t * 2.3 + b.twinkle)
      const flash = 1 + 0.7 * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0)
      b.m.emissiveIntensity = 1.9 * k * twinkle * flash; b.halo.material.opacity = 0.55 * k * twinkle * flash; b.halo.scale.setScalar(0.46 * (0.8 + 0.2 * k)); on += k
    })
    warm.intensity = 4.5 * (on / bulbs.length)
    // each thing comes down gently onto the marble, one after another, then the palette opens
    ARRIVAL.forEach((name, i) => {
      const g = items[name], k = still ? 1 : ease((born * 2.6 - 0.7 - i * 0.13) / 0.75)
      g.visible = k > 0; g.position.y = (1 - k) * 0.65; g.scale.setScalar(0.9 + 0.1 * k)
      g.rotation.y = g.userData.turn + (1 - k) * 0.6 + (name === 'perfume' && !still ? Math.sin(t * 0.45) * 0.22 : 0)
    })
    items.palette.userData.lid.rotation.x = -1.95 * (still ? 1 : soft((born * 2.6 - 1.5) / 0.9))
    // the sweep of light: once as the lights come on, then every seven seconds
    const sweep = still ? 1 : born < 1 ? clamp((born - 0.55) / 0.45) : ((t % 7) / 1.6)
    sheen.material.map.offset.x = 1 - 2 * soft(sweep); sheen.visible = sweep > 0 && sweep < 1
    dust.material.uniforms.t.value = still ? 0 : t; dust.material.uniforms.on.value = come
    renderer.render(scene, camera)
  }

  // shaders are compiled before the curtain goes up, so the first frames do not stutter
  await renderer.compileAsync(scene, camera)
  return { draw, resize, renderer }
}
