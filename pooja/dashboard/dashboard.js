import '@fontsource-variable/cormorant-garamond/wght.css'
import '@fontsource-variable/manrope/wght.css'
import './dashboard.css'

/** Jalaja garu's page: the bookings asked for on the website, and what visitors told the AI assistant. */
const $ = (q, el = document) => el.querySelector(q)
const $$ = (q, el = document) => [...el.querySelectorAll(q)]
const API = '/api/agent/client/', CLIENT = 'pooja'
const today = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10)
const pretty = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const when = (ms) => new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const digits = (phone) => String(phone).replace(/\D/g, '')
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e }

let data = null, example = false, tab = 'bookings', filter = 'open'

async function call(route, { method = 'GET', body, id } = {}) {
  const url = new URL(API + route, location.origin); url.searchParams.set('client', CLIENT); if (id) url.searchParams.set('id', id)
  const res = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body), credentials: 'same-origin' })
  const out = await res.json().catch(() => ({ error: 'failed' }))
  if (!res.ok) throw Object.assign(new Error(out.error), { code: out.error })
  return out
}

// ---------------------------------------------------------------- signing in
const login = $('#login'), board = $('#board'), problem = $('.problem', login)
const showLogin = (text = '') => { board.hidden = true; login.hidden = false; problem.textContent = text; problem.hidden = !text; $('input', login).focus() }
$('form', login).addEventListener('submit', async (e) => {
  e.preventDefault()
  const button = $('button', login); button.disabled = true
  try { await call('login', { method: 'POST', body: { password: e.target.password.value } }); e.target.reset(); history.replaceState(null, '', location.pathname); await load() }
  catch (err) { showLogin({ password: 'That password is not right.', tries: 'Too many tries. Please wait and try again later.', no_password: 'The dashboard password has not been set up yet.' }[err.code] ?? 'Could not sign in. Please check the internet and try again.') }
  finally { button.disabled = false }
})
$('[data-out]').addEventListener('click', async () => { if (!example) await call('logout', { method: 'POST' }).catch(() => {}); example = false; history.replaceState(null, '', location.pathname); showLogin() })
$('.example a').addEventListener('click', (e) => { e.preventDefault(); example = false; history.replaceState(null, '', location.pathname); showLogin() })

async function load() {
  if (location.hash === '#example') { example = true; data = sample(); return show() }
  try { data = await call('data'); example = false; show() }
  catch (err) { showLogin(err.code === 'login' ? '' : err.code === 'no_password' ? 'The dashboard password has not been set up yet.' : 'Could not load. Please check the internet.') }
}
addEventListener('hashchange', load)

