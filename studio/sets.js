import * as THREE from 'three'
import { C, V, clamp, ease, glass, gloss, glow, group, metal, mix, plate, put, rounded, screen, settle } from './kit.js'
import * as S from './screens.js'

// Every set is built around the middle of the stage. pose(p, t): p is -1 when it is still far, 0 when the visitor stands
// in front of it, 1 when it has gone; t is time in seconds.
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3()
const place = (mesh, i, x, y, z, rx, ry, rz, sx, sy, sz) => { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Z.set(sx, sy, sz)); mesh.setMatrixAt(i, M) }

// ---------------------------------------------------------------- the phone and the voice around it
export function phone(lite) {
  const g = new THREE.Group(), body = group(g)
  const w = 2.16, h = 4.5, r = 0.34
  put(body, plate(rounded(w, h, r), 0.25, 0.045, 7), metal('#b9a78f', 0.27))
  put(body, plate(rounded(w - 0.05, h - 0.05, r - 0.02), 0.262, 0.02, 4), gloss('#050406', 0.05))
  const face = S.canvas(720, 1500, (c, a, b) => S.call(c, a, b, 0), { words: true, telugu: true })
  const lit = put(body, screen(w - 0.15, h - 0.15, r - 0.07), new THREE.MeshBasicMaterial({ map: face, toneMapped: false }), [0, 0, 0.1325])
  const cover = put(body, screen(w - 0.06, h - 0.06, r - 0.03), new THREE.MeshPhysicalMaterial({ color: '#000', metalness: 0, roughness: 0.02, transparent: true, opacity: 0.13, clearcoat: 1, envMapIntensity: 1 }), [0, 0, 0.136])
  cover.renderOrder = 2
  for (const [y, l] of [[0.9, 0.62], [0.05, 0.36], [-0.42, 0.36]]) put(body, new THREE.CapsuleGeometry(0.026, l, 4, 10), metal('#b9a78f', 0.3), [y > 0.5 ? w / 2 + 0.008 : -w / 2 - 0.008, y > 0.5 ? 0.7 : y + 0.6, 0])
  // the back, seen while it turns
  put(body, plate(rounded(0.95, 1, 0.24), 0.08, 0.03, 4), gloss('#0c0a0d', 0.08), [-0.48, 1.6, -0.15])
  for (const [x, y] of [[-0.68, 1.82], [-0.68, 1.38], [-0.27, 1.6]]) { const l = put(body, new THREE.CylinderGeometry(0.17, 0.17, 0.09, 36), metal('#8f8170', 0.2), [x, y, -0.19]); l.rotation.x = Math.PI / 2; const f = put(body, new THREE.CircleGeometry(0.135, 32), gloss('#07060c', 0.02, { iridescence: 1 }), [x, y, -0.2352]); f.rotation.y = Math.PI }

  const n = lite ? 84 : 132, bars = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.021, 1, 5, 10), metal(C.champagne, 0.2), n), ring = group(g, [0, 0, -0.9])
  bars.frustumCulled = false; ring.add(bars)
  const inner = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.014, 1, 4, 8), glow('#ff4a52', 2.1), n); inner.frustumCulled = false; ring.add(inner)
  let drawn = -1
  function pose(p, t) {
    const k = settle(-0.66, 0, p), l = ease(0, 0.6, p)
    body.position.set(mix(1.4, 0, k), mix(-3.6, 0, k) + l * 5.6 + Math.sin(t * 0.9) * 0.05, mix(-15, 0, k) + l * 2)
    body.rotation.set(mix(0.7, 0.03, k) - l * 1.1, mix(-5.2, -0.42, k) + Math.sin(t * 0.5) * 0.07 + l * 0.8, mix(0.5, 0.06, k))
    ring.scale.setScalar(mix(0.2, 1, settle(-0.45, 0.02, p)) * (1 + l * 1.7)); ring.rotation.set(-0.12, -0.3, t * 0.05 + p * 1.4)
    const talk = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, v = Math.abs(Math.sin(t * 3.4 + i * 0.61) * Math.sin(t * 1.3 + i * 0.17) + 0.35 * Math.sin(t * 6.1 + i * 1.9)) * talk
      const len = 0.09 + v * 0.95, r0 = 2.72 + len / 2
      place(bars, i, Math.cos(a) * r0, Math.sin(a) * r0, 0, 0, 0, a - Math.PI / 2, 1, len, 1)
      const m = 0.05 + v * 0.42; place(inner, i, Math.cos(a) * (2.56 - m / 2), Math.sin(a) * (2.56 - m / 2), 0, 0, 0, a - Math.PI / 2, 1, m, 1)
    }
    bars.instanceMatrix.needsUpdate = inner.instanceMatrix.needsUpdate = true
    if (Math.abs(t - drawn) > 0.07) { drawn = t; face.again((c, a, b) => S.call(c, a, b, t)) }
  }
  return { group: g, pose }
}

