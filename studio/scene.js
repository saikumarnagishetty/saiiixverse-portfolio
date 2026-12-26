import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { backdrop, clamp, ease, lamps, mix, settle } from './kit.js'
import { buildX } from './x.js'
import { built, businesses, laptop, lens, phone, portrait } from './sets.js'

const FAR = 11, TALL = 2 * FAR * Math.tan(THREE.MathUtils.degToRad(15)) // how much of the stage fits in the height of the window
/** One line per stop. side and lift move the object on a wide screen (parts of the window), zoom makes it smaller; m is the same for a phone. */
const LOOK = [
  { side: 0.225, lift: 0.01, zoom: 1.1, m: [0.25, 2.4], a: '#5a0716', b: '#1c2536', power: 0.62 }, // on a phone the X sits higher and smaller, clear of the heading
  { side: 0.2, lift: -0.03, zoom: 1.22, m: [0.2, 2.35], a: '#6b0c20', b: '#24161c', power: 0.55 },
  { side: 0, lift: -0.07, zoom: 1.55, m: [0.2, 1.95], a: '#26313f', b: '#4a0a18', power: 0.62 },
  { side: -0.21, lift: -0.02, zoom: 1, m: [0.2, 1.8], a: '#5b2a14', b: '#4a0a1c', power: 0.6 },
  { side: 0.2, lift: -0.02, zoom: 1.16, m: [0.2, 2.1], a: '#560918', b: '#1b2331', power: 0.55 },
  { side: 0, lift: 0.035, zoom: 1.08, m: [0.2, 1.75], a: '#2a2f3b', b: '#560918', power: 0.55 },
  { side: 0.205, lift: 0, zoom: 1.12, m: [0.2, 2.35], a: '#54101c', b: '#4a2a16', power: 0.6 },
  { side: 0, lift: 0.2, zoom: 1.7, m: [0.22, 2.2], a: '#74091f', b: '#1c2536', power: 0.8 },
]

