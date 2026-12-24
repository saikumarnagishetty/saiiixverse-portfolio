import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from './textures.js'

const { C } = T
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const materials = new Map()
const paint = (colour, rough = 0.75, extra) => {
  if (extra) return new THREE.MeshStandardMaterial({ color: colour, roughness: rough, ...extra })
  const key = `${colour}|${rough}`
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color: colour, roughness: rough }))
  return materials.get(key)
}
const skin = (map, more) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, ...more })
const lit = (map, more) => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...more }) // screens and signs keep their colours

function put(parent, geometry, material, [x, y, z] = [0, 0, 0], { r, s, shadow = true } = {}) {
  const m = new THREE.Mesh(geometry, material)
  m.position.set(x, y, z)
  if (r) m.rotation.set(...r)
  if (s) m.scale.set(...(Array.isArray(s) ? s : [s, s, s]))
  m.castShadow = m.receiveShadow = shadow
  parent.add(m)
  return m
}
const box = (w, h, d, radius = 0.02) => (radius ? new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d))
const rod = (r1, r2, h, n = 24) => new THREE.CylinderGeometry(r1, r2, h, n)
const flat = (w, h) => new THREE.PlaneGeometry(w, h)
const group = (parent, [x, y, z] = [0, 0, 0], ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g }
const between = (parent, a, b, radius, material) => {
  const d = b.clone().sub(a), m = put(parent, rod(radius, radius, d.length(), 10), material)
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m
}

export const SHOPS = [
  ['Clinic', '#17808a'], ['Gym', '#1d3f8f'], ['Homes', '#4b9b3f'], ['Tiffins', '#cf2f3c'], ['Salon', '#b0447f'],
  ['Coaching', '#3f6fb5'], ['Sarees', '#d1482f'], ['Hotel', '#7a4b9a'], ['Photos', '#2f7331'], ['Kirana', '#e07a14'],
]

