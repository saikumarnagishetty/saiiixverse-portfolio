import '@fontsource-variable/anek-latin/wdth.css'
import '@fontsource-variable/anek-telugu/wght.css'
import './style.css'

const $ = (q, el = document) => el.querySelector(q)
const $$ = (q, el = document) => [...el.querySelectorAll(q)]
const still = matchMedia('(prefers-reduced-motion: reduce)')
const narrow = matchMedia('(max-width: 899px)')

// ---------------------------------------------------------------- menu, agent, shops

const menu = $('#menu'), menuButton = $('.menu-button')
const showMenu = (on) => { menu.classList.toggle('open', on); menuButton.setAttribute('aria-expanded', on); menuButton.textContent = on ? 'Close' : 'Menu' }
menuButton.onclick = () => showMenu(!menu.classList.contains('open'))
menu.addEventListener('click', (e) => { if (e.target.closest('a')) showMenu(false) })
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { showMenu(false); menuButton.focus() } })
for (const b of $$('[data-open-agent]')) b.onclick = () => dispatchEvent(new Event('agent:open'))

const shopButtons = $$('.shops button'), offer = $('.offer')
let onPick = () => {}
const pick = (i) => {
  shopButtons.forEach((b, k) => b.setAttribute('aria-pressed', k === i))
  const { gets } = shopButtons[i].dataset
  offer.replaceChildren(Object.assign(document.createElement('strong'), { textContent: shopButtons[i].textContent }), gets)
  onPick(i)
}
shopButtons.forEach((b, i) => { b.onclick = () => pick(i) })

// ---------------------------------------------------------------- where the visitor is

const stops = $$('[data-stop]')
let marks = []
const measure = () => {
  const h = innerHeight
  marks = stops.map((s) => { const top = s.getBoundingClientRect().top + scrollY; return [top, Math.max(top + 1, top + s.offsetHeight - h)] })
  marks[0][0] = 0
}
/** 0 at the door, 1 at the first stop, 1.5 halfway to the second ... */
const whereabouts = () => {
  const y = scrollY
  for (let i = 0; i < marks.length; i++) {
    const [from, to] = marks[i]
    if (y <= to || i === marks.length - 1) return y >= from ? i : i - 1 + Math.max(0, (y - marks[i - 1][1]) / (from - marks[i - 1][1]))
  }
  return 0
}

