import '@fontsource-variable/cormorant-garamond/wght.css'
import '@fontsource-variable/cormorant-garamond/wght-italic.css'
import '@fontsource-variable/manrope/wght.css'
import './style.css'

const $ = (q, el = document) => el.querySelector(q)
const $$ = (q, el = document) => [...el.querySelectorAll(q)]
const still = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement
const WHATSAPP = '919014640451'
root.classList.add('js')

// ---------------------------------------------------------------- header: the menu on phones, and the section you are in
const bar = $('.bar'), menu = $('.menu')
let glide = null
const openMenu = (open) => {
  bar.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu')
  if (glide) open ? glide.stop() : glide.start()
}
menu.addEventListener('click', () => openMenu(!bar.classList.contains('open')))
addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { openMenu(false); menu.focus() } })
for (const a of $$('nav a', bar)) a.addEventListener('click', () => openMenu(false))
for (const b of $$('[data-open-agent]')) b.addEventListener('click', () => dispatchEvent(new Event('agent:open')))

const links = new Map($$('#menu a:not(.button)').map((a) => [a.getAttribute('href').slice(1), a]))
const spy = new IntersectionObserver((all) => all.forEach((e) => {
  if (!e.isIntersecting) return
  for (const [id, a] of links) a.setAttribute('aria-current', id === e.target.id)
}), { rootMargin: '-45% 0px -50% 0px' })
$$('main > section').forEach((s) => spy.observe(s))

// headings rise word by word, each from behind its own edge
for (const h of $$('h1, h2')) {
  let i = 0
  const words = (text) => text.split(/(\s+)/).map((part) => /^\s+$/.test(part) || !part ? document.createTextNode(part) : Object.assign(document.createElement('span'), { className: 'w', innerHTML: `<span style="--w:${i++}">${part}</span>` }))
  const rebuild = (node) => [...node.childNodes].forEach((c) => { if (c.nodeType === 3) c.replaceWith(...words(c.textContent)); else rebuild(c) })
  rebuild(h)
}
requestAnimationFrame(() => requestAnimationFrame(() => $('.hero').classList.add('in')))

const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target) } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
$$('.head, .cards > li, .album > li, .academy figure, .academy .words, .portrait, .about .words, .inside, .review-card, .visit .where, .map, #booking, .more').forEach((el, i) => { el.classList.add('come'); el.style.setProperty('--i', i % 4); seen.observe(el) })

// a mouse wheel glides instead of jumping; phones keep their own scrolling, which is already smooth
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !still.matches) {
  import('lenis').then(({ default: Lenis }) => {
    glide = new Lenis({ lerp: 0.1, anchors: { offset: -90 } })
    const step = (ms) => { glide.raf(ms); requestAnimationFrame(step) }; requestAnimationFrame(step)
  }).catch(() => {})
}
const scrollTo = (el) => glide ? glide.scrollTo(el, { offset: -90 }) : el.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' })

// ---------------------------------------------------------------- the photo in the arch changes every few seconds
const slides = $$('.arch .slide'), says = $('.stage .says')
let slide = 0
const showSlide = (n) => {
  const next = slides[n % slides.length]
  if (next.dataset.src && !next.src.endsWith(next.dataset.src)) next.src = next.dataset.src
  const swap = () => {
    slides.forEach((s) => s.classList.toggle('on', s === next)); slide = n % slides.length
    says.style.opacity = 0; setTimeout(() => { says.textContent = next.dataset.says; says.style.opacity = 1 }, 450)
  }
  next.complete && next.naturalWidth ? swap() : next.addEventListener('load', swap, { once: true })
}
if (!still.matches) {
  let heroSeen = true
  new IntersectionObserver(([e]) => { heroSeen = e.isIntersecting }).observe($('.stage'))
  // the other photos load only after the first one is on screen
  setTimeout(() => slides.slice(1).forEach((s) => { s.src = s.dataset.src }), 3500)
  setInterval(() => { if (heroSeen && !document.hidden) showSlide(slide + 1) }, 6500)
}

// ---------------------------------------------------------------- the album
const filters = $$('.filters button'), photos = $$('.album > li')
filters.forEach((b) => b.addEventListener('click', () => {
  filters.forEach((f) => f.setAttribute('aria-pressed', f === b))
  photos.forEach((li) => { li.hidden = b.dataset.show !== 'all' && !li.dataset.kind.split(' ').includes(b.dataset.show) })
}))
const viewer = $('.viewer'), big = $('img', viewer), caption = $('figcaption', viewer)
let at = 0
const show = (i) => {
  const open = photos.filter((li) => !li.hidden); at = (i + open.length) % open.length
  const img = $('img', open[at]); big.src = img.dataset.full || img.src; big.alt = img.alt
  caption.textContent = [...$('span', open[at]).childNodes].map((n) => n.textContent).join(' · ')
}
photos.forEach((li) => $('button', li).addEventListener('click', () => { show(photos.filter((p) => !p.hidden).indexOf(li)); viewer.showModal() }))
$('.prev', viewer).onclick = () => show(at - 1)
$('.next', viewer).onclick = () => show(at + 1)
$('.shut', viewer).onclick = () => viewer.close()
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close() })
viewer.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1) })
let swipe = null
viewer.addEventListener('touchstart', (e) => { swipe = e.touches[0].clientX }, { passive: true })
viewer.addEventListener('touchend', (e) => { if (swipe === null) return; const d = e.changedTouches[0].clientX - swipe; if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1)); swipe = null })

