import '@fontsource-variable/cormorant-garamond/wght.css'
import '@fontsource-variable/cormorant-garamond/wght-italic.css'
import '@fontsource-variable/manrope/wght.css'
import './style.css'

const $ = (q, el = document) => el.querySelector(q)
const $$ = (q, el = document) => [...el.querySelectorAll(q)]
const still = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement
const WHATSAPP = '919014640451'
root.classList.add('js')

// ---------------------------------------------------------------- header, assistant, things that come up as you scroll
const bar = $('.bar')
const shade = () => bar.classList.toggle('solid', scrollY > 40)
addEventListener('scroll', shade, { passive: true }); shade()
for (const b of $$('[data-open-agent]')) b.addEventListener('click', () => dispatchEvent(new Event('agent:open')))

// headings rise word by word, each from behind its own edge
for (const h of $$('h1, h2')) {
  let i = 0
  const words = (text) => text.split(/(\s+)/).map((part) => /^\s+$/.test(part) || !part ? document.createTextNode(part) : Object.assign(document.createElement('span'), { className: 'w', innerHTML: `<span style="--w:${i++}">${part}</span>` }))
  const rebuild = (node) => [...node.childNodes].forEach((c) => { if (c.nodeType === 3) c.replaceWith(...words(c.textContent)); else rebuild(c) })
  rebuild(h)
}
requestAnimationFrame(() => requestAnimationFrame(() => $('.hero').classList.add('in')))

const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target) } }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' })
$$('.head, .cards > li, .album > li, .academy figure, .academy .words, .ways > li, #booking, .more').forEach((el, i) => { el.classList.add('come'); el.style.setProperty('--i', i % 4); seen.observe(el) })

// a mouse wheel glides instead of jumping; phones keep their own scrolling, which is already smooth
let glide = null
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !still.matches) {
  import('lenis').then(({ default: Lenis }) => {
    glide = new Lenis({ lerp: 0.11, anchors: { offset: -64 } })
    const step = (ms) => { glide.raf(ms); requestAnimationFrame(step) }; requestAnimationFrame(step)
  }).catch(() => {})
}
const scrollTo = (el) => glide ? glide.scrollTo(el, { offset: -64 }) : el.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' })

// ---------------------------------------------------------------- the album
const filters = $$('.filters button'), photos = $$('.album > li')
filters.forEach((b) => b.addEventListener('click', () => {
  filters.forEach((f) => f.setAttribute('aria-pressed', f === b))
  photos.forEach((li) => { li.hidden = b.dataset.show !== 'all' && li.dataset.kind !== b.dataset.show })
}))
const viewer = $('.viewer'), big = $('img', viewer), says = $('figcaption', viewer)
let at = 0
const show = (i) => {
  const open = photos.filter((li) => !li.hidden); at = (i + open.length) % open.length
  const img = $('img', open[at]); big.src = img.src; big.alt = img.alt; says.textContent = $('span', open[at]).textContent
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

// ---------------------------------------------------------------- the 3D studio
const hero = $('.hero'), canvas = $('#studio')
async function start3d() {
  const { buildStudio } = await import('./studio.js')
  const lite = matchMedia('(max-width: 700px)').matches || (navigator.hardwareConcurrency ?? 8) < 4 || (navigator.deviceMemory ?? 8) < 4
  const stage = await buildStudio(canvas, { lite })
  let w = 0, h = 0
  const size = (force) => {
    const nw = hero.clientWidth, nh = hero.clientHeight
    if (!force && nw === w && Math.abs(nh - h) < 130) return // a phone's address bar coming and going is not a new size
    w = nw; h = nh; stage.resize(w, h, Math.min(devicePixelRatio, lite ? 1.75 : 2))
  }
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 }
  let frame = 0, last = 0, born = still.matches ? 1 : 0, visible = true, busyUntil = 0, n = 0
  const tick = (ms) => {
    frame = 0
    const t = ms / 1000, dt = Math.min(0.05, t - last || 0.016); last = t
    born = Math.min(1, born + dt / 2.6)
    pointer.sx += (pointer.x - pointer.sx) * 0.05; pointer.sy += (pointer.y - pointer.sy) * 0.05
    const busy = born < 1 || ms < busyUntil || Math.abs(pointer.x - pointer.sx) > 0.002
    // on a phone, when nothing moves but the dust, every second frame is enough: easier on the battery
    if (busy || !lite || n++ % 2) stage.draw(t, { scroll: Math.min(1, scrollY / Math.max(1, h)), pointer: { x: pointer.sx, y: pointer.sy }, still: still.matches, born })
    if (visible && !document.hidden && !still.matches) frame = requestAnimationFrame(tick)
  }
  const wake = (ms = 600) => { busyUntil = performance.now() + ms; if (!frame && visible) frame = requestAnimationFrame(tick) }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake() }).observe(hero)
  addEventListener('scroll', () => wake(), { passive: true })
  addEventListener('resize', () => { size(); wake() })
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !still.matches) { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; wake() } }, { passive: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('no-3d') })
  size(true); stage.draw(0, { still: still.matches, born }); root.classList.add('ready'); wake()
  performance.mark('studio-ready')
}
start3d().catch((e) => { console.warn('The 3D studio is not available here:', e.message); root.classList.add('no-3d') })
