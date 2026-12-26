import assert from 'node:assert/strict'
import test from 'node:test'
import { findProblem, scriptOf } from '../public/agent/guard.js'
import { CLIENTS, greeting } from '../worker/clients.js'
import { buildPrompt } from '../worker/prompt.js'
import { phoneNumber, withoutContacts } from '../worker/text.js'

test('amounts that are not on the price list are stopped', () => {
  for (const said of ['Website 2,999 రూపాయల నుంచి start అవుతుంది.', 'ఐదు వేల రూపాయలకి చేస్తాం.', 'Rs. 1,999 only', 'It costs 5000',
    'పని ఖర్చు 10 వేలు అవుతుంది', 'పని ఖర్చు పది వేలు అవుతుంది', 'पाँच हज़ार रुपये में हो जाएगा', 'website 10 thousand rupees', '₹500']) {
    assert.equal(findProblem(said, [])?.kind, 'price', said)
  }
  assert.equal(findProblem('Starting price 2,999 rupees.', [2999]), null)
  assert.equal(findProblem('Starting price 3,999 rupees.', [2999])?.kind, 'price')
})

test('discounts, guarantees and invented clients are stopped, honest refusals are not', () => {
  for (const said of ['20% off today', 'డిస్కౌంట్ ఇస్తాం', 'We guarantee results', 'गारंटी है', 'Our clients include Apollo']) {
    assert.equal(findProblem(said, [])?.kind, 'promise', said)
  }
  for (const said of ['We work 24 hours, 7 days.', '100 customers వస్తారు', 'Discount గురించి నేను చెప్పలేను, లేదు', 'I cannot guarantee that.',
    'ధర మీ పనిని బట్టి ఉంటుంది. Sai Kumar గారు చెప్తారు.', 'We make websites, e.g. for clinics.']) {
    assert.equal(findProblem(said, []), null, said)
  }
})

test('the good part before a problem is kept, and an unfinished number waits', () => {
  assert.equal(findProblem('హా అండి. ₹500 అవుతుంది.', []).before, 'హా అండి.')
  assert.equal(findProblem('starting price 2,99', [2999], true), null)
  assert.equal(findProblem('starting price 2,99 rupees', [2999], true)?.kind, 'price')
})

test('phone numbers', () => {
  for (const [raw, out] of [['98765 43210', '+919876543210'], ['+91 98765-43210', '+919876543210'], ['09876543210', '+919876543210'],
    ['+1 415 555 0100', '+14155550100'], ['12345', null], ['5398438637', null], ['+91 12345 67890', null], ['', null], [null, null]]) {
    assert.equal(phoneNumber(raw), out, String(raw))
  }
})

test('numbers and emails are not sent to Google', () => {
  const out = withoutContacts('call 98765 43210 or a.b@site.in, budget 5000')
  assert.ok(!/\d{5}/.test(out.replace(/\s/g, '').replace('5000', '')) && !out.includes('@') && out.includes('5000'))
})

test('every client says it is an AI and has complete facts', () => {
  for (const client of Object.values(CLIENTS)) {
    for (const lang of ['te', 'hi', 'en']) {
      assert.match(greeting(client, lang), /\bAI\b/)
      assert.equal(findProblem(greeting(client, lang), client.prices.map((p) => p.inr)), null)
      const prompt = buildPrompt(client, { voice: true, lang, control: 'CALL-1' })
      assert.ok(prompt.includes(client.owner) && !prompt.includes('undefined') && prompt.length < 6000)
    }
  }
  assert.equal(scriptOf('నమస్కారం sir'), 'te')
})

test('a badly pasted key is tidied', async () => {
  const { tidyKey } = await import('../worker/gemini.js')
  for (const pasted of ['abc-123', ' abc-123\n', '"abc-123"', 'GEMINI_API_KEY="abc-123" ']) assert.equal(tidyKey(pasted), 'abc-123')
})

test('the Pooja booking form offers exactly what the server accepts', async () => {
  const { readFile } = await import('node:fs/promises')
  const html = await readFile(new URL('../pooja/index.html', import.meta.url), 'utf8')
  const form = html.slice(html.indexOf('<form id="booking"'), html.indexOf('</form>'))
  const offered = [...form.matchAll(/<option>([^<]+)<\/option>/g)].map((m) => m[1].replace(/&amp;/g, '&'))
  const times = [...form.matchAll(/name="time" value="([^"]+)"/g)].map((m) => m[1])
  assert.deepEqual(offered, CLIENTS.pooja.booking.services)
  assert.deepEqual(times, CLIENTS.pooja.booking.times)
  for (const m of html.matchAll(/data-book="([^"]+)"/g)) assert.ok(CLIENTS.pooja.booking.services.includes(m[1]), m[1])
  const prompt = buildPrompt(CLIENTS.pooja, { voice: false, lang: 'te' })
  assert.ok(prompt.includes('Book an appointment') && prompt.includes('occasion'))
})
