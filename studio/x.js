import * as THREE from 'three'
import { C, V, ease, glass, glow, group, metal, mix, plate, put } from './kit.js'

/** One arm: a soft-edged bar along x, from one rounded end to the other, smooth all the way round. */
function bar(from, to, half, deep) {
  const rings = 110, around = 72, at = [], index = [], round = (v) => Math.sign(v) * Math.abs(v) ** 0.62
  for (let i = 0; i <= rings; i++) {
    const k = i / rings, e = (1 - Math.cos(k * Math.PI)) / 2, x = from + (to - from) * e
    const inner = Math.min(1, (x - from) / (half * 0.55)), outer = Math.min(1, (to - x) / half)
    const size = Math.max(0.0001, (1 - (1 - inner) ** 2.4) ** (1 / 2.4) * (1 - (1 - outer) ** 2) ** 0.5)
    for (let j = 0; j < around; j++) { const a = (j / around) * Math.PI * 2; at.push(x, round(Math.cos(a)) * half * size, round(Math.sin(a)) * deep * size) }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < around; j++) { const a = i * around + j, b = i * around + ((j + 1) % around), c = a + around, d = b + around; index.push(a, b, c, b, d, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); return g
}

/** The X of the saiiiXverse logo: four rounded arms of ruby glass around a white star. */
export function buildX(lite) {
  const g = new THREE.Group(), body = group(g), arms = []
  const r0 = 0.46, long = 2.6, half = 0.33
  const arm = bar(r0, long, half, 0.3), ruby = glass('#d81f3f', lite, { emissive: '#6d0618', emissiveIntensity: 0.5 })
  const inside = new THREE.CapsuleGeometry(0.028, long - r0 - half * 1.5, 6, 14); inside.rotateZ(Math.PI / 2); inside.translate((long + r0) / 2 - 0.02, 0, 0)
  const wire = glow('#ff5a5f', 3.2)
  for (let i = 0; i < 4; i++) {
    const hold = group(body); hold.rotation.z = Math.PI / 4 + i * Math.PI / 2
    const part = group(hold); put(part, arm, ruby); put(part, inside, wire); arms.push(part)
  }
  // the star in the middle
  const star = new THREE.Shape(), q = 0.4, k = 0.085
  star.moveTo(0, q); for (const [x, y, cx, cy] of [[q, 0, k, k], [0, -q, k, -k], [-q, 0, -k, -k], [0, q, -k, k]]) star.quadraticCurveTo(cx, cy, x, y)
  const spark = put(body, plate(star, 0.05, 0.004, 1), glow('#fff4ec', 2.6, { transparent: true }))
  // the orbit from the logo
  const ring = group(g); ring.rotation.set(1.22, 0.2, 0)
  const gold = metal(C.champagne, 0.16)
  put(ring, new THREE.TorusGeometry(3.05, 0.016, 12, 220, Math.PI * 1.72), gold)
  const bead = put(ring, new THREE.SphereGeometry(0.085, 28, 20), metal(C.champagne, 0.1))
  const lamp = new THREE.PointLight('#ff8f86', 5, 9, 1.8); lamp.position.z = 0.1; body.add(lamp)

  /** open: 0 closed, 1 arms far apart. power: how strongly it is lit. */
  function pose(open, t, power = 1, past = 0) {
    spark.material.opacity = 1 - past; spark.visible = past < 1
    arms.forEach((p, i) => { p.position.x = open * 3.4; p.position.z = Math.sin(i * 2.1 + 1) * open * 1.6; p.rotation.x = open * (1.1 + i * 0.25); p.rotation.y = -open * 0.5 })
    spark.scale.setScalar(1 + open * 0.9 + Math.sin(t * 1.7) * 0.03); spark.rotation.z = open * 1.2
    ring.scale.setScalar(1 + open * 1.4); ring.rotation.z = t * 0.12 + open * 1.5
    const w = t * 0.35; bead.position.set(Math.cos(w) * 3.05, Math.sin(w) * 3.05, 0)
    wire.color.set('#ff5a5f').multiplyScalar(3.2 * power); spark.material.color.set('#fff4ec').multiplyScalar(mix(0.2, 2.6, power))
    lamp.intensity = 5 * power + open * 6
  }
  pose(0, 0); return { group: g, body, pose }
}