// ---------------------------------------------------------------- pre-booking
const form = $('#booking'), done = $('.book .done'), problem = $('.problem', form)
const day = (later) => new Date(Date.now() + 5.5 * 3_600_000 + later * 86_400_000).toISOString().slice(0, 10) // the Indian date
form.day.min = day(0); form.day.max = day(180)
const goToBooking = (service) => {
  if (service) form.service.value = service
  done.hidden = true; form.hidden = false
  scrollTo($('#book'))
  setTimeout(() => (service ? form.day : form.service).focus({ preventScroll: true }), still.matches ? 0 : 700)
}
for (const a of $$('[data-book]')) a.addEventListener('click', (e) => { e.preventDefault(); goToBooking(a.dataset.book) })
const pretty = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const say = (text) => { problem.textContent = text; problem.hidden = !text }
const whatsappText = (b) => `Hello Jalaja garu, I would like to book ${b.service} on ${pretty(b.day)} (${b.time.toLowerCase()}). My name is ${b.name}.${b.note ? ` ${b.note}` : ''}`

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  const b = Object.fromEntries(new FormData(form))
  const digits = String(b.phone ?? '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
  if (!b.service) return say('Please choose a service.')
  if (!b.day) return say('Please choose a day.')
  if (b.day < form.day.min || b.day > form.day.max) return say('Please choose a day from today up to six months ahead.')
  if (!b.time) return say('Please choose morning, afternoon or evening.')
  if (!b.name?.trim()) return say('Please write your name.')
  if (!/^[6-9]\d{9}$/.test(digits)) return say('Please check the phone number: 10 digits, like 98765 43210.')
  say('')
  const send = $('button[type=submit]', form); send.disabled = true; send.textContent = 'Sending…'
  let saved = false
  try {
    const res = await fetch('/api/agent/booking', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ client: 'pooja', page: location.pathname, ...b, name: b.name.trim() }) })
    const out = await res.json().catch(() => ({}))
    if (res.ok) saved = true
    else if (out.error === 'phone') { say('Please check the phone number.'); return }
    else if (out.error === 'visitorBookings') { say('You have sent several requests today. Please message us on WhatsApp instead.'); return }
  } catch { /* no connection: WhatsApp still works */ } finally { send.disabled = false; send.textContent = 'Send booking request' }
  $('h3', done).textContent = saved ? `Thank you, ${b.name.trim()}!` : 'Almost there'
  $('.what', done).textContent = saved
    ? `Your request for ${b.service} on ${pretty(b.day)} (${b.time.toLowerCase()}) has reached Jalaja garu. She will call or WhatsApp you to confirm the time.`
    : 'We could not send it from here. Please send it on WhatsApp and Jalaja garu will confirm.'
  $('.whatsapp', done).href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(whatsappText(b))}`
  $('.whatsapp', done).textContent = saved ? 'Send it on WhatsApp too' : 'Send on WhatsApp'
  form.hidden = true; done.hidden = false; done.classList.remove('shown'); void done.offsetWidth; done.classList.add('shown'); done.focus({ preventScroll: true }); scrollTo(done)
  if (saved) form.reset()
})
$('[data-again]', done).addEventListener('click', () => goToBooking())

// ---------------------------------------------------------------- the 3D beauty kit
const canvas = $('#kit'), arch = $('.arch')
async function startKit() {
  const { buildKit } = await import('./studio.js')
  const lite = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency ?? 8) < 4 || (navigator.deviceMemory ?? 8) < 4
  const stage = await buildKit(canvas, { lite })
  const sections = stage.sections.map((id) => document.getElementById(id))
  let w = 0, h = 0
  const size = (force) => {
    const nw = innerWidth, nh = innerHeight
    if (!force && nw === w && Math.abs(nh - h) < 130) return // a phone's address bar coming and going is not a new size
    w = nw; h = nh; stage.resize(w, h, Math.min(devicePixelRatio, lite ? 1.6 : 2))
  }
  // which two sections the middle of the screen is between, and how far along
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
  let frame = 0, born = still.matches ? 1 : 0, lastY = scrollY, vel = 0, n = 0, quietSince = 0, start = 0
  const tick = (ms) => {
    frame = 0
    const t = ms / 1000
    // the tools arrive over the first three seconds by the clock, however fast this screen draws
    if (!start) start = t
    if (born < 1) born = Math.min(1, (t - start) / 2.8)
    pointer.sx += (pointer.x - pointer.sx) * 0.05; pointer.sy += (pointer.y - pointer.sy) * 0.05
    const dy = scrollY - lastY; lastY = scrollY; vel += (dy - vel) * 0.15
    if (Math.abs(dy) > 0.5) quietSince = t
    // on a phone, when the page is not moving, every second frame is enough: easier on the battery
    if (!lite || born < 1 || t - quietSince < 0.6 || n++ % 2) {
      const r = arch.getBoundingClientRect(), at = where()
      stage.draw(t, { ...at, arch: { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }, born, vel, pointer: { x: pointer.sx, y: pointer.sy }, still: still.matches })
    }
    if (!document.hidden && !still.matches) frame = requestAnimationFrame(tick)
  }
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick) }
  addEventListener('scroll', wake, { passive: true })
  addEventListener('resize', () => { size(); wake() })
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !still.matches) { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5 } }, { passive: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('no-3d') })
  size(true); tick(performance.now()); root.classList.add('ready')
  performance.mark('studio-ready')
}
startKit().catch((e) => { console.warn('The 3D kit is not available here:', e.message); root.classList.add('no-3d') })