async function start3d() {
  const canvas = $('#studio')
  const [THREE, { buildStudio, STOPS }, { fontsReady }] = await Promise.all([import('three'), import('./scene.js'), import('./textures.js')])
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  await fontsReady()
  const studio = await buildStudio(renderer)
  onPick = (i) => { studio.pick(i); wake() }

  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 60)
  // The camera turns its head (left/right, up/down) from one stop to the next, so it never dips to the floor on the way.
  const turn = (from, to) => { const d = to.clone().sub(from); return new THREE.Vector3(Math.atan2(d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z)), 0) }
  const paths = STOPS.map((s, i) => {
    if (!i) return null
    const a = STOPS[i - 1], via = s.via ?? []
    const line = (points) => new THREE.CatmullRomCurve3(points, false, 'centripetal')
    return { at: line([a.at, ...via.map((v) => v[0]), s.at]), turn: line([turn(a.at, a.look), ...via.map((v) => turn(...v)), turn(s.at, s.look)]) }
  })
  const heads = STOPS.map((s) => turn(s.at, s.look)), head = new THREE.Vector3(), doorWords = $('.door .words'), comeIn = $('.come')
  const at = new THREE.Vector3(), look = new THREE.Vector3(), pointer = { x: 0, y: 0, sx: 0, sy: 0 }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; wake() } }, { passive: true })

  let w = 0, h = 0
  let below = 0.2 // how far down the door stands on a phone, under the words
  let sharp = 1 // goes down on slow machines, so the walk stays smooth
  const resize = (again) => {
    // Phones change their height while scrolling (the address bar). Only a real change counts.
    if (innerWidth === w && Math.abs(innerHeight - h) < 130 && narrow.matches && again !== true) return
    w = innerWidth; h = innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, narrow.matches ? 1.6 : 1.75) * sharp)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    measure(); wake()
    below = Math.min(0.5, Math.max(0.2, (doorWords.offsetTop + doorWords.offsetHeight + 14) / h - 0.272))
  }

  const smooth = (x) => x * x * (3 - 2 * x)
  const mix = (a, b, x) => a + (b - a) * x
  let u = -1, last = 0, quiet = 0, frame = 0
  function place(now, dt) {
    const goal = whereabouts()
    if (u < 0 || still.matches) u = still.matches ? Math.round(goal) : goal
    else u += (goal - u) * (1 - Math.exp(-dt * 7))
    if (Math.abs(goal - u) < 0.0004) u = goal
    const i = Math.min(STOPS.length - 1, Math.floor(u)), f = u - i
    const a = STOPS[i], b = STOPS[Math.min(i + 1, STOPS.length - 1)], x = smooth(f)
    if (f && paths[i + 1]) { paths[i + 1].at.getPoint(x, at); paths[i + 1].turn.getPoint(x, head) } else { at.copy(a.at); head.copy(heads[i]) }
    look.set(Math.sin(head.x) * Math.cos(head.y), Math.sin(head.y), -Math.cos(head.x) * Math.cos(head.y)).multiplyScalar(4).add(at)
    doorWords.style.opacity = comeIn.style.opacity = still.matches ? 1 : Math.max(0, 1 - u * 6)
    pointer.sx += (pointer.x - pointer.sx) * 0.06; pointer.sy += (pointer.y - pointer.sy) * 0.06
    camera.position.copy(at); camera.lookAt(look)
    if (!still.matches && !narrow.matches) { camera.translateX(pointer.sx * 0.16); camera.translateY(-pointer.sy * 0.1); camera.lookAt(look) }
    // On a wide screen the object takes one half and the words the other.
    // On a phone the object sits above the words; only the front door stands below them.
    const wide = !narrow.matches, centre = i === 0 ? Math.abs(1 - 2 * f) : 1
    const side = mix(a.side, b.side, x) * centre
    let fov = mix(a.fov, b.fov, x)
    if (camera.aspect < 1.25) fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * Math.min(1.75, 1.02 / camera.aspect) * mix(a.phone ?? 1, b.phone ?? 1, x)))
    camera.fov = fov
    camera.setViewOffset(w, h, wide ? -side * w * 0.25 : 0, wide ? 0 : h * (i === 0 ? mix(-below, 0.2, f) : 0.2), w, h)
    studio.update(u, now, still.matches)
    renderer.render(studio.scene, camera)
    return Math.abs(goal - u) > 0
  }
  let walking = true, rest = false, slow = 0
  const tick = (ms) => {
    frame = 0
    // Standing still, every second frame is enough: easier on the battery.
    rest = !walking && !rest
    if (rest) { frame = requestAnimationFrame(tick); return }
    const now = ms / 1000, gap = now - last || 0.016, dt = Math.min(0.05, gap); last = now
    const wasWalking = walking
    walking = place(now, dt) || Math.abs(pointer.x - pointer.sx) + Math.abs(pointer.y - pointer.sy) > 0.004
    slow = wasWalking && gap < 0.4 ? slow * 0.92 + (gap > 0.03 ? 0.08 : 0) : slow
    if (slow > 0.6 && sharp > 0.5) { sharp *= 0.8; slow = 0; resize(true) }
    quiet = still.matches ? quiet + 1 : 0
    if (!document.hidden && quiet < 4) frame = requestAnimationFrame(tick)
  }
  function wake() { quiet = 0; if (!frame) frame = requestAnimationFrame(tick) }
  addEventListener('scroll', wake, { passive: true })
  addEventListener('resize', () => resize())
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })
  new ResizeObserver(() => { resize(true) }).observe(document.body)
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.documentElement.classList.add('no-3d') })

  resize()
  place(0, 0.016)
  document.documentElement.classList.add('ready')
  window.__studio = { place, stops: STOPS }

  // The little shops can be pressed too.
  const ray = new THREE.Raycaster(), point = new THREE.Vector2()
  const shopAt = (e) => {
    if (Math.abs(u - 4) > 0.3 || e.target.closest?.('a, button, .words, .bar, [data-agent-box]')) return -1
    point.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1); ray.setFromCamera(point, camera)
    return ray.intersectObjects(studio.shops, true)[0]?.object.userData.shop ?? -1
  }
  addEventListener('click', (e) => { const i = shopAt(e); if (i >= 0) pick(i) })
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') document.body.style.cursor = shopAt(e) >= 0 ? 'pointer' : '' }, { passive: true })
}

measure()
start3d().catch((e) => { console.warn('The 3D studio is not available here:', e.message); document.documentElement.classList.add('no-3d') })
