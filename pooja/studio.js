import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * A bridal artist's kit that lives in front of the whole page. On the first screen the tools float around the photo of
 * Jalaja at work. As you scroll from one section to the next they swoop, turn and settle along the edges of the new
 * section, a different set for each: brushes and colour by the services, jewellery by the album, the chair and the
 * scissors by the academy. Everything is drawn here, so there are no model files to wait for.
 */

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (x) => 1 - (1 - clamp(x)) ** 3
const inOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2 }
const mix = (a, b, k) => a + (b - a) * k
let seed = 7
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function picture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

// ---------------------------------------------------------------- where each tool rests, section by section
// Hero places are around the arch: x and y in half-widths and half-heights of the photo, from its middle.
// Section places are on the screen: x and y from -1 to 1, left to right and bottom to top. z brings a tool closer.
export const HERO = {
  wide: { eyeliner: [-0.8, 1.0, 1.4, 0.9], palette: [-1.12, 0.66, 0.5, 1], sponge: [-1.3, 0.3, 0.2, 0.8], lipWine: [-1.14, 0.06, 1.5, 1], lipRed: [-0.94, -0.3, 0.5, 0.9],
    brushPowder: [-1.26, -0.62, 0.9, 1.15], compact: [-0.86, -0.98, 1.7, 0.9], comb: [-0.3, -1.1, 2.1, 1], straightener: [0.42, -1.08, 1.3, 1.2],
    jhumka: [0.84, 1.0, 1.1, 0.8], dryer: [1.38, 0.46, 0.3, 1.05], perfume: [1.17, -0.12, 1.3, 1], polishRani: [1.04, -0.66, 1.9, 0.85], scissors: [1.3, -1.0, 0.8, 1] },
  narrow: { eyeliner: [-0.86, 1.03, 1.3, 0.9], palette: [-1.14, 0.62, 1.0, 0.9], lipWine: [-1.17, 0.04, 1.5, 1], brushPowder: [-1.2, -0.6, 0.8, 1.05], compact: [-0.98, -1.0, 1.8, 0.8],
    jhumka: [0.88, 1.0, 1.0, 0.9], dryer: [1.18, 0.5, 0.6, 1], perfume: [1.17, -0.14, 1.2, 0.95], polishRani: [1.13, -0.68, 1.6, 0.9], scissors: [1.0, -1.03, 1.2, 0.9] },
}
export const PLACES = {
  about: { mirror: [-0.9, 0.42, 0.5, 1], brushBlush: [-0.86, -0.3, 1.1, 1], lipNude: [-0.95, -0.72, 0.3, 1], comb: [0.9, 0.55, 0.6, 1], scissors: [0.88, -0.06, 1.2, 1], sunscreen: [0.93, -0.62, 0.4, 1] },
  services: { palette: [-0.88, 0.55, 0.8, 1], brushPowder: [-0.92, 0.04, 1.2, 1], eyeliner: [-0.85, -0.42, 0.5, 1], mascara: [-0.94, -0.76, 1.4, 1],
    polishRani: [0.9, 0.6, 0.6, 1], polishWine: [0.84, 0.22, 1.4, 1], perfume: [0.92, -0.28, 0.8, 1], sunscreen: [0.88, -0.72, 1.2, 1] },
  work: { jhumka: [-0.9, 0.6, 1.0, 1.1], compact: [-0.86, 0.0, 0.6, 1], lipRed: [-0.94, -0.56, 1.2, 1], perfume: [0.9, 0.52, 1.0, 1], polishRani: [0.92, -0.16, 0.5, 1], straightener: [0.86, -0.7, 1.0, 1] },
  academy: { brushThin: [-0.9, 0.56, 0.8, 1], mirror: [-0.88, -0.1, 1.0, 1], sponge: [-0.94, -0.62, 1.5, 1.1], scissors: [0.9, 0.5, 1.2, 1], dryer: [0.88, 0.06, 0.6, 1], chair: [0.85, -0.55, 0.4, 1] },
  reviews: { lipWine: [-0.88, 0.45, 1.0, 1], compact: [-0.92, -0.35, 0.8, 1], jhumka: [-0.84, -0.8, 1.4, 1], perfume: [0.9, 0.38, 1.2, 1], polishWine: [0.88, -0.42, 1.0, 1] },
  book: { lipRed: [-0.9, 0.55, 0.9, 1], palette: [-0.88, -0.12, 0.6, 1], brushBlush: [-0.94, -0.66, 1.3, 1], dryer: [0.9, 0.5, 0.8, 1], straightener: [0.85, -0.08, 1.0, 1], sunscreen: [0.92, -0.66, 1.5, 1] },
  visit: { mirror: [-0.9, -0.15, 0.8, 1], lipNude: [-0.88, -0.7, 1.2, 1], mascara: [-0.93, 0.55, 1.0, 1], comb: [0.9, 0.52, 1.2, 1], chair: [0.85, -0.38, 0.6, 1] },
}

