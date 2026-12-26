import '@fontsource-variable/mona-sans/wdth.css'
import '@fontsource-variable/anek-telugu/wght.css'
import './style.css'

const $ = (q, el = document) => el.querySelector(q)
const $$ = (q, el = document) => [...el.querySelectorAll(q)]
const still = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 899px)'), root = document.documentElement

// ---------------------------------------------------------------- menu, agent, businesses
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
  offer.replaceChildren(Object.assign(document.createElement('strong'), { textContent: shopButtons[i].textContent }), shopButtons[i].dataset.gets)
  offer.classList.remove('new'); void offer.offsetWidth; offer.classList.add('new'); onPick(i)
}
shopButtons.forEach((b, i) => { b.onclick = () => pick(i) })

// ---------------------------------------------------------------- skills: one kind open at a time
const kinds = $$('.skills > li'), skills = kinds.map((li) => $('p', li).textContent.split(',').map((s) => s.trim()))
let onKind = () => {}, kind = 0, byHand = false
const openKind = (i) => { kind = i; kinds.forEach((li, k) => { li.classList.toggle('open', k === i); $('button', li).setAttribute('aria-expanded', k === i) }); onKind(i) }
kinds.forEach((li, i) => { $('button', li).onclick = () => { byHand = true; openKind(i) } })
openKind(0)
let skillsSeen = false; new IntersectionObserver(([e]) => { skillsSeen = e.isIntersecting }, { threshold: 0.5 }).observe($('.skills'))
setInterval(() => { if (skillsSeen && !byHand && !still.matches && !document.hidden) openKind((kind + 1) % kinds.length) }, 3600)

// ---------------------------------------------------------------- headings come up word by word
for (const el of $$('h1, h2')) el.innerHTML = el.textContent.trim().split(/\s+/).map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(' ')
$$('dl').forEach((dl) => [...dl.children].forEach((d, i) => d.style.setProperty('--i', i)))
root.classList.add('js')
const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target) } }), { threshold: 0.2, rootMargin: '0px 0px -8% 0px' })
$$('h1, h2, .words > p, dl > div, .buttons, .shops, .skills, .reach').forEach((el) => { el.classList.add('come'); seen.observe(el) })

// ---------------------------------------------------------------- where the visitor is
const stops = $$('[data-stop]'), firstWords = $('.hero .words')
let marks = []
const measure = () => {
  marks = stops.map((s) => { const top = s.getBoundingClientRect().top + scrollY; return [top, Math.max(top + 1, top + s.offsetHeight - innerHeight)] }); marks[0][0] = 0
}
/** 0 at the start, 1 at the first stop, 1.5 halfway to the second ... */
const whereabouts = () => {
  const y = scrollY
  for (let i = 0; i < marks.length; i++) { const [from, to] = marks[i]; if (y <= to || i === marks.length - 1) return y >= from ? i : i - 1 + Math.max(0, (y - marks[i - 1][1]) / (from - marks[i - 1][1])) }
  return 0
}