export async function buildStudio(renderer) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(C.turmeric)
  const shade = T.shade()
  const under = (parent, x, z, w, d, y = 0.012, o = 0.8) => {
    const m = put(parent, flat(w, d), new THREE.MeshBasicMaterial({ map: shade, transparent: true, opacity: o, depthWrite: false }), [x, y, z], { r: [-Math.PI / 2, 0, 0], shadow: false })
    m.renderOrder = 1; return m
  }

  // ---------------------------------------------------------------- outside
  const outside = group(scene)
  const yellow = skin(T.plaster(C.turmeric, [3, 1.4]))
  const wall = new THREE.Shape([[-12, -0.6], [12, -0.6], [12, 11], [-12, 11]].map(([x, y]) => new THREE.Vector2(x, y)))
  wall.holes.push(new THREE.Path([[-0.85, 0], [-0.85, 2.45], [0.85, 2.45], [0.85, 0]].map(([x, y]) => new THREE.Vector2(x, y))))
  const front = new THREE.ExtrudeGeometry(wall, { depth: 0.3, bevelEnabled: false })
  const uv = front.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 8, uv.getY(i) / 5)
  put(outside, front, yellow, [0, 0, -0.15])
  for (const x of [-1, 1]) put(outside, box(24, 0.5, 0.08, 0), skin(T.plaster(C.oxide, [8, 0.4])), [x * 12.95, -0.19, 0.19])
  put(outside, flat(26, 12), skin(T.plaster('#d8b98a', [6, 3])), [0, -0.44, 6], { r: [-Math.PI / 2, 0, 0] })
  put(outside, box(2.5, 0.22, 0.95, 0.03), paint(C.oxide, 0.45), [0, -0.33, 0.95])
  put(outside, box(2.1, 0.22, 0.62, 0.03), paint(C.oxide, 0.45), [0, -0.11, 0.45])
  const pattern = put(outside, flat(2.5, 2.5), new THREE.MeshStandardMaterial({ map: T.muggu(), transparent: true, roughness: 1, depthWrite: false }), [0, -0.43, 2.62], { r: [-Math.PI / 2, 0, 0] })
  pattern.castShadow = false

  const frame = paint(C.peacockDeep, 0.5)
  put(outside, box(0.17, 2.66, 0.44), frame, [-0.93, 1.3, 0]); put(outside, box(0.17, 2.66, 0.44), frame, [0.93, 1.3, 0]); put(outside, box(2.03, 0.18, 0.44), frame, [0, 2.54, 0])
  put(outside, box(1.86, 0.07, 0.46, 0.02), paint(C.turmericDeep, 0.6), [0, 0.03, 0])
  for (let i = 0; i < 9; i++) put(outside, new THREE.SphereGeometry(0.018, 10, 8), paint(C.kumkum), [-0.72 + i * 0.18, 0.045, 0.232], { s: [1, 1, 0.4], shadow: false })

  const leaf = (dir) => {
    const hinge = group(outside, [dir * 0.845, 0.07, 0.02])
    const d = group(hinge, [-dir * 0.42, 0, 0])
    put(d, box(0.83, 2.37, 0.06, 0.012), paint(C.peacock, 0.5), [0, 1.19, 0])
    for (const [y, h] of [[0.42, 0.56], [1.18, 0.72], [1.98, 0.6]]) {
      put(d, box(0.6, h, 0.03, 0.012), paint(C.peacockLight, 0.5), [0, y, 0.032]); put(d, box(0.44, h - 0.16, 0.03, 0.012), paint(C.peacock, 0.5), [0, y, 0.05])
    }
    for (let i = 0; i < 4; i++) for (const y of [0.09, 0.76, 1.61, 2.3]) put(d, new THREE.SphereGeometry(0.02, 10, 8), paint('#e8c15a', 0.3, { metalness: 0.7 }), [-0.3 + i * 0.2, y, 0.035], { shadow: false })
    put(d, new THREE.TorusGeometry(0.055, 0.011, 10, 24), paint('#e8c15a', 0.3, { metalness: 0.7 }), [-dir * 0.33, 1.2, 0.07])
    return hinge
  }
  const doors = [leaf(-1), leaf(1)]

  const board = group(outside, [0, 3.06, 0.24])
  put(board, box(3.1, 0.82, 0.08, 0.03), paint(C.peacockDeep, 0.5))
  put(board, flat(2.5, 0.619), lit(await T.picture('/saiiixverse-logo.png', 1200, 297, (g, i, w, h) => g.drawImage(i, 0, 0, w, h)), { transparent: true }), [0, 0.02, 0.043], { shadow: false })

  // Mango leaves and marigolds over the door
  const garland = group(outside, [0, 2.5, 0.27])
  const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.bezierCurveTo(0.055, -0.07, 0.05, -0.2, 0, -0.32); shape.bezierCurveTo(-0.05, -0.2, -0.055, -0.07, 0, 0)
  const mango = new THREE.ShapeGeometry(shape, 8)
  const bend = mango.attributes.position; for (let i = 0; i < bend.count; i++) bend.setZ(i, 0.03 * Math.cos(bend.getX(i) * 24) - bend.getY(i) * bend.getY(i) * 0.3); mango.computeVertexNormals()
  const greens = [C.leaf, C.leafDeep, '#5fae48'].map((c) => paint(c, 0.6, { side: THREE.DoubleSide }))
  const leaves = []
  for (let i = 0; i < 19; i++) {
    const x = -0.99 + i * 0.11, sag = -0.05 * (1 - (x / 0.99) ** 2) + 0.03
    const m = put(garland, mango, greens[i % 3], [x, sag, 0], { r: [0, (i % 3 - 1) * 0.35, (i % 2 ? 0.05 : -0.05)] }); m.receiveShadow = false
    leaves.push(m); if (i % 2 === 0) put(garland, new THREE.IcosahedronGeometry(0.047, 1), paint(i % 4 ? C.marigold : '#ffc02e', 0.9, { flatShading: true }), [x, sag + 0.01, 0.045])
  }

  // ---------------------------------------------------------------- the room
  const room = group(scene)
  const W = 9, D = 9, H = 3.5
  const teal = skin(T.plaster(C.peacock, [2.4, 1]))
  put(room, flat(W, H), teal, [0, H / 2, -D]).castShadow = false
  put(room, flat(D, H), teal, [-W / 2, H / 2, -D / 2], { r: [0, Math.PI / 2, 0] }).castShadow = false
  put(room, flat(D, H), teal, [W / 2, H / 2, -D / 2], { r: [0, -Math.PI / 2, 0] }).castShadow = false
  for (const x of [-1, 1]) put(room, flat(W / 2 - 1, H), teal, [x * (W / 4 + 0.5), H / 2, -0.17], { r: [0, Math.PI, 0] }).castShadow = false
  put(room, flat(2, H - 2.6), teal, [0, 2.6 + (H - 2.6) / 2, -0.17], { r: [0, Math.PI, 0] }).castShadow = false
  put(room, flat(W, D), skin(T.plaster(C.oxide, [2, 2]), { roughness: 0.42 }), [0, 0, -D / 2], { r: [-Math.PI / 2, 0, 0] }).castShadow = false
  put(room, flat(W, D), paint('#e9efe6'), [0, H, -D / 2], { r: [Math.PI / 2, 0, 0] }).castShadow = false
  for (let i = 0; i < 5; i++) put(room, box(W, 0.14, 0.13, 0), paint(C.woodDark), [0, H - 0.07, -1 - i * 1.75])
  const skirting = paint(C.peacockDeep, 0.6)
  put(room, box(W, 0.14, 0.04, 0), skirting, [0, 0.07, -D + 0.02]); for (const x of [-1, 1]) put(room, box(0.04, 0.14, D, 0), skirting, [x * (W / 2 - 0.02), 0.07, -D / 2])
  put(room, box(2.5, 0.022, 3.7, 0.008), [paint('#1d3f8f'), paint('#1d3f8f'), skin(T.durrie(), { roughness: 1 }), paint('#1d3f8f'), paint('#1d3f8f'), paint('#1d3f8f')], [0, 0.012, -4.3])
  const rug = room.children.at(-1); rug.geometry = new THREE.BoxGeometry(2.5, 0.022, 3.7)

  const fan = group(room, [0, H - 0.5, -4.4])
  put(fan, rod(0.018, 0.018, 0.5), paint(C.white), [0, 0.25, 0]); put(fan, rod(0.12, 0.14, 0.11), paint(C.white, 0.4), [0, 0, 0])
  const blades = group(fan, [0, -0.02, 0])
  for (let i = 0; i < 3; i++) { const b = group(blades, [0, 0, 0], (i * Math.PI * 2) / 3); put(b, box(0.72, 0.014, 0.15, 0.006), paint(C.white, 0.5), [0.5, 0, 0], { r: [0.16, 0, 0], shadow: false }) }

  // window
  const win = group(room, [-1.75, 2.02, -D + 0.03])
  put(win, box(1.92, 1.52, 0.1, 0.02), paint(C.white, 0.6))
  const day = lit(T.view(false)), night = lit(T.view(true), { transparent: true, opacity: 0 })
  put(win, flat(1.68, 1.28), day, [0, 0, 0.052], { shadow: false }); put(win, flat(1.68, 1.28), night, [0, 0, 0.054], { shadow: false })
  put(win, box(0.05, 1.3, 0.05, 0.01), paint(C.white, 0.6), [0, 0, 0.07]); put(win, box(1.7, 0.05, 0.05, 0.01), paint(C.white, 0.6), [0, 0.22, 0.07]); put(win, box(2.05, 0.06, 0.24, 0.015), paint(C.white, 0.6), [0, -0.79, 0.1])

  // ---- agents: a side table with the old phone and the new one
  const talk = group(room, [-3.75, 0, -2.75], Math.PI / 2)
  put(talk, rod(0.62, 0.62, 0.05, 48), paint(C.wood, 0.5), [0, 0.76, 0]); put(talk, rod(0.07, 0.1, 0.72), paint(C.woodDark, 0.6), [0, 0.38, 0]); put(talk, rod(0.34, 0.38, 0.05, 32), paint(C.woodDark, 0.6), [0, 0.03, 0]); under(talk, 0, 0, 1.5, 1.5)
  const mobile = group(talk, [0.14, 0.8, 0.02], -0.12)
  put(mobile, box(0.36, 0.05, 0.22, 0.02), paint(C.woodDark, 0.5), [0, 0.012, 0.02])
  const slab = group(mobile, [0, 0.035, 0]); slab.rotation.x = -0.14
  put(slab, box(0.37, 0.76, 0.032, 0.016), paint('#0c1719', 0.3), [0, 0.38, 0]); put(slab, flat(0.342, 0.703), lit(T.phoneScreen()), [0, 0.38, 0.0168], { shadow: false })
  const bars = [0.35, 0.6, 0.9, 1, 0.75, 0.5, 0.3].map((_, i) => put(slab, box(0.018, 0.075, 0.002, 0), new THREE.MeshBasicMaterial({ color: C.turmeric }), [-0.09 + i * 0.03, 0.475, 0.019], { shadow: false }))
  const old = group(talk, [-0.29, 0.785, 0.12], 0.42)
  const red = paint(C.kumkum, 0.28)
  const side = new THREE.Shape(); side.moveTo(-0.17, 0); side.lineTo(0.19, 0); side.quadraticCurveTo(0.2, 0.05, 0.14, 0.07); side.lineTo(0.0, 0.16); side.lineTo(-0.12, 0.165); side.quadraticCurveTo(-0.17, 0.1, -0.17, 0)
  const body = new THREE.ExtrudeGeometry(side, { depth: 0.3, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }); body.translate(0, 0, -0.15); body.rotateY(-Math.PI / 2)
  put(old, body, red)
  const dial = group(old, [0, 0.122, 0.082]); dial.rotation.x = Math.PI / 2 - 0.57
  put(dial, rod(0.088, 0.092, 0.014, 40), paint(C.white, 0.3)); put(dial, rod(0.034, 0.034, 0.02, 24), red, [0, 0.004, 0])
  for (let i = 0; i < 10; i++) { const a = 0.5 + i * 0.52; put(dial, rod(0.0125, 0.0125, 0.004, 14), paint('#27363a'), [Math.cos(a) * 0.063, 0.008, Math.sin(a) * 0.063], { shadow: false }) }
  const handset = group(old, [0, 0.205, -0.075])
  put(handset, new THREE.CapsuleGeometry(0.024, 0.24, 6, 14), red, [0, 0.022, 0], { r: [0, 0, Math.PI / 2] })
  for (const x of [-0.15, 0.15]) put(handset, rod(0.05, 0.042, 0.05, 24), red, [x, -0.006, 0])
  const rings = [0, 1, 2].map(() => put(talk, new THREE.TorusGeometry(0.3, 0.005, 8, 64), new THREE.MeshBasicMaterial({ color: C.turmeric, transparent: true, opacity: 0, depthWrite: false }), [0.14, 1.2, -0.24], { shadow: false }))

  // ---- websites: the desk
  const desk = group(room, [0.55, 0, -8.1])
  put(desk, box(2.7, 0.06, 1.05, 0.02), paint(C.wood, 0.5), [0, 0.76, 0]); for (const x of [-1.2, 1.2]) for (const z of [-0.42, 0.42]) put(desk, box(0.07, 0.74, 0.07, 0.01), paint(C.woodDark, 0.6), [x, 0.37, z]); put(desk, box(0.62, 0.42, 0.9, 0.02), paint(C.turmericDeep, 0.6), [0.88, 0.52, 0]); for (const y of [0.42, 0.61]) put(desk, box(0.16, 0.022, 0.02, 0.008), paint(C.woodDark), [0.88, y, 0.46]); under(desk, 0, 0, 3.6, 2)
  const laptop = group(desk, [-0.42, 0.79, 0.12], 0.1)
  put(laptop, box(0.86, 0.026, 0.58, 0.012), paint(C.steel, 0.35), [0, 0.013, 0]); put(laptop, flat(0.74, 0.26), paint('#24383c', 0.7), [0, 0.0265, -0.07], { r: [-Math.PI / 2, 0, 0], shadow: false }); put(laptop, flat(0.26, 0.15), paint('#aebcbc', 0.5), [0, 0.0265, 0.18], { r: [-Math.PI / 2, 0, 0], shadow: false })
  const lid = group(laptop, [0, 0.025, -0.28]); lid.rotation.x = -0.2
  put(lid, box(0.86, 0.57, 0.018, 0.009), paint(C.steel, 0.35), [0, 0.285, 0])
  const site = T.website(); site.repeat.set(1, 0.325); site.offset.y = 0.675
  put(lid, flat(0.81, 0.525), lit(site), [0, 0.288, 0.0095], { shadow: false })
  const monitor = group(desk, [0.52, 0.79, -0.22], -0.2)
  put(monitor, box(1.02, 0.62, 0.035, 0.012), paint('#13262a', 0.4), [0, 0.52, 0]); put(monitor, flat(0.97, 0.568), lit(T.dashboard()), [0, 0.52, 0.0185], { shadow: false }); put(monitor, box(0.07, 0.24, 0.05, 0.01), paint('#13262a', 0.4), [0, 0.12, -0.03]); put(monitor, box(0.34, 0.02, 0.22, 0.008), paint('#13262a', 0.4), [0, 0.01, 0])
  const tea = group(desk, [0.2, 0.79, 0.34]); put(tea, rod(0.038, 0.029, 0.095, 20), new THREE.MeshStandardMaterial({ color: '#dff0f0', roughness: 0.1, transparent: true, opacity: 0.35 }), [0, 0.048, 0]); put(tea, rod(0.034, 0.028, 0.07, 20), paint('#b8692e', 0.3), [0, 0.038, 0])
  const lamp = group(desk, [-1.08, 0.79, -0.12]); put(lamp, rod(0.1, 0.11, 0.03, 28), paint(C.kumkum, 0.4), [0, 0.015, 0]); between(lamp, V(0, 0.02, 0), V(-0.06, 0.4, 0), 0.011, paint('#e8c15a', 0.3)); between(lamp, V(-0.06, 0.4, 0), V(0.17, 0.66, 0.05), 0.011, paint('#e8c15a', 0.3)); put(lamp, new THREE.ConeGeometry(0.13, 0.17, 28, 1, true), paint(C.kumkum, 0.4, { side: THREE.DoubleSide }), [0.2, 0.62, 0.06], { r: [0, 0, 0.35] })
  const bulb = put(lamp, new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff1c9' }), [0.215, 0.575, 0.06], { shadow: false })
  const chair = group(room, [0.05, 0, -7.2], 2.8)
  put(chair, box(0.52, 0.07, 0.5, 0.03), paint(C.kumkum, 0.7), [0, 0.47, 0]); put(chair, box(0.5, 0.44, 0.05, 0.025), paint(C.kumkum, 0.7), [0, 0.84, -0.25], { r: [-0.12, 0, 0] }); for (const x of [-0.21, 0.21]) { put(chair, box(0.045, 0.45, 0.045, 0.01), paint(C.woodDark), [x, 0.225, 0.2]); put(chair, box(0.045, 0.85, 0.045, 0.01), paint(C.woodDark), [x, 0.425, -0.225]) }

  // ---- reels: a red backdrop, a camera and a light
  const film = group(room, [3.35, 0, -5.35], -Math.PI / 2)
  const paper = []; for (let i = 0; i <= 24; i++) { const t = i / 24; paper.push(t < 0.6 ? [2.65 - t * 3.6, -1.05] : (() => { const a = (t - 0.6) / 0.4; return [Math.max(0.012, 0.49 * (1 - a) ** 2.6 + 0.012), -1.05 + a ** 1.6 * 1.5] })()) }
  const roll = new THREE.PlaneGeometry(2.05, 1, 1, 24); for (let i = 0; i <= 24; i++) for (let j = 0; j < 2; j++) roll.attributes.position.setXYZ(i * 2 + j, (j - 0.5) * 2.05, paper[i][0], paper[i][1]); roll.computeVertexNormals()
  put(film, roll, paint(C.kumkum, 0.95, { side: THREE.DoubleSide })); put(film, rod(0.05, 0.05, 2.3), paint(C.white), [0, 2.67, -1.05], { r: [0, 0, Math.PI / 2] })
  const upright = group(film, [-0.42, 0, -0.42], 0.22)
  put(upright, box(0.62, 1.08, 0.05, 0.03), paint('#0c1719', 0.3), [0, 1.18, 0]); const reel = put(upright, flat(0.57, 1.013), lit(T.reel()), [0, 1.18, 0.0265], { shadow: false }); put(upright, box(0.06, 0.66, 0.05, 0.01), paint('#0c1719', 0.4), [0, 0.33, -0.01]); put(upright, box(0.5, 0.03, 0.36, 0.01), paint('#0c1719', 0.4), [0, 0.015, 0]); under(upright, 0, 0, 0.9, 0.7, 0.02)
  const tripod = group(film, [0.52, 0, 0.5], -2.62)
  const head = V(0, 1.12, 0); for (let i = 0; i < 3; i++) { const a = 0.5 + (i * Math.PI * 2) / 3; between(tripod, head, V(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36), 0.017, paint('#13262a', 0.4)) } under(tripod, 0, 0, 1.1, 1.1, 0.02, 0.5)
  put(tripod, rod(0.045, 0.045, 0.09), paint('#13262a', 0.4), [0, 1.16, 0])
  const cam = group(tripod, [0, 1.31, 0]); cam.rotation.x = 0.03
  put(cam, box(0.21, 0.21, 0.32, 0.025), paint('#1b3034', 0.45)); put(cam, rod(0.076, 0.076, 0.2, 28), paint('#0c1719', 0.35), [0, 0, 0.24], { r: [Math.PI / 2, 0, 0] }); put(cam, rod(0.081, 0.081, 0.022, 28), paint(C.turmeric, 0.4), [0, 0, 0.29], { r: [Math.PI / 2, 0, 0] }); put(cam, rod(0.06, 0.06, 0.004, 28), paint('#5fb9c4', 0.05), [0, 0, 0.341], { r: [Math.PI / 2, 0, 0], shadow: false }); put(cam, box(0.045, 0.05, 0.24, 0.02), paint('#0c1719', 0.4), [0, 0.18, 0]); for (const z of [-0.09, 0.09]) put(cam, box(0.03, 0.07, 0.03, 0.008), paint('#0c1719', 0.4), [0, 0.135, z]); put(cam, box(0.02, 0.12, 0.17, 0.006), paint('#0c1719', 0.4), [0.17, 0.06, -0.04], { r: [0, 0.5, 0] })
  const tally = put(cam, new THREE.SphereGeometry(0.013, 12, 10), new THREE.MeshBasicMaterial({ color: '#ff3b30' }), [0, 0.112, 0.145], { shadow: false })
  const soft = group(film, [0.98, 0, -0.75], -0.62); between(soft, V(0, 0, 0), V(0, 1.72, 0), 0.016, paint('#13262a', 0.4)); put(soft, rod(0.28, 0.28, 0.02, 3), paint('#13262a', 0.4), [0, 0.01, 0]); const hood = group(soft, [0, 1.75, 0.06]); hood.rotation.x = 0.2; put(hood, new THREE.CylinderGeometry(0.44, 0.1, 0.3, 4, 1, true), paint('#13262a', 0.6, { side: THREE.DoubleSide }), [0, 0, 0.02], { r: [Math.PI / 2, Math.PI / 4, 0] }); put(hood, flat(0.6, 0.6), new THREE.MeshBasicMaterial({ color: '#fff4d6' }), [0, 0, 0.165], { shadow: false })

  // ---- who it is for: ten little shops on a bench
  const street = group(room, [-3.98, 0, -6.3], Math.PI / 2)
  put(street, box(2.95, 0.05, 0.98, 0.02), paint(C.wood, 0.5), [0, 0.72, 0]); put(street, box(2.95, 0.36, 0.45, 0.015), paint(C.wood, 0.55), [0, 0.92, -0.26]); for (const x of [-1.32, 1.32]) put(street, box(0.08, 0.7, 0.86, 0.015), paint(C.woodDark, 0.6), [x, 0.35, 0]); under(street, 0, 0, 3.6, 1.7)
  const shops = SHOPS.map(([name, colour], i) => {
    const back = i < 5, col = i % 5, h = [0.33, 0.4, 0.3, 0.37, 0.34, 0.3, 0.36, 0.42, 0.31, 0.35][i]
    const s = group(street, [-1.14 + col * 0.57, back ? 1.1 : 0.745, back ? -0.26 : 0.22]); s.userData = { base: s.position.y, lift: 0, index: i }
    const walls = ['#fbf3df', '#dff1ee', '#fde3b0', '#f9ddd6'][i % 4]
    put(s, box(0.47, h, 0.33, 0.012), paint(walls, 0.85), [0, h / 2, 0]); put(s, box(0.5, 0.03, 0.36, 0.008), paint(colour, 0.7), [0, h + 0.012, 0])
    const glass = new THREE.MeshStandardMaterial({ color: '#39545a', emissive: '#ffc65a', emissiveIntensity: 0, roughness: 0.3 })
    put(s, box(0.13, 0.17, 0.012, 0), paint(C.woodDark), [-0.12, 0.088, 0.166], { shadow: false }); put(s, box(0.19, 0.12, 0.012, 0), glass, [0.085, 0.115, 0.166], { shadow: false })
    const awning = put(s, box(0.45, 0.014, 0.1, 0.004), paint(colour, 0.8), [0, 0.205, 0.205], { r: [0.45, 0, 0] })
    put(s, box(0.42, 0.095, 0.02, 0.004), paint(colour, 0.6), [0, h - 0.045, 0.172]); put(s, flat(0.4, 0.088), lit(T.sign(name, colour)), [0, h - 0.045, 0.1835], { shadow: false })
    awning.castShadow = false; s.userData.glass = glass
    s.traverse((m) => { m.userData.shop = i }); return s
  })
  const on = (i, g) => { g(shops[i], shops[i].children[1].position.y) }
  on(0, (s, y) => { put(s, box(0.12, 0.036, 0.036, 0.008), paint(C.kumkum), [0, y + 0.085, 0.05]); put(s, box(0.036, 0.12, 0.036, 0.008), paint(C.kumkum), [0, y + 0.085, 0.05]) })
  on(1, (s, y) => { put(s, rod(0.01, 0.01, 0.26), paint('#24383c', 0.3), [0, y + 0.06, 0], { r: [0, 0, Math.PI / 2] }); for (const x of [-0.1, 0.1]) put(s, rod(0.045, 0.045, 0.04, 20), paint('#24383c', 0.4), [x, y + 0.06, 0], { r: [0, 0, Math.PI / 2] }) })
  on(2, (s, y) => { put(s, new THREE.ConeGeometry(0.33, 0.2, 4), paint(C.kumkum, 0.8), [0, y + 0.1, 0], { r: [0, Math.PI / 4, 0], s: [1, 1, 0.72] }) })
  on(3, (s, y) => { put(s, rod(0.1, 0.07, 0.03, 24), paint(C.steel, 0.3), [0, y + 0.03, 0]); for (const x of [-0.035, 0.035]) put(s, new THREE.SphereGeometry(0.04, 16, 10), paint(C.white, 0.9), [x, y + 0.055, 0], { s: [1, 0.55, 1] }) })
  on(4, (s, y) => { put(s, rod(0.032, 0.032, 0.16, 16), paint(C.white), [0, y + 0.09, 0.04]); for (let k = 0; k < 3; k++) put(s, new THREE.TorusGeometry(0.033, 0.008, 6, 20), paint(k % 2 ? '#1d3f8f' : C.kumkum), [0, y + 0.045 + k * 0.045, 0.04], { r: [1.25, 0, 0] }) })
  on(5, (s, y) => { put(s, box(0.17, 0.012, 0.17, 0.003), paint('#1b3034'), [0, y + 0.085, 0], { r: [0, 0.6, 0] }); put(s, rod(0.05, 0.05, 0.05), paint('#1b3034'), [0, y + 0.055, 0]) })
  on(6, (s, y) => { [C.kumkum, C.turmeric, C.leaf].forEach((c, k) => put(s, box(0.26 - k * 0.03, 0.035, 0.14, 0.012), paint(c, 0.9), [0, y + 0.034 + k * 0.036, 0])) })
  on(7, (s, y) => { for (const [x, hh] of [[-0.12, 0.09], [0, 0.16], [0.12, 0.09]]) { put(s, rod(0.03, 0.034, hh, 16), paint('#fbf3df'), [x, y + hh / 2, 0]); put(s, new THREE.SphereGeometry(0.038, 16, 10, 0, 7, 0, Math.PI / 2), paint('#7a4b9a'), [x, y + hh, 0]) } })
  on(8, (s, y) => { put(s, box(0.16, 0.1, 0.07, 0.012), paint('#1b3034'), [0, y + 0.065, 0.02]); put(s, rod(0.034, 0.034, 0.05, 20), paint(C.steel, 0.3), [0, y + 0.062, 0.07], { r: [Math.PI / 2, 0, 0] }) })
  on(9, (s, y) => { for (const [x, c] of [[-0.09, C.turmeric], [0.02, C.leaf], [0.12, C.marigold]]) put(s, new THREE.SphereGeometry(0.05, 14, 10), paint(c, 0.9), [x, y + 0.05, 0.02], { s: [1, 1.15, 1] }) })

  // ---- things already built: posters on a board
  const pins = group(room, [W / 2 - 0.05, 1.72, -2.15], -Math.PI / 2)
  put(pins, box(3.0, 1.62, 0.05, 0.015), paint(C.woodDark, 0.6)); put(pins, box(2.86, 1.48, 0.03, 0), paint('#c08a52', 1), [0, 0, 0.018])
  ;[['Jarvis', 'Voice assistant', C.turmeric, C.ink, T.marks.voice, -0.91, 0.03, 0.035], ['Traceback', 'Web app', C.peacockDeep, '#ffffff', T.marks.trace, 0.01, -0.04, -0.02], ['Predictions', 'Machine learning', C.kumkum, '#ffffff', T.marks.learn, 0.92, 0.02, 0.025]].forEach(([n, l, bg, fg, mark, x, y, tilt]) => {
    const p = group(pins, [x, y, 0.045]); p.rotation.z = tilt; put(p, box(0.84, 1.14, 0.008, 0), paint(C.white)); put(p, flat(0.78, 1.0586), skin(T.poster(n, l, bg, fg, mark), { roughness: 0.6 }), [0, 0, 0.0055], { shadow: false }); put(p, new THREE.SphereGeometry(0.026, 14, 10), paint(C.leaf, 0.35), [0, 0.52, 0.02])
  })

  // ---- Sai
  const about = group(room, [3.0, 0, -D + 0.02])
  put(about, box(1.0, 1.0, 0.06, 0.012), paint('#e8c15a', 0.4), [0, 1.86, 0.03]); put(about, box(0.9, 0.9, 0.03, 0), paint(C.white), [0, 1.86, 0.052])
  put(about, flat(0.8, 0.8), lit(await T.picture('/hero.png', 800, 800, (g, img, w, h) => { g.fillStyle = C.turmeric; g.fillRect(0, 0, w, h); g.drawImage(img, w * 0.02, h * 0.06, w * 0.96, h * 0.96) }), { color: '#f4efe6' }), [0, 1.86, 0.069], { shadow: false })
  put(about, box(1.5, 0.045, 0.3, 0.012), paint(C.wood, 0.5), [0, 1.08, 0.16])
  let x = -0.68; for (const [w, h, c] of [[0.06, 0.26, C.kumkum], [0.045, 0.22, C.turmeric], [0.07, 0.28, C.leaf], [0.05, 0.24, C.white], [0.055, 0.21, '#1d3f8f'], [0.06, 0.25, C.marigold]]) { put(about, box(w, h, 0.19, 0.006), paint(c, 0.8), [x + w / 2, 1.103 + h / 2, 0.15]); x += w + 0.004 }
  const cap = group(about, [0.42, 1.1, 0.16], 0.5); put(cap, rod(0.1, 0.105, 0.07, 28), paint('#13262a'), [0, 0.035, 0]); put(cap, box(0.3, 0.014, 0.3, 0.004), paint('#13262a'), [0, 0.078, 0], { r: [0, 0.4, 0] }); between(cap, V(0, 0.088, 0), V(0.15, 0.088, 0.09), 0.005, paint(C.kumkum)); between(cap, V(0.15, 0.088, 0.09), V(0.16, 0.0, 0.1), 0.006, paint(C.kumkum))
  const plant = group(room, [-0.95 - 2.55, 0, -8.55]); put(plant, rod(0.19, 0.14, 0.32, 24), paint(C.kumkum, 0.8), [0, 0.16, 0]); for (let i = 0; i < 13; i++) { const m = put(plant, mango, greens[i % 3], [0, 0.32, 0], { s: [2.1, 2.5, 2.1] }); m.rotation.set(2.45 + (i % 3) * 0.2, (i / 13) * Math.PI * 2, 0, 'YXZ') }

  // ---------------------------------------------------------------- light
  const sky = new THREE.HemisphereLight('#fff6df', '#c98a52', 1.7); scene.add(sky)
  const sun = new THREE.DirectionalLight('#fff0cf', 3.1); sun.position.set(-4.2, 6.4, 6.6); sun.target.position.set(0.3, 1.1, 0); scene.add(sun, sun.target)
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4
  const over = new THREE.SpotLight('#ffe9c4', 0, 14, 1.2, 0.9, 1.1); over.position.set(0.2, 3.3, -3.4); over.target.position.set(0, 0, -5.4); scene.add(over, over.target)
  over.castShadow = true; over.shadow.mapSize.set(1536, 1536); over.shadow.bias = -0.0006; over.shadow.normalBias = 0.03; over.shadow.radius = 5
  const dusk = new THREE.PointLight('#ffb765', 0, 7, 1.4); dusk.position.set(-1.7, 1.9, -8.1); scene.add(dusk)
  const lampLight = new THREE.PointLight('#ffc873', 0, 5, 1.5); lampLight.position.set(-0.3, 1.32, -8.0); scene.add(lampLight)
  const key = new THREE.PointLight('#fff1d8', 0, 6, 1.3); key.position.set(2.0, 2.3, -3.6); scene.add(key)
  const near = new THREE.PointLight('#ffeccb', 0, 6, 1.3); near.position.set(-1.6, 2.4, -2.2); scene.add(near)

  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  const wallDay = new THREE.Color(C.turmeric), wallIn = new THREE.Color(C.peacockDeep)
  let picked = -1, shadowsAt = -9

  /** u: where the visitor is (0 = outside the door, 1 = first stop ...). t: seconds. still: no idle movement. */
  function update(u, t, still) {
    const open = ease(0.06, 0.55, u), inside = ease(0.35, 0.75, u), late = ease(4.4, 6.9, u)
    doors[0].rotation.y = -open * 1.75; doors[1].rotation.y = open * 1.75
    outside.visible = u < 1.02 || u > 98
    sun.intensity = 3.1 * (1 - inside); sun.castShadow = inside < 0.99
    sky.intensity = 1.7 - 0.35 * inside - 0.75 * late; sky.color.set('#fff6df').lerp(new THREE.Color('#cfe6ff'), inside * 0.35 + late * 0.4); sky.groundColor.set('#c98a52').lerp(new THREE.Color('#6b2a20'), inside)
    over.intensity = 42 * open * (1 - 0.62 * late); dusk.intensity = 7 * open * (1 - late); near.intensity = 9 * open * (1 - 0.6 * late); key.intensity = 13 * open * (1 - 0.35 * late)
    lampLight.intensity = 0.8 * open + 7 * late; bulb.material.color.set(late > 0.4 ? '#fff1c9' : '#d9cfae')
    night.opacity = late
    scene.background.copy(wallDay).lerp(wallIn, inside)
    const moving = open > 0 && open < 1
    if (moving || Math.abs(u - shadowsAt) > 0.6 || t < 1.5) { renderer.shadowMap.needsUpdate = true; shadowsAt = u }

    const s = still ? 0 : t
    blades.rotation.y = s * 3.2
    if (u < 1) leaves.forEach((m, i) => { m.rotation.x = still ? 0 : Math.sin(t * 1.3 + i * 0.55) * 0.07 })
    if (u > 0.4 && u < 2) {
      const ring = still ? 0 : (Math.sin(t * 2.1) > 0.2 ? 1 : 0)
      handset.rotation.z = Math.sin(t * 46) * 0.035 * ring; handset.position.y = 0.205 + Math.abs(Math.sin(t * 46)) * 0.004 * ring
      bars.forEach((b, i) => { b.scale.y = still ? [0.4, 0.9, 1.6, 2, 1.4, 0.8, 0.4][i] : 0.35 + Math.abs(Math.sin(t * (3.1 + i * 0.7) + i)) * 1.9 })
      rings.forEach((r, i) => { const k = still ? (i + 1) / 4 : (t * 0.42 + i / 3) % 1; r.scale.setScalar(0.9 + k * 1.5); r.material.opacity = (1 - k) * 0.75 })
    }
    if (u > 1.2 && u < 3) { const k = still ? 0 : (Math.sin(t * 0.35 - 1.2) + 1) / 2; site.offset.y = 0.675 * (1 - k * k * (3 - 2 * k)) }
    tally.visible = still || t % 1.4 < 0.9
    for (const sh of shops) { const d = sh.userData, goal = d.index === picked ? 1 : 0; d.lift += (goal - d.lift) * (still ? 1 : 0.14); sh.position.y = d.base + d.lift * 0.07; d.glass.emissiveIntensity = 0.25 + late * 1.1 + d.lift * 2.6 }
  }
  return { scene, update, shops, pick: (i) => { picked = i } }
}

