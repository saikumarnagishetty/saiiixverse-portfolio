import { findProblem, safeWords, scriptOf } from '../public/agent/guard.js'
import { greeting } from './clients.js'
import { buildPrompt, SUMMARY_PROMPT, SUMMARY_SCHEMA } from './prompt.js'
import { withoutContacts } from './text.js'

const VOICE_MODELS = ['gemini-live-1', 'gemini-3.8-live', 'gemini-3.1-flash-live-preview']
const TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']
const base = (env) => env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta'
const socket = (env) => env.GEMINI_WS || 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained'

/** A pasted key often brings a space, a line break, quotes or its own name along. */
export const tidyKey = (key) => String(key ?? '').trim().replace(/^GEMINI_API_KEY\s*=\s*/, '').replace(/^["'\s]+|["'\s]+$/g, '')

export class AiUnavailable extends Error {}

async function post(env, path, body, ms = 12000) {
  let res
  try {
    res = await fetch(`${base(env)}/${path}`, {
      method: 'POST', headers: { 'x-goog-api-key': tidyKey(env.GEMINI_API_KEY), 'content-type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(ms),
    })
  } catch (e) {
    throw new AiUnavailable(`${path}: ${e.name}`)
  }
  if (!res.ok) {
    const detail = await res.json().then((j) => j.error?.status, () => '')
    throw new AiUnavailable(`${path}: ${res.status} ${detail ?? ''}`)
  }
  return res.json()
}

/**
 * A temporary key for one call. The real key never leaves the Worker, the instructions are locked
 * inside the temporary key, and Google ends the call when it runs out.
 */
export async function openCall(env, client, { lang, control, refused = [] }) {
  const seconds = client.limits.callSeconds
  let problem = 'no voice model left'
  for (const model of VOICE_MODELS.filter((m) => !refused.includes(m))) {
    try {
      const token = await post(env, 'auth_tokens', {
        uses: 1,
        newSessionExpireTime: new Date(Date.now() + 60_000).toISOString(),
        expireTime: new Date(Date.now() + (seconds + 45) * 1000).toISOString(),
        bidiGenerateContentSetup: {
          model: `models/${model}`,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: client.voice } } },
          },
          systemInstruction: { parts: [{ text: buildPrompt(client, { voice: true, lang, control }) }] },
          // The button decides when the visitor starts and stops talking.
          realtimeInputConfig: { automaticActivityDetection: { disabled: true } },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      }, 8000)
      return { model, url: `${socket(env)}?access_token=${encodeURIComponent(token.name)}`, seconds, greeting: greeting(client, lang) }
    } catch (e) {
      problem = e.message
      console.warn('Voice model refused:', e.message)
    }
  }
  throw new AiUnavailable(problem)
}

async function write(env, system, contents, config) {
  let last
  for (const model of TEXT_MODELS) {
    try {
      const out = await post(env, `models/${model}:generateContent`, {
        systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: config,
      })
      const text = out.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim()
      if (text) return text
      last = new AiUnavailable(`${model}: empty reply`)
    } catch (e) {
      last = e
      console.warn('Text model refused:', e.message)
    }
  }
  throw last
}

/** One typed reply. `lines` is the conversation so far, ending with the visitor. */
export async function reply(env, client, lang, lines) {
  const contents = []
  for (const l of lines.slice(-16)) {
    const role = l.who === 'ai' ? 'model' : 'user'
    const text = withoutContacts(l.text)
    if (contents.at(-1)?.role === role) contents.at(-1).parts[0].text += `\n${text}`
    else contents.push({ role, parts: [{ text }] })
  }
  if (contents[0]?.role === 'model') contents.shift()
  const text = (await write(env, buildPrompt(client, { voice: false, lang }), contents, { temperature: 0.6, maxOutputTokens: 800 }))
    .replace(/[*_#`]+/g, '').slice(0, 900)
  const problem = findProblem(text, client.prices.map((p) => p.inr))
  if (!problem) return { text }
  return { text: `${problem.before} ${safeWords(problem.kind, scriptOf(text), client.owner)}`.trim(), blocked: text }
}

export async function summarise(env, lines) {
  const talk = lines.map((l) => `${l.who === 'ai' ? 'ASSISTANT' : 'VISITOR'}: ${withoutContacts(l.text)}`).join('\n')
  const raw = await write(env, SUMMARY_PROMPT, [{ role: 'user', parts: [{ text: `<conversation>\n${talk}\n</conversation>` }] }],
    { temperature: 0.1, maxOutputTokens: 800, responseMimeType: 'application/json', responseSchema: SUMMARY_SCHEMA })
  const s = JSON.parse(raw)
  return Object.fromEntries(Object.keys(SUMMARY_SCHEMA.properties).map((k) => [k, String(s[k] ?? '').slice(0, 600)]))
}