// ---------------------------------------------------------------- the laptop
export function laptop(lite) {
  const g = new THREE.Group(), all = group(g), silver = metal('#a39b96', 0.3), w = 4.5, d = 3.0, hi = 2.86
  const base = put(all, plate(rounded(w, d, 0.2), 0.13, 0.05, 6), silver); base.rotation.x = -Math.PI / 2
  const well = put(all, plate(rounded(w * 0.86, d * 0.44, 0.06), 0.02, 0.008, 2), gloss('#0b090b', 0.5), [0, 0.06, -0.42]); well.rotation.x = -Math.PI / 2
  const pad = put(all, plate(rounded(1.6, 0.92, 0.07), 0.012, 0.005, 2), metal('#8f8783', 0.36), [0, 0.063, 0.88]); pad.rotation.x = -Math.PI / 2
  const keys = new THREE.InstancedMesh(plate(rounded(0.232, 0.205, 0.035), 0.03, 0.01, 2).rotateX(-Math.PI / 2), gloss('#141114', 0.42, { clearcoat: 0.3 }), 70)
  let n = 0; for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { const space = r === 4 && c > 3 && c < 10; if (space && c > 4) continue; place(keys, n++, space ? 0.0 : (c - 6.5) * 0.268, 0.068, -0.94 + r * 0.245, 0, 0, 0, space ? 6.6 : 1, 1, 1) }
  keys.count = n; all.add(keys)
  put(all, new THREE.CylinderGeometry(0.06, 0.06, w * 0.8, 24), metal('#4a4543', 0.4), [0, 0.08, -d / 2 + 0.06]).rotation.z = Math.PI / 2
  const hinge = group(all, [0, 0.128, -d / 2 + 0.05]), lid = group(hinge, [0, hi / 2, 0])
  put(lid, plate(rounded(w, hi, 0.18), 0.07, 0.03, 5), silver); put(lid, plate(rounded(w - 0.05, hi - 0.05, 0.16), 0.078, 0.01, 3), gloss('#060507', 0.06), [0, 0, 0.002])
  const map = S.site(); map.repeat.y = S.SITE
  put(lid, screen(w - 0.2, hi - 0.24, 0.07), new THREE.MeshBasicMaterial({ map, toneMapped: false, color: '#ded8d2' }), [0, 0.03, 0.044])
  put(lid, screen(w - 0.05, hi - 0.05, 0.15), new THREE.MeshPhysicalMaterial({ color: '#000', roughness: 0.03, transparent: true, opacity: 0.1, clearcoat: 1, envMapIntensity: 1.3 }), [0, 0, 0.047]).renderOrder = 2
  function pose(p, t) {
    const k = settle(-0.75, -0.12, p), open = ease(-0.5, -0.02, p), l = ease(0.02, 0.55, p)
    all.position.set(0, mix(-5.5, -1.12, k) - l * 0.35, mix(-3, 0, k) + l * 7.4)
    all.rotation.set(mix(0.95, 0.24, ease(-0.6, 0, p)) - l * 0.2, mix(-1.5, -0.32, settle(-0.75, 0, p)) * (1 - l) + Math.sin(t * 0.4) * 0.05 * (1 - l), 0)
    hinge.rotation.x = mix(Math.PI / 2 - 0.012, -0.3, open) + l * 0.12
    const s = (Math.sin(t * 0.4 - 1.4) + 1) / 2; map.offset.y = (1 - S.SITE) * (1 - s * s * (3 - 2 * s) * (1 - l))
  }
  return { group: g, pose }
}

