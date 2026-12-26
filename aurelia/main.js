import '@fontsource-variable/playfair-display/wght.css'
import '@fontsource-variable/playfair-display/wght-italic.css'
import '@fontsource-variable/dm-sans/wght.css'
import './style.css'

const $ = (q, el = document) => el.querySelector(q)
const $$ = (q, el = document) => [...el.querySelectorAll(q)]
const still = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement
root.classList.add('js')

// ---------------------------------------------------------------- header: menu on phones, the section you are in
const bar = $('.bar'), menu = $('.menu')
let glide = null
const openMenu = (open) => { bar.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu'); if (glide) open ? glide.stop() : glide.start() }
menu.addEventListener('click', () => openMenu(!bar.classList.contains('open')))
addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { openMenu(false); menu.focus() } })
for (const a of $$('nav a', bar)) a.addEventListener('click', () => openMenu(false))
const links = new Map($$('#menu a:not(.btn)').map((a) => [a.getAttribute('href').slice(1), a]))
const spy = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) for (const [id, a] of links) a.setAttribute('aria-current', id === e.target.id) }), { rootMargin: '-45% 0px -50% 0px' })
$$('main > section').forEach((s) => spy.observe(s))

const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target) } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
$$('.title, .menu-list li, .tiers > li, .strip li, .pics, .studio .words, .review-box, #booking, .contact .words, .contact .nails').forEach((el, i) => { el.classList.add('come'); el.style.setProperty('--i', i % 4); seen.observe(el) })

if (matchMedia('(hover: hover) and (pointer: fine)').matches && !still.matches) {
  import('lenis').then(({ default: Lenis }) => { glide = new Lenis({ lerp: 0.1, anchors: { offset: -90 } }); const step = (ms) => { glide.raf(ms); requestAnimationFrame(step) }; requestAnimationFrame(step) }).catch(() => {})
}
const scrollTo = (el) => glide ? glide.scrollTo(el, { offset: -90 }) : el.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' })

// ---------------------------------------------------------------- services: the photo follows the service you point at
const show = $('.show'), rows = $$('.menu-list li')
const pick = (li) => {
  rows.forEach((r) => r.classList.toggle('on', r === li))
  const name = li.dataset.photo
  let img = $(`img[data-name="${name}"]`, show)
  if (!img) { img = Object.assign(new Image(), { src: `/aurelia/${name}.webp`, alt: '' }); img.dataset.name = name; show.append(img) }
  const swap = () => $$('img', show).forEach((i) => i.classList.toggle('on', i === img))
  img.complete ? requestAnimationFrame(swap) : img.addEventListener('load', swap, { once: true })
}
rows.forEach((li) => { li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(li) }); $('button', li).addEventListener('click', () => pick(li)) })

// ---------------------------------------------------------------- the gallery: drag with a mouse, tap to open
const strip = $('.strip'), viewer = $('.viewer')
let drag = null
strip.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; drag = { x: e.clientX, left: strip.scrollLeft, moved: false }; strip.classList.add('dragging') })
addEventListener('pointermove', (e) => { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 4) drag.moved = true; strip.scrollLeft = drag.left - d })
addEventListener('pointerup', () => { if (!drag) return; strip.classList.remove('dragging'); setTimeout(() => { drag = null }, 0) })
$$('li', strip).forEach((li) => li.addEventListener('click', () => { if (drag?.moved) return; const img = $('img', li); $('img', viewer).src = img.dataset.full; $('img', viewer).alt = img.alt; viewer.showModal() }))
$('.shut', viewer).onclick = () => viewer.close()
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close() })