export async function buildKit(canvas, { lite, hero: HEROES = HERO, places: SPOTS = PLACES }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.setClearColor(0x000000, 0)
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose()
  scene.environmentIntensity = 0.95
  const CAM = 14, camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60); camera.position.set(0, 0, CAM)
  const key = new THREE.DirectionalLight('#fff0df', 2.1); key.position.set(-4, 6, 8); scene.add(key)
  const rim = new THREE.DirectionalLight('#ff9cba', 2.4); rim.position.set(6, 2, -4); scene.add(rim)
  scene.add(new THREE.HemisphereLight('#fff4ec', '#5a1830', 0.55))

  // ---------------------------------------------------------------- materials
  const gold = new THREE.MeshStandardMaterial({ color: '#e2b466', metalness: 1, roughness: 0.22 })
  const roseGold = new THREE.MeshStandardMaterial({ color: '#e6a894', metalness: 1, roughness: 0.26 })
  const chrome = new THREE.MeshStandardMaterial({ color: '#eceaf0', metalness: 1, roughness: 0.12 })
  const lacquer = (color, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, ...more })
  const wine = lacquer('#7a1436'), ink = lacquer('#24151b', { roughness: 0.38 })
  const pearl = new THREE.MeshPhysicalMaterial({ color: '#fbf3ea', roughness: 0.22, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color('#ffd9e6'), iridescence: lite ? 0 : 0.4 })
  const ruby = new THREE.MeshPhysicalMaterial({ color: '#b0102e', roughness: 0.08, clearcoat: 1, metalness: 0.2 })
  const emerald = new THREE.MeshPhysicalMaterial({ color: '#0f7a52', roughness: 0.08, clearcoat: 1, metalness: 0.2 })
  const leather = new THREE.MeshPhysicalMaterial({ color: '#6e1232', roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.6, sheenColor: new THREE.Color('#ff9ab4') })
  const glassMat = (tint) => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.04, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.38, depthWrite: false, envMapIntensity: 1.6 })
  const put = (parent, geometry, material, at = [0, 0, 0], turn) => { const m = new THREE.Mesh(geometry, material); m.position.set(...at); if (turn) m.rotation.set(...turn); parent.add(m); return m }
  const lathe = (points, segments = 32) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments)

  // ---------------------------------------------------------------- the tools
  const kit = {}
  /** Each tool is centred and scaled to one unit across, so the places above decide its size on the screen. */
  const tool = (name, side, size, pose, build, spin = 0) => {
    const content = new THREE.Group(); build(content)
    const box = new THREE.Box3().setFromObject(content), mid = box.getCenter(new THREE.Vector3()), span = box.getSize(new THREE.Vector3())
    content.position.sub(mid)
    const unit = new THREE.Group(); unit.scale.setScalar(1 / Math.max(span.x, span.y, span.z)); unit.add(content)
    const holder = new THREE.Group(); holder.add(unit); holder.visible = false; scene.add(holder)
    kit[name] = { holder, side, size, pose: new THREE.Euler(...pose), spin, phase: rand() * 6.28, drift: 0.6 + rand() * 0.6, home: 0.9 - rand() * 1.8 }
  }

  const bullet = lathe([[0, 0], [0.047, 0], [0.047, 0.1], [0.04, 0.15], [0.022, 0.18], [0, 0.185]], 28)
  const lipstick = (colour, open) => (g) => {
    put(g, new THREE.CylinderGeometry(0.072, 0.072, 0.24, 32), gold, [0, 0.12, 0])
    put(g, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 32), wine, [0, 0.21, 0])
    if (open) { put(g, new THREE.CylinderGeometry(0.056, 0.056, 0.1, 28), gold, [0, 0.29, 0]); put(g, bullet, lacquer(colour, { roughness: 0.22, clearcoatRoughness: 0.05 }), [0, 0.34, 0]) }
    else put(g, new THREE.CylinderGeometry(0.075, 0.075, 0.26, 32), lacquer(colour), [0, 0.37, 0])
  }
  tool('lipWine', -1, 0.13, [0.25, 0, -0.42], lipstick('#8e1236', true), 0.35)
  tool('lipRed', -1, 0.12, [0.1, 0, 0.35], lipstick('#d0314e', true), -0.3)
  tool('lipNude', -1, 0.12, [0.3, 0, -0.25], lipstick('#b5766c', false), 0.25)

  tool('palette', -1, 0.17, [0.95, -0.35, 0.18], (g) => {
    put(g, new RoundedBoxGeometry(0.92, 0.06, 0.62, 3, 0.02), roseGold, [0, 0.03, 0])
    const pans = ['#f0c9ae', '#d99984', '#b46c64', '#8b3346', '#6a1f37', '#d2a065', '#f4dcbc', '#a7746a', '#e0aa6c', '#7a4a52', '#e9b6a6', '#5a1d2a']
    pans.forEach((c, i) => put(g, new THREE.CylinderGeometry(0.075, 0.075, 0.016, 24), new THREE.MeshStandardMaterial({ color: c, roughness: i % 3 === 0 ? 0.32 : 0.75, metalness: i % 3 === 0 ? 0.6 : 0 }), [-0.315 + (i % 4) * 0.21, 0.064, -0.17 + Math.floor(i / 4) * 0.17]))
    const lid = new THREE.Group(); lid.position.set(0, 0.06, -0.31); lid.rotation.x = -1.9; g.add(lid)
    put(lid, new RoundedBoxGeometry(0.92, 0.04, 0.62, 3, 0.015), roseGold, [0, 0.02, 0.31])
    put(lid, new THREE.PlaneGeometry(0.78, 0.5), new THREE.MeshStandardMaterial({ color: '#f2ebe8', metalness: 1, roughness: 0.08 }), [0, -0.002, 0.31], [Math.PI / 2, 0, 0])
  })

  const brush = (tuft, handle, shape) => (g) => {
    put(g, new THREE.CylinderGeometry(0.018, 0.026, 0.66, 14), handle, [0, 0.33, 0])
    put(g, new THREE.CylinderGeometry(0.03, 0.022, 0.12, 16), gold, [0, 0.71, 0])
    const hair = new THREE.MeshStandardMaterial({ color: tuft, roughness: 0.95 })
    if (shape === 'round') put(g, new THREE.SphereGeometry(0.085, 24, 18), hair, [0, 0.85, 0]).scale.set(1, 1.55, 1)
    else if (shape === 'fine') put(g, new THREE.ConeGeometry(0.03, 0.16, 16), hair, [0, 0.85, 0])
    else { const t = put(g, new THREE.SphereGeometry(0.07, 22, 16), hair, [0, 0.83, 0]); t.scale.set(1.25, 1.3, 0.45); t.rotation.z = 0.5 }
  }
  tool('brushPowder', -1, 0.2, [0, 0.3, -0.62], brush('#f1d9c9', wine, 'round'))
  tool('brushBlush', -1, 0.19, [0.2, 0, 0.55], brush('#e9b4a8', ink, 'angled'))
  tool('brushThin', -1, 0.17, [0, 0, -0.75], brush('#2c1b20', wine, 'fine'))

  tool('eyeliner', -1, 0.16, [0.3, 0, 0.9], (g) => {
    put(g, new THREE.CylinderGeometry(0.032, 0.032, 0.62, 20), ink, [0, 0.31, 0])
    put(g, new THREE.CylinderGeometry(0.034, 0.034, 0.04, 20), gold, [0, 0.5, 0])
    put(g, new THREE.CylinderGeometry(0.03, 0.012, 0.08, 20), ink, [0, 0.66, 0])
    put(g, new THREE.ConeGeometry(0.012, 0.06, 12), new THREE.MeshStandardMaterial({ color: '#0d0a0b', roughness: 0.5 }), [0, 0.73, 0])
    put(g, new THREE.CylinderGeometry(0.036, 0.036, 0.2, 20), ink, [0.12, 0.84, 0], [0, 0, -0.35]) // the cap, just taken off
    put(g, new THREE.CylinderGeometry(0.038, 0.038, 0.02, 20), gold, [0.085, 0.75, 0], [0, 0, -0.35])
  })

  tool('mascara', -1, 0.17, [0.2, 0, -0.5], (g) => {
    put(g, new THREE.CylinderGeometry(0.06, 0.06, 0.5, 28), lacquer('#e7a3b3'), [0, 0.25, 0])
    put(g, new THREE.CylinderGeometry(0.062, 0.062, 0.03, 28), gold, [0, 0.49, 0])
    const wand = new THREE.Group(); wand.position.set(0.16, 0.42, 0); wand.rotation.z = -0.28; g.add(wand)
    put(wand, new THREE.CylinderGeometry(0.05, 0.05, 0.2, 24), gold, [0, 0.42, 0])
    put(wand, new THREE.CylinderGeometry(0.007, 0.007, 0.3, 8), ink, [0, 0.17, 0])
    const turns = 12, helix = new THREE.Curve(); helix.getPoint = (u) => new THREE.Vector3(Math.cos(u * turns * 6.283) * 0.026, u * 0.15 - 0.05, Math.sin(u * turns * 6.283) * 0.026)
    put(wand, new THREE.TubeGeometry(helix, 160, 0.008, 5), new THREE.MeshStandardMaterial({ color: '#160d10', roughness: 0.7 }), [0, 0, 0])
  })

  tool('perfume', 1, 0.14, [0, 0.5, 0], (g) => {
    put(g, new RoundedBoxGeometry(0.3, 0.3, 0.12, 3, 0.04), lacquer('#e2577e', { roughness: 0.15 }), [0, 0.17, 0])
    put(g, new RoundedBoxGeometry(0.4, 0.44, 0.2, 4, 0.05), glassMat('#ffd6e0'), [0, 0.22, 0]).renderOrder = 2
    put(g, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 20), gold, [0, 0.47, 0])
    put(g, new RoundedBoxGeometry(0.2, 0.16, 0.16, 3, 0.03), gold, [0, 0.57, 0])
  }, 0.4)

  tool('compact', -1, 0.12, [0.55, 0.6, 0.25], (g) => {
    put(g, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 48), roseGold, [0, 0.03, 0])
    put(g, new THREE.CylinderGeometry(0.255, 0.255, 0.012, 48), new THREE.MeshStandardMaterial({ color: '#e9b998', roughness: 0.85 }), [0, 0.064, 0])
    const lid = new THREE.Group(); lid.position.set(0, 0.06, -0.3); lid.rotation.x = -1.25; g.add(lid)
    put(lid, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 48), roseGold, [0, 0.02, 0.3])
    put(lid, new THREE.CylinderGeometry(0.2, 0.2, 0.012, 40), wine, [0, 0.045, 0.3])
    put(lid, new THREE.TorusGeometry(0.22, 0.012, 10, 48), gold, [0, 0.045, 0.3], [Math.PI / 2, 0, 0])
  })

  const polish = (colour) => (g) => {
    put(g, new RoundedBoxGeometry(0.24, 0.26, 0.15, 4, 0.05), glassMat(colour), [0, 0.13, 0])
    put(g, new RoundedBoxGeometry(0.2, 0.19, 0.11, 3, 0.04), lacquer(colour), [0, 0.11, 0])
    put(g, new THREE.CylinderGeometry(0.035, 0.035, 0.05, 16), glassMat(colour), [0, 0.28, 0])
    put(g, new THREE.CylinderGeometry(0.048, 0.044, 0.28, 24), gold, [0, 0.44, 0])
  }
  tool('polishRani', 1, 0.085, [0.15, 0, 0.3], polish('#d6175e'), -0.45)
  tool('polishWine', 1, 0.085, [0.1, 0, -0.3], polish('#7b1030'), 0.4)

  tool('sunscreen', 1, 0.15, [0.2, 0.4, -0.55], (g) => {
    const label = picture(512, 256, (c, w, h) => {
      c.fillStyle = '#fff7f0'; c.fillRect(0, 0, w, h)
      const band = c.createLinearGradient(0, 0, 0, h); band.addColorStop(0, '#f8c9a8'); band.addColorStop(1, '#f2a98d'); c.fillStyle = band; c.fillRect(0, h * 0.32, w, h * 0.42)
      c.fillStyle = '#7a1436'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = '700 64px Georgia, serif'; c.fillText('SPF 50', w * 0.25, h * 0.53); c.fillText('SPF 50', w * 0.75, h * 0.53)
      c.font = '600 22px sans-serif'; c.fillText('SUNSCREEN', w * 0.25, h * 0.86); c.fillText('SUNSCREEN', w * 0.75, h * 0.86)
    })
    const body = new THREE.CylinderGeometry(0.11, 0.11, 0.56, 48, 24), at = body.attributes.position
    for (let i = 0; i < at.count; i++) { const k = clamp((at.getY(i) + 0.28) / 0.56), x = at.getX(i), z = at.getZ(i); at.setXYZ(i, x * mix(1, 1.22, k ** 2), at.getY(i), z * mix(1, 0.1, k ** 1.6)) }
    body.computeVertexNormals()
    put(g, body, new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.35, clearcoat: 0.6 }), [0, 0.36, 0], [0, Math.PI / 2, 0])
    put(g, new RoundedBoxGeometry(0.27, 0.03, 0.035, 2, 0.01), roseGold, [0, 0.655, 0])
    put(g, new THREE.CylinderGeometry(0.1, 0.1, 0.09, 40), roseGold, [0, 0.04, 0])
  })

  tool('dryer', 1, 0.22, [0, -0.35, 0.1], (g) => {
    const body = lacquer('#eab4bb', { roughness: 0.28 })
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
  })

  tool('straightener', 1, 0.24, [0.5, 0.3, 0.55], (g) => {
    const plate = new THREE.MeshStandardMaterial({ color: '#f2d6cf', roughness: 0.35, metalness: 0.2 })
    const half = (up) => {
      const a = new THREE.Group(); a.rotation.z = up ? 0.2 : 0; a.position.y = up ? 0.075 : 0; g.add(a)
      put(a, new RoundedBoxGeometry(1.05, 0.07, 0.15, 3, 0.03), wine, [0.52, up ? 0.0 : 0.035, 0])
      put(a, new THREE.BoxGeometry(0.46, 0.012, 0.12), plate, [0.76, up ? -0.04 : 0.075, 0])
      put(a, new THREE.BoxGeometry(0.02, 0.072, 0.152), gold, [0.5, up ? 0.0 : 0.035, 0])
    }
    half(false); half(true)
    put(g, new THREE.CylinderGeometry(0.05, 0.05, 0.17, 20), gold, [0, 0.07, 0], [Math.PI / 2, 0, 0])
  })

  tool('scissors', 1, 0.16, [0.4, 0, 0.6], (g) => {
    const blade = new THREE.Shape(); blade.moveTo(0, -0.028); blade.lineTo(0.5, -0.006); blade.quadraticCurveTo(0.58, 0, 0.5, 0.012); blade.lineTo(0, 0.03); blade.lineTo(0, -0.028)
    const bladeGeo = new THREE.ExtrudeGeometry(blade, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 })
    for (const [s, z] of [[1, 0], [-1, 0.02]]) {
      const half = new THREE.Group(); half.rotation.z = s * 0.2; half.position.z = z; g.add(half)
      put(half, bladeGeo, chrome)
      put(half, new THREE.BoxGeometry(0.16, 0.022, 0.014), gold, [-0.08, -s * 0.012, 0.006], [0, 0, s * 0.35])
      put(half, new THREE.TorusGeometry(0.075, 0.016, 12, 36), gold, [-0.2, -s * 0.06, 0.006])
    }
    put(g, new THREE.CylinderGeometry(0.02, 0.02, 0.05, 16), gold, [0, 0, 0.01], [Math.PI / 2, 0, 0])
  })

  tool('comb', 1, 0.16, [0.2, 0, -0.35], (g) => {
    const m = lacquer('#c99668', { roughness: 0.3 })
    put(g, new RoundedBoxGeometry(0.95, 0.12, 0.035, 3, 0.015), m, [0, 0.06, 0])
    const tooth = new THREE.BoxGeometry(0.018, 0.24, 0.024)
    for (let i = 0; i < 19; i++) put(g, tooth, m, [-0.42 + i * (0.84 / 18), -0.11, 0])
    put(g, new THREE.BoxGeometry(0.96, 0.012, 0.038), gold, [0, 0.12, 0])
  })

  tool('jhumka', -1, 0.1, [0.1, 0, 0.12], (g) => {
    put(g, new THREE.SphereGeometry(0.07, 24, 16), gold, [0, 0.62, 0])
    put(g, new THREE.SphereGeometry(0.035, 16, 12), ruby, [0, 0.62, 0.055])
    put(g, new THREE.TorusGeometry(0.03, 0.01, 8, 20), gold, [0, 0.52, 0])
    put(g, lathe([[0.02, 0.45], [0.06, 0.43], [0.12, 0.34], [0.17, 0.22], [0.19, 0.16], [0.185, 0.14], [0, 0.14]], 40), gold, [0, 0, 0])
    put(g, new THREE.TorusGeometry(0.19, 0.012, 10, 48), gold, [0, 0.15, 0], [Math.PI / 2, 0, 0])
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; put(g, new THREE.SphereGeometry(0.024, 12, 10), pearl, [Math.cos(a) * 0.19, 0.11, Math.sin(a) * 0.19]); if (i % 2 === 0) put(g, new THREE.SphereGeometry(0.02, 12, 10), i % 4 ? pearl : emerald, [Math.cos(a) * 0.19, 0.065, Math.sin(a) * 0.19]) }
    put(g, new THREE.SphereGeometry(0.03, 14, 12), ruby, [0, 0.25, 0.14])
  }, 0.5)

  tool('sponge', -1, 0.07, [0.3, 0, 0.4], (g) => {
    put(g, lathe([[0, 0], [0.12, 0.02], [0.2, 0.1], [0.22, 0.2], [0.18, 0.3], [0.1, 0.4], [0.03, 0.45], [0, 0.46]], 40), new THREE.MeshPhysicalMaterial({ color: '#f39bb3', roughness: 0.92, sheen: 1, sheenColor: new THREE.Color('#ffd0dc') }))
  })

  tool('mirror', -1, 0.17, [0.05, 0.55, 0.32], (g) => {
    const frame = new THREE.Group(); frame.scale.set(1, 1.25, 1); frame.position.y = 0.75; g.add(frame)
    put(frame, new THREE.TorusGeometry(0.3, 0.035, 16, 64), gold)
    put(frame, new THREE.CylinderGeometry(0.31, 0.31, 0.03, 64), gold, [0, 0, -0.02], [Math.PI / 2, 0, 0])
    put(frame, new THREE.CircleGeometry(0.29, 64), new THREE.MeshStandardMaterial({ color: '#f4eef0', metalness: 1, roughness: 0.03 }), [0, 0, 0.001])
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; put(frame, new THREE.SphereGeometry(0.022, 12, 10), pearl, [Math.cos(a) * 0.345, Math.sin(a) * 0.345, 0.01]) }
    put(g, new THREE.CylinderGeometry(0.035, 0.045, 0.44, 20), gold, [0, 0.2, 0])
    put(g, new THREE.SphereGeometry(0.055, 18, 14), gold, [0, -0.03, 0])
    put(g, new THREE.TorusGeometry(0.045, 0.012, 10, 24), gold, [0, 0.38, 0], [Math.PI / 2, 0, 0])
  })

  tool('chair', 1, 0.27, [0.1, -0.65, 0], (g) => {
    put(g, new THREE.CylinderGeometry(0.5, 0.55, 0.06, 48), chrome, [0, 0.03, 0])
    put(g, new THREE.CylinderGeometry(0.075, 0.09, 0.5, 24), chrome, [0, 0.3, 0])
    put(g, new THREE.CylinderGeometry(0.2, 0.12, 0.08, 32), chrome, [0, 0.56, 0])
    put(g, new RoundedBoxGeometry(0.95, 0.22, 0.88, 4, 0.08), leather, [0, 0.7, 0])
    const back = put(g, new RoundedBoxGeometry(0.9, 1.0, 0.2, 4, 0.08), leather, [0, 1.25, -0.4]); back.rotation.x = -0.12
    for (const s of [-1, 1]) {
      put(g, new RoundedBoxGeometry(0.16, 0.12, 0.78, 3, 0.05), leather, [s * 0.52, 1.02, 0.0])
      put(g, new THREE.CylinderGeometry(0.022, 0.022, 0.24, 12), gold, [s * 0.52, 0.86, 0.28])
      put(g, new THREE.CylinderGeometry(0.022, 0.022, 0.24, 12), gold, [s * 0.52, 0.86, -0.25])
    }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) put(g, new THREE.SphereGeometry(0.022, 12, 10), gold, [-0.25 + i * 0.25, 1.1 + j * 0.3, -0.29])
    put(g, new THREE.TorusGeometry(0.3, 0.02, 10, 40, Math.PI), chrome, [0, 0.3, 0.42], [-Math.PI / 2 + 0.3, 0, 0])
  })

  // ---------------------------------------------------------------- rose petals and gold dust, on the first screen only
  const petalShape = new THREE.PlaneGeometry(0.16, 0.2, 4, 4); { const p = petalShape.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -((x / 0.08) ** 2) * 0.03 - ((y / 0.1) ** 2) * 0.015) } petalShape.computeVertexNormals() }
  const PETALS = lite ? 10 : 18
  const petals = new THREE.InstancedMesh(petalShape, new THREE.MeshPhysicalMaterial({ color: '#b8123f', roughness: 0.55, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color('#ff6f96') }), PETALS)
  petals.frustumCulled = false; scene.add(petals)
  const petalSeed = Array.from({ length: PETALS }, () => ({ x: rand() * 2 - 1, y: rand(), z: rand() * 3 - 0.5, speed: 0.025 + rand() * 0.03, spin: rand() * 6, size: 0.7 + rand() * 0.6 }))
  const many = lite ? 60 : 120, where = new Float32Array(many * 3), kind = new Float32Array(many)
  for (let i = 0; i < many; i++) { where.set([(rand() - 0.5) * 9, rand() * 6 - 3, rand() * 3 - 0.5], i * 3); kind[i] = rand() }
  const dustShape = new THREE.BufferGeometry(); dustShape.setAttribute('position', new THREE.BufferAttribute(where, 3)); dustShape.setAttribute('kind', new THREE.BufferAttribute(kind, 1))
  const dust = new THREE.Points(dustShape, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, on: { value: 0 }, dpr: { value: 1 } },
    vertexShader: 'attribute float kind; uniform float t, dpr; varying float k; void main(){ vec3 q = position; q.y = mod(q.y + 3. + t * (.06 + kind * .07), 6.) - 3.; q.x += sin(t * .3 + kind * 20.) * .15; vec4 m = modelViewMatrix * vec4(q, 1.); k = kind; gl_Position = projectionMatrix * m; gl_PointSize = dpr * (10. + 22. * kind) / -m.z; }',
    fragmentShader: 'uniform float on; varying float k; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .83, .55, smoothstep(.5, .0, d) * (.3 + .55 * k) * on); }',
  }))
  dust.frustumCulled = false; scene.add(dust)

  // ---------------------------------------------------------------- screen and places
  let vw = 1, vh = 1, narrow = false
  const tan = Math.tan(THREE.MathUtils.degToRad(15))
  function resize(width, height, dpr) {
    vw = width; vh = height; narrow = vw / vh < 0.9 || vw < 760
    renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix()
    dust.material.uniforms.dpr.value = dpr * vh / 800
  }
  const out = { x: 0, y: 0, z: 0, s: 0 }
  /** Where a tool rests in a section, in screen terms; tools that have no place there wait just off their own edge. */
  function place(name, section, arch, into) {
    const k = kit[name]
    if (section === 'top' && arch) {
      const p = HEROES[narrow ? 'narrow' : 'wide'][name]
      if (p) { into.x = ((arch.x + p[0] * arch.w / 2) / vw) * 2 - 1; into.y = 1 - ((arch.y - p[1] * arch.h / 2) / vh) * 2; into.z = p[2]; into.s = p[3]; into.on = 1; return into }
    } else {
      const p = SPOTS[section]?.[name]
      // on a phone or tablet the tools only peek in at the edges; on a laptop they move out as the screen narrows
      const f = clamp((vw - 1000) / 700)
      if (p) { into.x = vw < 1100 ? Math.sign(p[0]) * 1.1 : Math.sign(p[0]) * mix(1.03, Math.abs(p[0]), f); into.y = p[1]; into.z = p[2]; into.s = p[3] * (vw < 1100 ? 0.85 : mix(0.8, 1, f)); into.on = 1; return into }
    }
    into.x = k.side * 1.45; into.y = k.home; into.z = 0; into.s = 0.8; into.on = 0
    return into
  }
  const A = {}, B = {}, q = new THREE.Quaternion(), spinQ = new THREE.Quaternion(), axis = new THREE.Vector3(0, 1, 0)

  /**
   * from, to: the sections the page is between. k: how far along, 0 to 1. arch: where the photo is on the screen.
   * born: 0 to 1 while the tools arrive. vel: how fast the page is moving. pointer: the mouse, -0.5 to 0.5.
   */
  function draw(t, { from = 'top', to = 'top', k = 0, arch, born = 1, vel = 0, pointer = { x: 0, y: 0 }, still = false }) {
    const e = still ? Math.round(k) : inOut(k), swoop = still ? 0 : Math.sin(Math.PI * clamp(k))
    camera.position.set(pointer.x * 0.5, -pointer.y * 0.35, CAM); camera.lookAt(0, 0, 0)
    const vmin = Math.min(vw, vh), tilt = clamp(vel / 60, -1, 1)
    let i = 0
    for (const [name, it] of Object.entries(kit)) {
      place(name, from, arch, A); place(name, to, arch, B)
      if (!A.on && !B.on) { it.holder.visible = false; i++; continue }
      // arriving on the first screen: each tool comes in from its own edge, one after another
      const come = still ? 1 : ease((born * 2.4 - 0.4 - i * 0.07) / 0.9)
      let x = mix(A.x, B.x, e), y = mix(A.y, B.y, e), z = mix(A.z, B.z, e), s = mix(A.s, B.s, e)
      // halfway between sections the tools swing in towards the page and come closer, then settle at the new edges
      x *= 1 - (narrow ? 0.42 : 0.2) * swoop; z += 2.2 * swoop; y += 0.08 * swoop * Math.sin(it.phase * 3)
      if (from === 'top' || to === 'top') { x = mix(it.side * 1.5, x, come); z = mix(z + 3, z, come) }
      if (!still) { y += Math.sin(t * it.drift + it.phase) * 0.018; x += Math.cos(t * it.drift * 0.7 + it.phase) * 0.008 }
      const half = tan * (CAM - z), world = (2 * half) / vh
      it.holder.position.set(x * half * camera.aspect, y * half, z)
      it.holder.scale.setScalar(Math.max(0.0001, it.size * vmin * s * world * (0.92 + 0.08 * come)))
      // a slow turn of its own, a little sway, a full turn while it travels, and a lean with the scroll
      q.setFromEuler(it.pose)
      const turn = still ? 0 : t * it.spin + Math.sin(t * 0.5 + it.phase) * 0.18 + e * Math.PI * 2 * (it.side > 0 ? 1 : -1) * (from === to ? 0 : 1) + (1 - come) * 2.5
      spinQ.setFromAxisAngle(axis, turn); it.holder.quaternion.copy(spinQ).multiply(q)
      it.holder.rotateZ(tilt * 0.25 * it.side + (still ? 0 : Math.sin(t * 0.4 + it.phase) * 0.06))
      it.holder.visible = come > 0.001
      i++
    }
    // petals and dust belong to the first screen and leave with it
    const heroOn = from === 'top' ? 1 - e : to === 'top' ? e : 0
    petals.visible = heroOn > 0.01 && !still
    if (petals.visible) {
      const m = new THREE.Matrix4(), p = new THREE.Vector3(), r = new THREE.Quaternion(), sc = new THREE.Vector3(), eu = new THREE.Euler()
      petalSeed.forEach((d, n) => {
        const yy = 1.2 - ((d.y * 2.4 + t * d.speed) % 2.4), half = tan * (CAM - d.z)
        p.set((d.x + Math.sin(t * 0.4 + d.spin) * 0.05) * half * camera.aspect, yy * half, d.z)
        eu.set(t * 0.7 + d.spin, t * 0.5 + d.spin * 2, t * 0.3); r.setFromEuler(eu)
        const sx = ((p.x / (half * camera.aspect)) + 1) / 2 * vw, sy = (1 - p.y / half) / 2 * vh
        let clear = 1
        if (arch) { const dx = Math.max(0, Math.abs(sx - arch.x) - arch.w / 2), dy = Math.max(0, Math.abs(sy - arch.y) - arch.h / 2); clear = clamp(Math.hypot(dx, dy) / 40) }
        if (!narrow) clear *= clamp((sx - vw * 0.46) / 60); else if (arch) clear *= clamp((arch.y + arch.h / 2 - sy) / 40)
        sc.setScalar(d.size * Math.min(1, vmin / 700) * 1.25 * heroOn * Math.min(1, born * 1.5) * clear + 0.0001); m.compose(p, r, sc); petals.setMatrixAt(n, m)
      })
      petals.instanceMatrix.needsUpdate = true
    }
    dust.material.uniforms.t.value = still ? 0 : t; dust.material.uniforms.on.value = heroOn * clamp(born * 1.5)
    dust.visible = heroOn > 0.01
    renderer.render(scene, camera)
  }

  // shaders are compiled before the tools come in, so the first frames do not stutter
  for (const it of Object.values(kit)) it.holder.visible = true
  await renderer.compileAsync(scene, camera)
  for (const it of Object.values(kit)) it.holder.visible = false
  return { draw, resize, renderer, sections: ['top', ...Object.keys(SPOTS)] }
}