// ---------------------------------------------------------------- the cinema lens
export function lens(lite) {
  const g = new THREE.Group(), all = group(g), barrel = group(all), black = metal('#1c191c', 0.36), gold = metal(C.champagne, 0.18)
  const turned = (points, m, steps = 96) => { const q = new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), steps); q.rotateX(Math.PI / 2); return put(barrel, q, m) }
  turned([[0.6, -2.3], [1.16, -2.3], [1.2, -2.26], [1.2, -1.9], [1.34, -1.84], [1.36, -1.8], [1.36, -1.06], [1.42, -1.0], [1.42, -0.98]], black)
  turned([[1.42, -0.26], [1.44, -0.2], [1.44, 0.12], [1.56, 0.2], [1.62, 0.26], [1.64, 0.3], [1.64, 0.94], [1.61, 1.0], [1.56, 1.02], [1.36, 1.02], [1.32, 0.98]], black)
  // stepped inside, so no light bounces
  const steps = []; for (let i = 0; i < 9; i++) { const r = 1.32 - i * 0.05, z = 0.98 - i * 0.105; steps.push([r, z], [r, z - 0.085], [r - 0.012, z - 0.105]) } turned(steps, metal('#0b090b', 0.5, { side: THREE.DoubleSide }))
  const rings = [[-0.98, -0.3, 96], [-1.78, -1.1, 84]].map(([a, b, n], k) => {
    const hold = group(barrel), long = b - a, r = k ? 1.36 : 1.42, teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, long - 0.06), metal('#262226', 0.34), n)
    for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2; place(teeth, i, Math.cos(q) * (r + 0.02), Math.sin(q) * (r + 0.02), (a + b) / 2, 0, 0, q, 1, 1, 1) }
    hold.add(teeth); const m = new THREE.CylinderGeometry(r, r, long, 96, 1, true); m.rotateX(Math.PI / 2); put(hold, m, metal('#151215', 0.4), [0, 0, (a + b) / 2]); return hold
  })
  for (const [r, z, m, q] of [[1.45, -0.24, glow('#ff2f49', 1.7), 0.012], [1.645, 0.62, gold, 0.013], [1.42, -1.02, gold, 0.012], [1.33, 1.0, gold, 0.014]]) put(barrel, new THREE.TorusGeometry(r, q, 12, 160), m, [0, 0, z])
  const writing = put(barrel, new THREE.RingGeometry(1.34, 1.57, 120), new THREE.MeshBasicMaterial({ map: S.engraving(), transparent: true }), [0, 0, 1.026])
  { const q = writing.geometry, a = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < a.count; i++) uv.setXY(i, a.getX(i) / 3.2 + 0.5, a.getY(i) / 3.2 + 0.5) }
  const seen = put(barrel, new THREE.CircleGeometry(0.95, 64), new THREE.MeshBasicMaterial({ map: S.lights(), color: '#ffffff' }), [0, 0, -0.4])
  const iris = new THREE.ShaderMaterial({
    transparent: true, uniforms: { open: { value: 0.1 } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform float open;
      void main(){ const float N = 11.; float turn = open * 1.1; int blade = -1; float past = 0., along = 0.;
        for (int i = 0; i < 11; i++) { float a = (float(i) / N) * 6.28318 + turn, b = (float(i + 1) / N) * 6.28318 + turn; vec2 n = vec2(cos(a), sin(a)), m = vec2(cos(b), sin(b)); float d = dot(p, n) - open; if (d > 0. && dot(p, m) - open <= 0.) { blade = i; past = d; along = dot(p, vec2(-n.y, n.x)); } }
        if (blade < 0) discard;
        float edge = smoothstep(.018, .0, past), shade = .035 + .05 * abs(sin(float(blade) * 1.7 + 1.)) + .06 * smoothstep(-.9, .9, along) * smoothstep(1., .1, length(p));
        gl_FragColor = vec4(vec3(1., .93, .88) * shade + edge * vec3(.42, .3, .24), 1.); }`,
  })
  put(barrel, new THREE.CircleGeometry(0.93, 96), iris, [0, 0, 0.02])
  const cap = (r, wide, z, m) => { const a = Math.asin(wide / r), q = new THREE.SphereGeometry(r, 72, 28, 0, Math.PI * 2, 0, a); q.rotateX(Math.PI / 2); q.translate(0, 0, z - r * Math.cos(a)); const k = put(barrel, q, m); k.renderOrder = 3; return k }
  const coat = (tint, power) => new THREE.MeshPhysicalMaterial({ color: tint, metalness: 0.2, roughness: 0.01, transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [260, 420], envMapIntensity: power, depthWrite: false })
  cap(1.7, 0.92, 0.28, coat('#5a2a88', 1.4)); cap(2.3, 1.3, 0.86, coat('#b01c50', 1.7))
  function pose(p, t) {
    const k = settle(-0.62, 0, p), l = ease(0.03, 0.56, p)
    all.position.set(mix(-1, 0, k) * (1 - l), mix(1.5, 0, k), mix(-17, 0, k) + l * 9.6)
    all.rotation.set(mix(-0.6, 0.12, k) * (1 - l), mix(2.6, 0.62, k) * (1 - l) + Math.sin(t * 0.45) * 0.06 * (1 - l), 0)
    rings[0].rotation.z = p * 4 + Math.sin(t * 0.5) * 0.4; rings[1].rotation.z = -p * 3
    iris.uniforms.open.value = mix(0.06, 0.56 + Math.sin(t * 0.7) * 0.13, ease(-0.35, 0.05, p)) + l * 0.5
    seen.rotation.z = t * 0.04; seen.material.color.setScalar(mix(0.5, 2, ease(-0.4, 0, p)))
  }
  return { group: g, pose }
}

// ---------------------------------------------------------------- ten businesses, ten pieces of glass
export function businesses(lite) {
  const g = new THREE.Group(), wheel = group(g), tiles = [], n = S.ICONS.length, far = 3.05
  const slab = plate(rounded(1.34, 1.74, 0.2), 0.16, 0.05, 6), edge = metal(C.champagne, 0.2), line = plate(rounded(1.36, 1.76, 0.21), 0.05, 0.02, 3)
  S.ICONS.forEach((name, i) => {
    const hold = group(wheel), tile = group(hold); hold.rotation.y = (i / n) * Math.PI * 2; tile.position.z = far
    const face = gloss('#1d070d', 0.1, { envMapIntensity: 0.8 }); put(tile, slab, face); put(tile, line, edge)
    const mark = new THREE.MeshBasicMaterial({ map: S.icon(name), transparent: true, color: C.champagne, depthWrite: false })
    put(tile, new THREE.PlaneGeometry(0.98, 0.98), mark, [0, 0, 0.0835]); put(tile, new THREE.PlaneGeometry(0.98, 0.98), mark, [0, 0, -0.0835]).rotation.y = Math.PI
    tile.traverse((m) => { m.userData.shop = i }); tiles.push({ tile, face, mark, on: 0 })
  })
  const heart = put(g, new THREE.SphereGeometry(0.5, 48, 32), glass('#d81f3f', lite, { emissive: '#7d0a1e', emissiveIntensity: 1 })); put(g, new THREE.SphereGeometry(0.17, 24, 16), glow('#ff8a7e', 3))
  const floor = put(g, new THREE.TorusGeometry(far, 0.012, 10, 200), edge, [0, -1.12, 0]); floor.rotation.x = Math.PI / 2
  let picked = -1, at = 0, idle = 0, last = 0
  const dark = new THREE.Color('#1d070d'), red = new THREE.Color('#8d1029'), dim = new THREE.Color(C.champagne).multiplyScalar(0.75), bright = new THREE.Color('#fff3e6').multiplyScalar(1.5)
  function pose(p, t, still) {
    const dt = clamp(t - last, 0, 0.1); last = t
    const k = settle(-0.62, 0, p), l = ease(0.03, 0.6, p)
    if (picked < 0) idle += dt * 0.16
    const goal = picked < 0 ? -idle : -(picked / n) * Math.PI * 2, turn = Math.atan2(Math.sin(goal - at), Math.cos(goal - at)); at += still ? turn : turn * (1 - Math.exp(-dt * 4.5))
    wheel.rotation.y = at + (1 - k) * 4.5 + l * 2.2
    g.position.set(0, mix(-3, 0.05, k), mix(-14, -2.1, k)); g.rotation.set(mix(0.9, 0.2, k), -0.12, 0)
    tiles.forEach((o, i) => { const goal = i === picked ? 1 : 0; o.on += (goal - o.on) * (still ? 1 : 1 - Math.exp(-dt * 6)); o.tile.position.set(0, o.on * 0.22 + Math.sin(t * 0.8 + i) * 0.03, far + o.on * 0.9 + l * 6); o.face.color.copy(dark).lerp(red, o.on); o.mark.color.copy(dim).lerp(bright, o.on) })
    heart.rotation.y = t * 0.3
  }
  return { group: g, pose, tiles: tiles.map((o) => o.tile), pick: (i) => { picked = i } }
}

// ---------------------------------------------------------------- three things already built
export function built(lite) {
  const g = new THREE.Group(), gold = metal(C.champagne, 0.18), ruby = glass('#d81f3f', lite, { emissive: '#7d0a1e', emissiveIntensity: 0.8 }), apart = 3.15, sets = []
  const stand = (x) => { const s = group(g, [x, 0, 0]); const base = put(s, new THREE.CylinderGeometry(0.98, 1.02, 0.16, 96), gloss('#0f0c0f', 0.16), [0, -1.42, 0]); put(s, new THREE.TorusGeometry(0.985, 0.012, 10, 128), gold, [0, -1.345, 0]).rotation.x = Math.PI / 2; const top = group(s); sets.push(s); void base; return top }
  // Jarvis: a voice made of points
  const orb = stand(-apart), n = lite ? 1500 : 3200, dots = new THREE.BufferGeometry(), at = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; at.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3) } dots.setAttribute('position', new THREE.BufferAttribute(at, 3))
  const voice = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, dpr: { value: 1 } },
    vertexShader: `uniform float t, dpr; varying float k; void main(){ vec3 q = position; float w = sin(q.x * 5. + t * 2.1) * sin(q.y * 6. - t * 1.6) * sin(q.z * 5. + t * 1.3); k = .5 + .5 * w; vec4 m = modelViewMatrix * vec4(q * (.86 + w * .2), 1.); gl_Position = projectionMatrix * m; gl_PointSize = dpr * (12. + 20. * k) / -m.z; }`,
    fragmentShader: 'varying float k; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(mix(vec3(.75, .07, .16), vec3(1.5, 1.05, .8), k * k) * 1.25, smoothstep(.5, .1, d)); }',
  })
  const cloud = new THREE.Points(dots, voice); orb.add(cloud); put(orb, new THREE.SphereGeometry(0.4, 48, 32), ruby); put(orb, new THREE.SphereGeometry(0.12, 24, 16), glow('#ffb09f', 3))
  // Traceback: one path from start to finish
  const path = stand(0), line = new THREE.CatmullRomCurve3([V(-0.85, -0.85, 0.2), V(-0.2, -0.75, -0.5), V(0.75, -0.35, 0), V(0.1, 0.02, 0.55), V(-0.75, 0.3, 0), V(0, 0.62, -0.4), V(0.75, 0.95, 0.1)])
  put(path, new THREE.TubeGeometry(line, 200, 0.045, 14), gold); const beads = [0, 1 / 3, 2 / 3, 1].map((k) => put(path, new THREE.SphereGeometry(0.17, 36, 26), ruby, line.getPoint(k).toArray())); const runner = put(path, new THREE.SphereGeometry(0.085, 24, 16), glow('#fff0e4', 3))
  // Intelligent systems: a small network
  const net = stand(apart), nodes = [], cols = [3, 4, 4, 2]; cols.forEach((c, x) => { for (let i = 0; i < c; i++) nodes.push([x, V(-0.95 + x * 0.63, (i - (c - 1) / 2) * 0.52, Math.sin(i * 2 + x) * 0.32)]) })
  const joins = []; for (const [a, p] of nodes) for (const [b, q] of nodes) if (b === a + 1) joins.push([p, q])
  const wires = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0075, 0.0075, 1, 6), gold, joins.length); joins.forEach(([p, q], i) => { const d = q.clone().sub(p); M.compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, d.length(), 1)); wires.setMatrixAt(i, M) }); net.add(wires)
  nodes.forEach(([x, p]) => put(net, new THREE.SphereGeometry(0.105, 30, 22), x === 3 ? ruby : gold, p.toArray())); const sparks = joins.filter((_, i) => i % 4 === 0).map((j) => [j, put(net, new THREE.SphereGeometry(0.03, 12, 8), glow('#ff7a6c', 3))])
  function pose(p, t) {
    const l = ease(0.05, 0.6, p)
    sets.forEach((s, i) => { const k = settle(-0.68 + i * 0.09, -0.04 + i * 0.02, p); s.position.y = mix(-6.5, 0, k) + l * (5 + i); s.position.z = mix(-5, 0, k); s.rotation.set(0.1, mix(2.5, 0, k) + l, 0) })
    voice.uniforms.t.value = t; cloud.rotation.y = t * 0.25; path.rotation.y = t * 0.3; net.rotation.y = Math.sin(t * 0.35) * 0.55
    line.getPoint((t * 0.16) % 1, runner.position); sparks.forEach(([[a, b], m], i) => m.position.lerpVectors(a, b, (t * 0.5 + i * 0.27) % 1)); void beads
  }
  return { group: g, pose, voice, sets }
}

// ---------------------------------------------------------------- Sai
export function portrait(groups) {
  // the photo is only seen near the end of the page, so the stage does not wait for it
  const g = new THREE.Group(), map = S.picture('/hero.webp')
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: map }, on: { value: 0 }, sweep: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D map; uniform float on, sweep;
      void main(){ vec4 c = texture2D(map, v); float a = c.a; vec3 q = c.rgb;
        float g = dot(q, vec3(.3, .59, .11)); q = mix(vec3(g), q, .88); q = pow(q, vec3(1.2)) * vec3(1.04, .985, .94);
        float light = mix(.55, 1.12, smoothstep(.95, .1, v.x)) * mix(.2, 1., smoothstep(.0, .42, v.y));
        float right = 0., left = 0.; for (int i = 1; i < 5; i++) { float o = float(i) * .0024; right += 1. - texture2D(map, v + vec2(o, o * .4)).a; left += 1. - texture2D(map, v + vec2(-o, o * .4)).a; } right = right / 4. * a; left = left / 4. * a;
        vec3 rim = (right * vec3(.62, .05, .09) + left * vec3(.4, .3, .2)) * smoothstep(.0, .5, v.y) * (.3 + g);
        float s = smoothstep(.22, .0, abs(v.x - v.y * .25 - sweep));
        float top = 1. - smoothstep(.945, .998, v.y + .012 * sin(v.x * 60.)); // the photo ends just above the hair: let it melt into the dark
        gl_FragColor = vec4((q * light * 1.02 + rim + q * s * .7) * mix(.25, 1., top), a * on * smoothstep(.0, .1, v.y) * top); }`,
  })
  const him = put(g, new THREE.PlaneGeometry(4.7, 4.7), m, [0, -0.55, 0])

  // Every skill is a small bar of glass on a belt around him. The chosen kind comes forward and lights up.
  const belt = group(g), pills = [], edge = metal(C.champagne, 0.22), all = groups.flat().length
  const dark = new THREE.Color('#170a0f'), red = new THREE.Color('#a5122f'), dim = new THREE.Color('#d8c8b4').multiplyScalar(0.62), bright = new THREE.Color('#fffaf4').multiplyScalar(1.25)
  const place = (j, n) => { const rows = Math.max(3, Math.ceil(n / 2)), row = Math.floor(j / 2), y = 1.5 + (rows - 3) * 0.6 - row * (rows > 3 ? 0.74 : 0.82); return [(j % 2 ? 1 : -1) * (2.12 - Math.max(0, y - 0.1) ** 2 * 0.13), y] } // left and right of his head
  const total = groups.flat().reduce((n, t) => n + t.length + 4.4, 0); let along = 0
  groups.forEach((names, k) => names.forEach((name, j) => {
    const t = S.label(name), w = 0.4 * t.wide, hold = group(belt), share = (name.length + 4.4) / total
    const face = gloss('#170a0f', 0.09), text = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
    put(hold, plate(rounded(w, 0.46, 0.225), 0.15, 0.055, 6), face); put(hold, plate(rounded(w + 0.025, 0.485, 0.238), 0.035, 0.012, 3), edge)
    put(hold, new THREE.PlaneGeometry(w, 0.4), text, [0, 0, 0.078]); put(hold, new THREE.PlaneGeometry(w, 0.4), text, [0, 0, -0.078]).rotation.y = Math.PI
    pills.push({ hold, face, text, k, spot: place(j, names.length), angle: (along + share / 2) * Math.PI * 2, on: 0, quick: 3.2 + (j % 4) * 0.55, n: pills.length }); along += share
  }))
  let chosen = 0, last = 0
  const goal = new THREE.Vector3()
  function pose(p, t, still) {
    const dt = clamp(t - last, 0, 0.1); last = t
    const k = settle(-0.6, 0, p), l = ease(0.05, 0.55, p)
    g.position.set(0, 0, mix(-7, 0, k) + l * 2); g.rotation.y = mix(0.7, 0, k) + Math.sin(t * 0.35) * 0.03
    m.uniforms.on.value = ease(-0.45, -0.05, p) * (1 - ease(0.1, 0.5, p)); m.uniforms.sweep.value = mix(-0.6, 1.9, ease(-0.4, 0.12, p)); him.position.y = -0.55 - l * 0.4
    for (const o of pills) {
      const want = o.k === chosen ? 1 : 0; o.on += (want - o.on) * (still || dt > 0.09 ? 1 : 1 - Math.exp(-dt * o.quick))
      const e = o.on * o.on * (3 - 2 * o.on), a = o.angle + t * 0.1 + (1 - k) * 3 + l * 2, r = 2.95 + l * 3, s = settle(-0.5 + (o.n / all) * 0.35, 0.02, p)
      goal.set(Math.sin(a) * r, -1.12 - Math.cos(a) * 0.42 + Math.sin(a) * 0.16, Math.cos(a) * r * 0.62)
      const lift = Math.sin(e * Math.PI) * 0.8 // around him, not through him
      o.hold.position.set(mix(goal.x, o.spot[0], e) + Math.sign(o.spot[0]) * lift * 0.6, mix(goal.y, o.spot[1] + Math.sin(t * 0.9 + o.n) * 0.05, e), mix(goal.z, 0.75, e) + lift)
      o.hold.rotation.set(mix(0.06, 0, e), mix(Math.atan2(Math.sin(a), Math.cos(a)), -Math.sign(o.spot[0]) * 0.2, e) + Math.sin(e * Math.PI) * 1.2, mix(-0.05, Math.sin(t * 0.7 + o.n) * 0.03, e))
      o.hold.scale.setScalar(Math.max(0.001, mix(0.62, 1.12, e) * s * (1 - l * 0.6)))
      o.face.color.copy(dark).lerp(red, e); o.face.emissive.copy(red).multiplyScalar(e * 0.35); o.face.envMapIntensity = mix(0.45, 1, e); o.text.color.copy(dim).lerp(bright, e)
    }
  }
  return { group: g, pose, choose: (i) => { chosen = i } }
}