/** Where the camera stands at each stop. side: which half of the screen the thing itself takes. */
export const STOPS = [
  { at: V(0, 3.1, 8.9), look: V(0, 1.16, 0), fov: 36.5, side: 1 },
  { at: V(-1.2, 1.4, -2.45), look: V(-3.75, 1.05, -2.78), fov: 37, side: 1, via: [[V(0, 1.6, 2), V(0, 1.42, -3)], [V(0.15, 1.52, -0.9), V(-1.3, 1.25, -3.6)]] },
  { at: V(0.75, 1.62, -4.75), look: V(0.5, 1.16, -8.2), fov: 38, side: -1, phone: 1.1 },
  { at: V(0.35, 1.46, -4.95), look: V(3.2, 1.2, -5.4), fov: 46, side: 1 },
  { at: V(0.05, 2.0, -6.05), look: V(-3.98, 1.03, -6.3), fov: 47, side: -0.94, phone: 1.12 },
  { at: V(0.05, 1.72, -2.3), look: V(4.45, 1.62, -2.15), fov: 42, side: 1, phone: 1.25 },
  { at: V(2.2, 1.6, -6.35), look: V(2.98, 1.6, -9), fov: 42, side: -1 },
  { at: V(3.7, 2.85, -0.6), look: V(-0.75, 0.66, -6.1), fov: 47, side: 0.5 },
]