// ---------------------------------------------------------------- the board
function show() {
  login.hidden = true; board.hidden = false; $('.example').hidden = !example; $('[data-ai]').hidden = example || data.ai
  const open = data.bookings.filter((b) => b.status === 'new' || b.status === 'confirmed')
  $('[data-count=new]').textContent = data.bookings.filter((b) => b.status === 'new').length
  $('[data-count=soon]').textContent = open.filter((b) => b.status === 'confirmed' && b.day >= today).length
  $('[data-count=ai]').textContent = data.talks.filter((t) => t.phone).length
  $$('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab))
  $('#bookings').hidden = tab !== 'bookings'; $('[data-for=bookings]').hidden = tab !== 'bookings'; $('#talks').hidden = tab !== 'talks'
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === filter))
  const shown = data.bookings.filter((b) => filter === 'all' || (filter === 'open' ? open.includes(b) : !open.includes(b)))
  $('#bookings').replaceChildren(...(shown.length ? shown.map(booking) : [el('li', { className: 'empty', textContent: filter === 'open' ? 'No bookings waiting. New ones from the website appear here.' : 'Nothing here yet.' })]))
  $('#talks').replaceChildren(...(data.talks.length ? data.talks.map(talk) : [el('li', { className: 'empty', textContent: 'No AI enquiries yet.' })]))
}
$$('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; show() }))
$$('[data-filter]').forEach((b) => b.addEventListener('click', () => { filter = b.dataset.filter; show() }))

const STATUS = { new: 'New', confirmed: 'Confirmed', done: 'Done', cancelled: 'Cancelled' }
function booking(b) {
  const message = `Namaskaram ${b.name} garu, this is Pooja Beauty Parlour. We got your request for ${b.service} on ${pretty(b.day)} (${b.time.toLowerCase()}). What time suits you?`
  const status = el('select', { ariaLabel: 'Status' }, ...Object.entries(STATUS).map(([v, t]) => el('option', { value: v, textContent: t, selected: v === b.status })))
  status.addEventListener('change', async () => { await change(() => call('booking', { method: 'POST', id: b.id, body: { status: status.value } })); b.status = status.value; show() })
  const remove = el('button', { className: 'plain danger', type: 'button', textContent: 'Delete' })
  remove.addEventListener('click', async () => { if (!confirm(`Delete the booking of ${b.name}?`)) return; await change(() => call('booking', { method: 'DELETE', id: b.id })); data.bookings = data.bookings.filter((x) => x !== b); show() })
  return el('li', { className: `card ${b.status}` },
    el('div', { className: 'head' }, el('strong', { textContent: b.name }), el('span', { className: `chip ${b.status}`, textContent: STATUS[b.status] })),
    el('p', { className: 'what' }, el('b', { textContent: b.service }), ` · ${pretty(b.day)}, ${b.time.toLowerCase()}`, b.day < today && b.status === 'new' ? el('em', { textContent: ' (this day has passed)' }) : null),
    b.note ? el('p', { className: 'note', textContent: `“${b.note}”` }) : null,
    el('p', { className: 'soft', textContent: `Asked on ${when(b.made)}` }),
    el('div', { className: 'does' },
      el('a', { className: 'go', href: `https://wa.me/${digits(b.phone)}?text=${encodeURIComponent(message)}`, target: '_blank', rel: 'noopener', textContent: 'WhatsApp' }),
      el('a', { className: 'b', href: `tel:${b.phone}`, textContent: `Call ${b.phone.replace(/^\+91/, '')}` }), status, remove))
}

const TALK = { new: 'New', called: 'Called', won: 'Booked', closed: 'Closed' }
function talk(t) {
  const said = t.lines.filter((l) => l.who === 'visitor').map((l) => l.text).join(' · ')
  const status = el('select', { ariaLabel: 'Status' }, ...Object.entries(TALK).map(([v, x]) => el('option', { value: v, textContent: x, selected: v === t.status })))
  status.addEventListener('change', async () => { await change(() => call('talk', { method: 'POST', id: t.id, body: { status: status.value } })); t.status = status.value })
  const lines = el('details', {}, el('summary', { textContent: 'What was said' }), el('ol', {}, ...t.lines.map((l) => el('li', { className: l.who, textContent: `${l.who === 'ai' ? 'AI' : 'Visitor'}: ${l.text}` }))))
  return el('li', { className: 'card' },
    el('div', { className: 'head' }, el('strong', { textContent: t.name || (t.phone ? 'No name given' : 'Visitor') }), el('span', { className: 'chip', textContent: { call: 'Voice', chat: 'Typed', form: 'Number left' }[t.kind] ?? t.kind })),
    el('p', { className: 'what', textContent: t.summary?.summary || t.wants || said || 'Left a number.' }),
    el('p', { className: 'soft', textContent: when(t.started) }),
    t.lines.length ? lines : null,
    el('div', { className: 'does' },
      t.phone ? el('a', { className: 'go', href: `https://wa.me/${digits(t.phone)}`, target: '_blank', rel: 'noopener', textContent: 'WhatsApp' }) : null,
      t.phone ? el('a', { className: 'b', href: `tel:${t.phone}`, textContent: `Call ${t.phone.replace(/^\+91/, '')}` }) : null, status))
}

async function change(job) {
  if (example) return
  try { await job() } catch (err) { if (err.code === 'login') showLogin('Please sign in again.'); else alert('Could not save. Please try again.'); throw err }
}

/** Made-up bookings, clearly marked, so the owner can see the page before any real ones come in. */
function sample() {
  const day = (n) => new Date(Date.now() + 5.5 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10), now = Date.now()
  return {
    ai: true,
    bookings: [
      { id: 'a', name: 'Example: Sravani', phone: '+919876500001', service: 'Bridal makeup', day: day(12), time: 'Morning', note: 'Wedding on this day, muhurtham at 11. Also need saree draping.', status: 'new', made: now - 3_600_000 },
      { id: 'b', name: 'Example: Keerthi', phone: '+919876500002', service: 'Engagement / reception look', day: day(4), time: 'Evening', note: '', status: 'confirmed', made: now - 86_400_000 },
      { id: 'c', name: 'Example: Divya', phone: '+919876500003', service: 'Haircut', day: day(1), time: 'Afternoon', note: 'Long layers like the photo on Instagram.', status: 'new', made: now - 7_200_000 },
      { id: 'd', name: 'Example: Anusha', phone: '+919876500004', service: 'Academy admission enquiry', day: day(2), time: 'Morning', note: 'When does the next batch start?', status: 'confirmed', made: now - 2 * 86_400_000 },
      { id: 'e', name: 'Example: Pavani', phone: '+919876500005', service: 'Nail art', day: day(-3), time: 'Evening', note: '', status: 'done', made: now - 6 * 86_400_000 },
    ],
    talks: [
      { id: 't1', kind: 'chat', name: 'Example: Harika', phone: '+919876500006', started: now - 5_400_000, status: 'new', wants: '', summary: { summary: 'Asked about bridal makeup for a wedding in February and wants a call about the trial.' },
        lines: [{ who: 'visitor', text: 'Feb lo naa pelli, bridal makeup trial untunda?' }, { who: 'ai', text: 'Congratulations! Jalaja garu bridal trial gurinchi cheptaru. Mee number box lo type cheyyandi, aame call chestaru.' }] },
      { id: 't2', kind: 'form', name: 'Example: Manasa', phone: '+919876500007', started: now - 26 * 3_600_000, status: 'called', wants: 'Saree draping for a function', summary: null, lines: [] },
    ],
  }
}

load()