async function start3d() {
  const load = () => Promise.all([import('./scene.js'), import('./screens.js')])
  // Right after an update the new files can take a few seconds to arrive everywhere: then load the page once more.
  const [{ buildStage }, { fontsReady, teluguReady }] = await load().catch(async (e) => {
    let again = false; try { again = !sessionStorage.getItem('again'); sessionStorage.setItem('again', 1) } catch {}
    if (again) { await new Promise((go) => setTimeout(go, 4000)); location.reload(); await new Promise(() => {}) }
    throw e
  })
  try { sessionStorage.removeItem('again') } catch {}
  await fontsReady()
  const lite = narrow.matches || (navigator.hardwareConcurrency ?? 8) < 4 || (navigator.deviceMemory ?? 8) < 4
  const stage = await buildStage($('#stage'), lite, skills)
  await stage.prepare(); onKind = (i) => { stage.choose(i); wake() }
  onPick = (i) => { stage.pick(i); wake() }
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !still.matches && !narrow.matches) { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; wake() } }, { passive: true })

  let w = 0, h = 0, sharp = 1 // sharp goes down on slow machines, so the movement stays smooth
  const resize = (again) => {
    // Phones change their height while scrolling (the address bar). Only a real change counts.
    if (again !== true && innerWidth === w && Math.abs(innerHeight - h) < 130 && narrow.matches) return
    w = innerWidth; h = innerHeight; stage.resize(w, h, Math.min(devicePixelRatio, 1.5) * sharp); measure(); wake()
  }
  let u = -1, born = still.matches ? 1 : 0, last = 0, quiet = 0, frame = 0, walking = true, rest = false, slow = 0
  function place(now, dt) {
    const goal = whereabouts()
    if (u < 0 || still.matches) u = still.matches ? Math.round(goal) : goal; else u += (goal - u) * (1 - Math.exp(-dt * 6))
    if (Math.abs(goal - u) < 0.0004) u = goal
    born = Math.min(1, born + dt / 2.2)
    pointer.sx += (pointer.x - pointer.sx) * 0.06; pointer.sy += (pointer.y - pointer.sy) * 0.06
    firstWords.style.opacity = still.matches ? 1 : Math.max(0, 1 - u * 5)
    stage.draw(u, still.matches ? 3 : now, { narrow: narrow.matches, still: still.matches, pointer, born })
    return Math.abs(goal - u) > 0 || born < 1 || Math.abs(pointer.x - pointer.sx) + Math.abs(pointer.y - pointer.sy) > 0.004
  }
  const tick = (ms) => {
    frame = 0; rest = !walking && !rest // standing still, every second frame is enough: easier on the battery
    if (rest) { frame = requestAnimationFrame(tick); return }
    const now = ms / 1000, gap = now - last || 0.016, moved = walking; last = now
    walking = place(now, Math.min(0.05, gap))
    slow = moved && gap < 0.4 ? slow * 0.92 + (gap > 0.028 ? 0.08 : 0) : slow
    if (slow > 0.6 && sharp > 0.7) { sharp *= 0.8; slow = 0; resize(true) }
    quiet = still.matches ? quiet + 1 : 0
    if (!document.hidden && quiet < 4) frame = requestAnimationFrame(tick)
  }
  function wake() { quiet = 0; if (!frame) frame = requestAnimationFrame(tick) }
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', () => resize())
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })
  new ResizeObserver(() => { measure(); wake() }).observe(document.body)
  stage.renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('no-3d') })
  resize(); place(0, 0.016); root.classList.add('ready'); performance.mark('3d-ready'); window.__stage = { place, finish: () => { born = 1 }, at: () => u, parts: stage.parts }
  // The first screen is up. The rest of the scenes and the Telugu letters get ready in the quiet moments after.
  const later = window.requestIdleCallback ?? ((f) => setTimeout(f, 300))
  later(() => stage.prepareRest().catch(() => {}).then(() => { performance.mark('3d-all-ready'); teluguReady().then(wake) }), { timeout: 2000 })

  // The pieces of glass can be pressed too.
  const { Raycaster, Vector2 } = await import('three'), ray = new Raycaster(), point = new Vector2()
  const tileAt = (e) => {
    if (Math.abs(u - 4) > 0.3 || e.target.closest?.('a, button, .words, .bar, [data-agent-box]')) return -1
    point.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1); ray.setFromCamera(point, stage.camera)
    return ray.intersectObjects(stage.tiles, true)[0]?.object.userData.shop ?? -1
  }
  addEventListener('click', (e) => { const i = tileAt(e); if (i >= 0) pick(i) })
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') document.body.style.cursor = tileAt(e) >= 0 ? 'pointer' : '' }, { passive: true })
}
measure()
start3d().catch((e) => { console.warn('The 3D stage is not available here:', e.message); root.classList.add('no-3d') })
