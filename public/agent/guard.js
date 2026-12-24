/**
 * Checks what the AI says before the visitor hears or reads it: no amounts that are not on the
 * price list, no discounts, no guarantees, no invented clients. Used by the button (voice) and
 * by the Worker (chat).
 */
const CURRENCY = '(?:₹|\\brs\\b\\.?|\\binr\\b|\\brupees?\\b|\\brupay(?:a|alu)?\\b|రూపాయ[\\u0c00-\\u0c7f]*|రూపీ[\\u0c00-\\u0c7f]*|రూ\\.|रुपय[\\u0900-\\u097f]*|रुपए|रुपये|रु\\.)'
const SCALE = '(?:k\\b|thousand|hazaa?r|వేలు|వేల|हज़ार|हजार|lakhs?|lacs?|లక్షలు|లక్షల|లక్ష|लाख)'
const NUM = '(\\d[\\d,]*(?:\\.\\d+)?)'
const AMOUNTS = [
  new RegExp(`${CURRENCY}\\s*${NUM}(?:\\s*(${SCALE}))?`, 'gi'),
  new RegExp(`${NUM}\\s*(${SCALE})?\\s*${CURRENCY}`, 'gi'),
]
const SCALED = new RegExp(`${NUM}\\s*(${SCALE})`, 'gi')
const GROUPED = /(?<![\d,])(\d{1,3}(?:,\d{2,3})+)(?![\d,])/g
const BARE = /(?<![\d,.])(\d{3,7})(?![\d,]|\s?\d)/g
const PRICE_TALK = /\b(price|cost|costs|charge|charges|only|starting|starts|rate|fee|budget)\b|ధర|ఖర్చు|కీమత్|ఛార్జ్|కి చేస్త|कीमत|दाम|खर्च/i
const HAS_CURRENCY = new RegExp(CURRENCY, 'i')
// "two thousand rupees": an amount in words cannot be compared with the list, so it is refused.
const IN_WORDS = /\b(hundred|thousand|lakhs?|hazaa?r|vela|vandala)\b|వేల|వెయ్యి|వంద|లక్ష|हज़ार|हजार|(?<![\u0900-\u097f])सौ|लाख/i
const LAKH = /lakh|lac|లక్ష|लाख/i
const DISCOUNT = /discount|% ?off|percent off|concession|తగ్గింపు|డిస్కౌంట్|రాయితీ|डिस्काउंट|छूट/i
const GUARANTEE = /guarantee|గ్యారంటీ|గ్యారెంటీ|गारंटी/i
const CLIENTS = /our clients? (like|such as|include)|we (have )?worked (with|for) [A-Z]|customers? (said|say) |testimonial/i
const NOT = /\b(no|not|can't|cannot|don't|never|ledu|ledhu|kaadu|nahi|nahin)\b|లేదు|లేవు|కాదు|లేను|नहीं/i

/** What is said instead. */
export const safeWords = (kind, lang, owner) => ({
  price: {
    te: `ధర మీ పనిని బట్టి ఉంటుంది. ${owner} గారు మీకు clear గా చెప్తారు.`,
    hi: `कीमत काम पर निर्भर करती है। ${owner} जी आपको साफ़ बता देंगे।`,
    en: `The price depends on the work. ${owner} will tell you exactly.`,
  },
  promise: {
    te: `దాని గురించి నేను మాట ఇవ్వలేను. ${owner} గారు మీకు చెప్తారు.`,
    hi: `इसके बारे में मैं वादा नहीं कर सकती। ${owner} जी आपको बता देंगे।`,
    en: `I can't promise that. ${owner} will tell you.`,
  },
}[kind][lang])

const value = (raw, scale) => Math.round(parseFloat(raw.replace(/,/g, '')) * (scale ? (LAKH.test(scale) ? 1e5 : 1e3) : 1))

function amounts(text) {
  const found = new Map() // position -> amount, so one number is read once
  for (const re of AMOUNTS) for (const m of text.matchAll(re)) {
    const at = m.index + m[0].indexOf(m[1])
    if (!found.has(at) || m[2]) found.set(at, value(m[1], m[2]))
  }
  if (PRICE_TALK.test(text)) for (const m of text.matchAll(SCALED)) if (!found.has(m.index)) found.set(m.index, value(m[1], m[2]))
  const bare = [...text.matchAll(GROUPED), ...(PRICE_TALK.test(text) ? text.matchAll(BARE) : [])]
  for (const m of bare) if (![...found.keys()].some((at) => Math.abs(at - m.index) < 2)) found.set(m.index, value(m[1]))
  return [...found.values()].filter((n) => n > 0)
}

// Not after "Rs." or "Dr.", so an amount is never cut off from its currency.
const sentences = (text) => text.split(/(?<=[.!?।])(?<!\b(?:rs|dr|mr|no)\.)(?<!రూ\.)(?<!रु\.)\s+/i).map((s) => s.trim()).filter(Boolean)

function checkSentence(s, allowed) {
  if (amounts(s).some((n) => !allowed.includes(n))) return 'price'
  if ((HAS_CURRENCY.test(s) || PRICE_TALK.test(s)) && IN_WORDS.test(s) && !/\d/.test(s)) return 'price'
  if ((DISCOUNT.test(s) || GUARANTEE.test(s)) && !NOT.test(s)) return 'promise'
  if (CLIENTS.test(s)) return 'promise'
  return null
}

/**
 * Returns null, or { kind, before } for the first problem: `before` is the part that was fine.
 * While speech is still arriving (running), a number at the very end waits for its next digits.
 */
export function findProblem(text, allowed = [], running = false) {
  let at = 0
  const list = sentences(text)
  for (const [i, s] of list.entries()) {
    const kind = checkSentence(s, allowed)
    if (kind) {
      const open = running && i === list.length - 1 && !checkSentence(s.replace(/[\s₹]*[\d,.]*$/, ''), allowed)
      if (!open) return { kind, before: text.slice(0, text.indexOf(s, at)).trim() }
    }
    at = text.indexOf(s, at) + s.length
  }
  return null
}

export function scriptOf(text) {
  const te = (text.match(/[\u0c00-\u0c7f]/g) ?? []).length
  const hi = (text.match(/[\u0900-\u097f]/g) ?? []).length
  return te > hi ? 'te' : hi ? 'hi' : 'en'
}