export async function buildStage(canvas, lite, skills) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false })
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setClearColor('#070608')
  const scene = new THREE.Scene(), sky = backdrop(); scene.add(sky.mesh); scene.environment = lamps(renderer)
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 90)
  const key = new THREE.DirectionalLight('#fff1e2', 1.5); key.position.set(-3, 5, 6); const rim = new THREE.DirectionalLight('#ff4058', 2.4); rim.position.set(4, 1.5, -4); scene.add(key, rim)

  const x = buildX(lite), shops = businesses(lite), made = built(lite)
  const sets = [null, phone(lite), laptop(lite), lens(lite), shops, made, portrait(skills)]
  scene.add(x.group, x.lamp); for (const s of sets) if (s) scene.add(s.group)

  // dust in the light; it streams past while the visitor moves on
  const many = lite ? 150 : 320, where = new Float32Array(many * 3), kind = new Float32Array(many)
  for (let i = 0; i < many; i++) { where.set([(Math.random() - 0.5) * 17, (Math.random() - 0.5) * 11, Math.random() * 24], i * 3); kind[i] = Math.random() }
  const cloud = new THREE.BufferGeometry(); cloud.setAttribute('position', new THREE.BufferAttribute(where, 3)); cloud.setAttribute('kind', new THREE.BufferAttribute(kind, 1))
  const dust = new THREE.Points(cloud, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, go: { value: 0 }, dpr: { value: 1 } },
    vertexShader: 'attribute float kind; uniform float t, go, dpr; varying float k; void main(){ vec3 q = position; q.z = mod(q.z + go * 13. + t * .12, 24.) - 14.; q.x += sin(t * .2 + kind * 30.) * .3; q.y += cos(t * .17 + kind * 20.) * .3; vec4 m = modelViewMatrix * vec4(q, 1.); k = (.25 + .75 * kind) * smoothstep(-25., -16., m.z) * smoothstep(-.8, -3.5, m.z); gl_Position = projectionMatrix * m; gl_PointSize = dpr * (14. + 26. * kind) / -m.z; }',
    fragmentShader: 'varying float k; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .82, .7, smoothstep(.5, .0, d) * k * .55); }',
  })); dust.frustumCulled = false; scene.add(dust)

  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: lite ? 2 : 4 })
  const composer = new EffectComposer(renderer, target), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.34, 0.8, 1)
  // a tiny highlight can be thousands of times brighter than white; without this limit it shows as a square
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace(/(vec4 texel = texture2D\( tDiffuse, vUv \);)/, '$1 texel = min(texel, vec4(7.));')
  const full = bloom.setSize.bind(bloom); bloom.setSize = (a, b) => full(a / 2, b / 2) // a glow is soft anyway
  const film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, light: { value: 1 }, t: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float light, t;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ gl_FragColor = vec4(texture2D(tDiffuse, v).rgb, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec2 q = v - .5; gl_FragColor.rgb *= (1. - dot(q, q) * .75) * light; gl_FragColor.rgb += (h(gl_FragCoord.xy + fract(t) * 91.) - .5) * .022; }`,
  })
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(film)

  let w = 1, h = 1
  function resize(width, height, dpr) {
    w = width; h = height; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h); camera.aspect = w / h
    sky.uniforms.wide.value = w / h; dust.material.uniforms.dpr.value = made.voice.uniforms.dpr.value = dpr * h / 860
  }
  const ca = new THREE.Color(), cb = new THREE.Color()
  /** u: which stop (1.5 is halfway from the first to the second). born: 0 to 1 while the lights come on. */
  function draw(u, t, { narrow, still, pointer, born }) {
    const last = LOOK.length - 1, i = Math.min(last, Math.floor(u)), f = u - i, a = LOOK[i], b = LOOK[Math.min(last, i + 1)], k = ease(0.2, 0.8, f)
    const late = u > 3.5, p = late ? u - last : u
    x.lamp.visible = true
    // the X: opens at the start, comes together again at the end
    x.group.visible = Math.abs(p) < 0.72
    if (x.group.visible) {
      const away = late ? 1 - settle(-0.7, -0.03, p) : 0, go = late ? 0 : ease(0, 0.6, p), first = late ? 0 : 1 - settle(0, 1, born)
      x.group.position.set(0, 0, go * 11.6 - away * 12); x.group.rotation.set((-0.16 + Math.sin(t * 0.5) * 0.04) * (1 - go), (-0.42 + Math.sin(t * 0.37) * 0.1) * (1 - go) + away * 3 + (late ? 0.42 : 0), 0.04 + go * 0.9 - away * 2.2 - first * 0.5)
      x.pose(Math.max(go * 0.9, away * 0.9, first * 0.5), t, late ? ease(-0.5, 0, p) : ease(0.15, 0.9, born), ease(0.5, 0.82, go))
      x.lamp.position.copy(x.group.position)
    } else x.lamp.intensity = 0
    sets.forEach((s, n) => { if (!s) return; const q = u - n; s.group.visible = Math.abs(q) < 0.72; if (s.group.visible) s.pose(q, t, still) })
    // on a phone the three projects stand closer together
    const apart = Math.min(3.15 * Math.max(1, narrow ? 1 : 780 / h), 0.3 * (w / h) * TALL * (narrow ? b.m[1] : 1)), small = Math.min(1, apart / 3); made.sets.forEach((s, n) => { s.position.x = (n - 1) * apart; s.scale.setScalar(small) })

    const low = Math.max(1, 780 / h) // in a low window the objects in the middle get smaller, so they stay clear of the words
    const zoom = narrow ? mix(a.m[1], b.m[1], k) : mix(a.zoom, b.zoom, k) * Math.max(1, 1.42 / (w / h)) * mix(a.side ? 1 : low, b.side ? 1 : low, k), side = narrow ? 0 : mix(a.side, b.side, k), lift = narrow ? mix(a.m[0], b.m[0], k) : mix(a.lift, b.lift, k)
    const centre = i === 0 ? 1 - ease(0.05, 0.42, f) * (1 - ease(0.55, 0.9, f)) : 1 // while flying through the star it stands in the middle
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(15)) * zoom))
    camera.position.set(pointer.sx * 1.3, -pointer.sy * 0.8, FAR); camera.lookAt(0, 0, 0)
    camera.setViewOffset(w, h, -side * w * centre, lift * h * centre, w, h)
    scene.environmentRotation.y = Math.sin(t * 0.21) * 0.12 + pointer.sx * 0.7 + Math.sin(f * Math.PI) * 0.9
    scene.environmentIntensity = ease(0.1, 0.8, born)
    ca.set(a.a).multiplyScalar(a.power).lerp(cb.set(b.a).multiplyScalar(b.power), k); sky.uniforms.a.value.copy(ca).multiplyScalar(born)
    ca.set(a.b).lerp(cb.set(b.b), k); sky.uniforms.b.value.copy(ca).multiplyScalar(0.45 * born)
    sky.uniforms.at.value.set(0.5 + side * centre, 0.5 + lift * centre + 0.02); sky.uniforms.size.value = narrow ? 0.34 : 0.55; sky.uniforms.t.value = still ? 0 : t
    dust.material.uniforms.t.value = still ? 0 : t; dust.material.uniforms.go.value = u; dust.material.opacity = born
    bloom.strength = 0.34 + (i === 0 ? ease(0.12, 0.32, f) * (1 - ease(0.36, 0.5, f)) * 0.25 : 0)
    const dip = i === 0 ? 0 : [0, 0.25, 1, 1, 0.35, 0.5, 0.2][i] ?? 0
    film.uniforms.light.value = 1 - dip * ease(0.36, 0.5, f) * (1 - ease(0.52, 0.66, f)); film.uniforms.t.value = still ? 0 : t
    composer.render()
  }
  // Shaders are made for the picture as it is really drawn: into the composer's buffer, not straight onto the screen.
  const compile = (roots) => {
    const all = []; roots.forEach((r) => r.traverse((o) => { if (o.isGroup) all.push([o, o.visible]) }))
    all.forEach(([o]) => { o.visible = true })
    renderer.setRenderTarget(target); const job = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null)
    all.forEach(([o, was]) => { o.visible = was }); return job
  }
  const others = sets.filter(Boolean).map((s) => s.group)
  /** Only the first screen is prepared before the curtain goes up, so the X shows as early as possible. */
  async function prepare() {
    others.forEach((g) => { g.visible = false }); await compile([x.group])
    resize(48, 32, 1); draw(0, 1, { narrow: false, still: true, pointer: { sx: 0, sy: 0 }, born: 1 })
  }
  /** The other scenes are made ready while the visitor reads the first one, so nothing stutters on the way down. */
  async function prepareRest() {
    await compile(others)
    const upload = (v) => { if (v?.isTexture && v.image) renderer.initTexture(v) }
    scene.traverse((o) => { for (const m of [].concat(o.material ?? [])) { Object.values(m).forEach(upload); Object.values(m.uniforms ?? {}).forEach((u) => upload(u.value)) } })
  }
  return { prepare, prepareRest, parts: { composer, bloom, film, sky, dust, target, scene, renderer }, draw, resize, camera, tiles: shops.tiles, pick: shops.pick, choose: sets[6].choose, renderer }
}