// ---------------------------------------------------------------- booking (a demo: nothing is sent)
const form = $('#booking'), done = $('.book .done'), problem = $('.problem', form)
const day = (later) => new Date(Date.now() + 5.5 * 3_600_000 + later * 86_400_000).toISOString().slice(0, 10)
form.day.min = day(0); form.day.max = day(180)
const say = (t) => { problem.textContent = t; problem.hidden = !t }
const goToBooking = (service) => { if (service) form.service.value = service; done.hidden = true; form.hidden = false; scrollTo($('#book')) }
for (const a of $$('[data-book]')) a.addEventListener('click', (e) => { e.preventDefault(); goToBooking(a.dataset.book) })
form.addEventListener('submit', (e) => {
  e.preventDefault()
  const b = Object.fromEntries(new FormData(form)), digits = String(b.phone ?? '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
  if (!b.service) return say('Please choose a service.')
  if (!b.day) return say('Please choose a day.')
  if (!b.time) return say('Please choose morning, afternoon or evening.')
  if (!b.name?.trim()) return say('Please write your name.')
  if (!/^[6-9]\d{9}$/.test(digits)) return say('Please check the phone number: 10 digits.')
  say('')
  const when = new Date(`${b.day}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  $('h3', done).textContent = `Thank you, ${b.name.trim()}!`
  $('.what', done).textContent = `On a real website, your request for ${b.service} on ${when} (${b.time.toLowerCase()}) now reaches the studio's dashboard and WhatsApp, and they call you to confirm. This demo sends nothing.`
  form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); scrollTo(done); form.reset()
})
$('[data-again]', done).addEventListener('click', () => goToBooking())

// ---------------------------------------------------------------- the 3D beauty kit, with its own places for this page
const canvas = $('#kit'), frame = $('.photo')
async function startKit() {
  const { buildKit, HERO, PLACES } = await import('../pooja/studio.js')
  // the photo's caption sits at its lower left and the services heading at the upper left, so nothing rests there
  const without = (o, ...names) => Object.fromEntries(Object.entries(o).filter(([k]) => !names.includes(k)))
  const hero = { wide: without(HERO.wide, 'compact', 'comb'), narrow: without(HERO.narrow, 'compact') }
  const services = { ...without(PLACES.services, 'palette'), compact: [-0.88, -0.1, 0.8, 1] }
  const places = { services, packages: PLACES.book, gallery: PLACES.work, studio: PLACES.academy, reviews: PLACES.reviews, book: PLACES.about, contact: PLACES.visit }
  const lite = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency ?? 8) < 4 || (navigator.deviceMemory ?? 8) < 4
  const stage = await buildKit(canvas, { lite, hero, places })
  const sections = stage.sections.map((id) => document.getElementById(id))
  let w = 0, h = 0
  const size = (force) => { const nw = innerWidth, nh = innerHeight; if (!force && nw === w && Math.abs(nh - h) < 130) return; w = nw; h = nh; stage.resize(w, h, Math.min(devicePixelRatio, lite ? 1.6 : 2)) }
  const where = () => {
    const mid = h * 0.5, band = h * 0.55
    let from = sections[0].id, to = from, k = 0
    for (let i = 0; i < sections.length; i++) {
      const top = sections[i].getBoundingClientRect().top
      if (top <= mid - band / 2) { from = to = sections[i].id; k = 0 }
      else if (i > 0 && top < mid + band / 2) { from = sections[i - 1].id; to = sections[i].id; k = (mid + band / 2 - top) / band; break }
      else break
    }
    return { from, to, k }
  }
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 }
  let raf = 0, born = still.matches ? 1 : 0, start = 0, lastY = scrollY, vel = 0, n = 0, quiet = 0
  const tick = (ms) => {
    raf = 0
    const t = ms / 1000
    if (!start) start = t
    if (born < 1) born = Math.min(1, (t - start) / 2.8)
    pointer.sx += (pointer.x - pointer.sx) * 0.05; pointer.sy += (pointer.y - pointer.sy) * 0.05
    const dy = scrollY - lastY; lastY = scrollY; vel += (dy - vel) * 0.15
    if (Math.abs(dy) > 0.5) quiet = t
    if (!lite || born < 1 || t - quiet < 0.6 || n++ % 2) {
      const r = frame.getBoundingClientRect()
      stage.draw(t, { ...where(), arch: { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }, born, vel, pointer: { x: pointer.sx, y: pointer.sy }, still: still.matches })
    }
    if (!document.hidden && !still.matches) raf = requestAnimationFrame(tick)
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick) }
  addEventListener('scroll', wake, { passive: true })
  addEventListener('resize', () => { size(); wake() })
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !still.matches) { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5 } }, { passive: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('no-3d') })
  size(true); tick(performance.now()); root.classList.add('ready')
}
startKit().catch((e) => { console.warn('The 3D kit is not available here:', e.message); root.classList.add('no-3d') })
