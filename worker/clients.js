/**
 * One entry per business. The website button says which one it is with data-client="...".
 * Everything the agent may say about a business is in its entry; anything else is "the owner will confirm".
 */
export const CLIENTS = {
  saiiixverse: {
    name: 'saiiiXverse',
    spoken: 'saiiiXverse',
    owner: 'Sai Kumar',
    about: 'A digital services and AI automation studio in Warangal, Telangana, India, run by Sai Kumar Nagishetty.',
    // Websites that may show this client's button, besides the site this Worker runs on.
    origins: [],
    services: [
      ['Business websites', 'fast, mobile-friendly websites that bring in enquiries'],
      ['Premium 3D websites', 'interactive 3D websites with motion'],
      ['AI chatbots', 'answer customer questions on a website day and night'],
      ['AI receptionist', 'handles enquiries and appointment requests'],
      ['AI voice agents', 'talk to customers in a natural voice, like this one'],
      ['WhatsApp automation', 'automatic replies, reminders and follow-ups on WhatsApp'],
      ['Instagram DM automation', 'instant replies to DMs and comments'],
      ['Appointment booking', 'online booking with time slots and reminders'],
      ['Business management software', 'custom tools for billing, inventory, customers and staff'],
      ['Reel editing', 'cinematic reels with captions and sound'],
      ['Social media management', 'content planning and posting'],
      ['AI advertisement videos', 'ad videos made with AI visuals and voiceovers'],
      ['Data dashboards', 'show sales, customers and growth at a glance'],
    ],
    // Exact amounts the agent may say, for example { name: 'Basic website', inr: 2999, note: 'starting price' }.
    // While this is empty the agent never says an amount: the owner gives the price.
    prices: [],
    facts: [
      'The first consultation is free.',
      'Running costs such as hosting and AI usage are separate from the setup fee.',
      'The AI agents can speak Telugu, Hindi and English.',
      'Sai Kumar confirms the price and the delivery time after understanding the work.',
    ],
    limits: { callSeconds: 120, callsPerVisitor: 3, callsPerDay: 30, messagesPerVisitor: 40, messagesPerDay: 300 },
    voice: 'Kore',
  },
}

/** While testing, one person makes all the calls. */
export const TEST_LIMITS = { callsPerVisitor: 25, callsPerDay: 60, messagesPerVisitor: 150, messagesPerDay: 400 }

export const greeting = (client, lang) => ({
  te: `నమస్కారం, నేను ${client.spoken} AI assistant ని. మీకు ఏ విధంగా సహాయం చేయగలను?`,
  hi: `नमस्ते, मैं ${client.spoken} की AI assistant हूँ। मैं आपकी क्या मदद कर सकती हूँ?`,
  en: `Hello, I'm the ${client.spoken} AI assistant. How can I help you?`,
}[lang])
