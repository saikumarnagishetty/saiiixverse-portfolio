import { DurableObject } from 'cloudflare:workers'

const DAY = 86_400_000
const KEEP_WITHOUT_NUMBER = 30 * DAY
const KEEP_LEADS = 365 * DAY
export const LOGIN_HOURS = 12
/** The limits follow the Indian day. */
export const today = (later = 0) => new Date(Date.now() + 5.5 * 3_600_000 + later * DAY).toISOString().slice(0, 10)

/** One store per business: its conversations, its leads and today's counts. */
export class AgentStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS talks (
        id TEXT PRIMARY KEY, kind TEXT, visitor TEXT, lang TEXT, page TEXT, test INTEGER, control TEXT,
        started INTEGER, updated INTEGER, seconds INTEGER DEFAULT 0, lines TEXT DEFAULT '[]', closed INTEGER DEFAULT 0,
        summary TEXT, name TEXT DEFAULT '', phone TEXT DEFAULT '', wants TEXT DEFAULT '', status TEXT DEFAULT 'new');
      CREATE INDEX IF NOT EXISTS by_time ON talks (started);
      CREATE TABLE IF NOT EXISTS counts (day TEXT, what TEXT, n INTEGER, PRIMARY KEY (day, what));
      CREATE TABLE IF NOT EXISTS logins (token TEXT PRIMARY KEY, until INTEGER);
      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY, made INTEGER, service TEXT, day TEXT, time TEXT, name TEXT, phone TEXT, note TEXT DEFAULT '',
        page TEXT DEFAULT '', status TEXT DEFAULT 'new');
      CREATE INDEX IF NOT EXISTS bookings_by_day ON bookings (day);`)
  }

  /** Counts one use of each, or refuses all of them. `limits`: [[what, most], ...] */
  use(limits) {
    const day = today()
    const full = limits.find(([what, most]) => this.count(what, day) >= most)
    if (full) return full[0].split(':')[0]
    for (const [what] of limits) {
      this.sql.exec('INSERT INTO counts VALUES (?, ?, 1) ON CONFLICT (day, what) DO UPDATE SET n = n + 1', day, what)
    }
    return null
  }

  count(what, day = today()) {
    return this.sql.exec('SELECT n FROM counts WHERE day = ? AND what = ?', day, what).toArray()[0]?.n ?? 0
  }

  start({ id, kind, visitor, lang, page, test, control }) {
    this.tidy()
    const now = Date.now()
    this.sql.exec('INSERT INTO talks (id, kind, visitor, lang, page, test, control, started, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id, kind, visitor, lang, page, test ? 1 : 0, control ?? '', now, now)
  }

  talk(id) {
    const row = this.sql.exec('SELECT * FROM talks WHERE id = ?', id).toArray()[0]
    return row && { ...row, lines: JSON.parse(row.lines), summary: row.summary && JSON.parse(row.summary) }
  }

  addLines(id, lines) {
    const talk = this.talk(id)
    if (!talk) return null
    talk.lines = [...talk.lines, ...lines].slice(-120)
    this.sql.exec('UPDATE talks SET lines = ?, updated = ? WHERE id = ?', JSON.stringify(talk.lines), Date.now(), id)
    return talk
  }

  /** The transcript of a voice call. It can be sent more than once: the longest one stays. */
  saveCall(id, lines, seconds) {
    const talk = this.talk(id)
    if (!talk || talk.kind !== 'call' || Date.now() - talk.started > DAY) return null
    if (lines.length >= talk.lines.length) {
      this.sql.exec('UPDATE talks SET lines = ?, seconds = ?, updated = ? WHERE id = ?',
        JSON.stringify(lines), Math.max(talk.seconds, seconds), Date.now(), id)
    }
    return this.talk(id)
  }

  /** True once for each conversation length, so a summary is not made twice for the same words. */
  claimSummary(id) {
    const talk = this.talk(id)
    if (!talk || !talk.lines.some((l) => l.who === 'visitor') || talk.closed === talk.lines.length) return false
    this.sql.exec('UPDATE talks SET closed = ? WHERE id = ?', talk.lines.length, id)
    return true
  }

  /** The AI was busy: the next save may try again. */
  releaseSummary(id) { this.sql.exec('UPDATE talks SET closed = 0 WHERE id = ?', id) }

  saveSummary(id, summary) {
    this.sql.exec('UPDATE talks SET summary = ? WHERE id = ?', JSON.stringify(summary), id)
  }

  saveContact(id, { name, phone, wants }) {
    this.sql.exec('UPDATE talks SET name = ?, phone = ?, wants = ?, updated = ? WHERE id = ?', name, phone, wants, Date.now(), id)
  }

  list() {
    this.tidy()
    const rows = this.sql.exec('SELECT id, kind, lang, page, test, started, seconds, lines, summary, name, phone, wants, status FROM talks ORDER BY started DESC LIMIT 500').toArray()
    return {
      talks: rows.map((r) => ({ ...r, test: Boolean(r.test), lines: JSON.parse(r.lines), summary: r.summary && JSON.parse(r.summary) }))
        .filter((r) => r.phone || r.lines.some((l) => l.who === 'visitor')),
      today: { calls: this.count('calls'), messages: this.count('messages') },
    }
  }

  setStatus(id, status) { this.sql.exec('UPDATE talks SET status = ? WHERE id = ?', status, id) }

  /** A booking asked for on the website. The owner confirms it. */
  saveBooking({ id, service, day, time, name, phone, note, page }) {
    this.tidy()
    this.sql.exec('INSERT INTO bookings (id, made, service, day, time, name, phone, note, page) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id, Date.now(), service, day, time, name, phone, note, page)
  }

  /** Open ones first, the nearest day first. */
  bookings() {
    return this.sql.exec("SELECT id, made, service, day, time, name, phone, note, status FROM bookings ORDER BY status IN ('done', 'cancelled'), day, made LIMIT 500").toArray()
  }

  setBooking(id, status) { this.sql.exec('UPDATE bookings SET status = ? WHERE id = ?', status, id) }

  removeBooking(id) { this.sql.exec('DELETE FROM bookings WHERE id = ?', id) }

  remove(id) { this.sql.exec('DELETE FROM talks WHERE id = ?', id) }

  login(token) {
    this.sql.exec('DELETE FROM logins WHERE until < ?', Date.now())
    this.sql.exec('INSERT INTO logins VALUES (?, ?)', token, Date.now() + LOGIN_HOURS * 3_600_000)
  }

  loggedIn(token) { return this.sql.exec('SELECT 1 FROM logins WHERE token = ? AND until > ?', token, Date.now()).toArray().length > 0 }

  logout(token) { this.sql.exec('DELETE FROM logins WHERE token = ?', token) }

  tidy() {
    this.sql.exec("DELETE FROM talks WHERE (phone = '' AND started < ?) OR started < ?", Date.now() - KEEP_WITHOUT_NUMBER, Date.now() - KEEP_LEADS)
    this.sql.exec('DELETE FROM counts WHERE day < ?', today())
    this.sql.exec('DELETE FROM bookings WHERE made < ?', Date.now() - KEEP_LEADS)
  }
}
