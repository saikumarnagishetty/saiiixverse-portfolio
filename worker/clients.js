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
  pooja: {
    name: 'Pooja Beauty Parlour & Academy',
    spoken: 'Pooja Beauty Parlour',
    owner: 'Jalaja garu',
    about: 'A beauty parlour and ISO certified beauty training academy in Warangal, Telangana, run by Jalaja, a certified makeup artist and beautician. Known for bridal makeup.',
    origins: [],
    live: true, // its button shows for every visitor, whatever AGENT_MODE says
    geminiKey: 'POOJA_GEMINI_API_KEY', // the parlour's own Gemini key. Until it is added, the button takes a name and number
    dashboard: 'POOJA_DASHBOARD_PASSWORD', // Jalaja garu's own password for /pooja/dashboard/
    approach: 'First learn the occasion (wedding, engagement, a function, a haircut, a course) and the date if there is one. Then suggest the one service that fits.',
    // Only what the parlour itself says on Instagram. Anything else: Jalaja garu confirms.
    services: [
      ['Bridal makeup', 'complete bridal makeovers for the wedding day, the parlour\'s speciality'],
      ['Engagement and reception looks', 'from soft minimal glam to a full South Indian engagement look'],
      ['Haircuts', 'stylish cuts such as long layers'],
      ['Hair styling', 'hair dressing and hairstyles for weddings and functions'],
      ['Saree pleating and draping', 'neat pleats and a perfect drape'],
      ['Nail art', 'trendy and elegant nail art, newly available'],
      ['Baby makeover', 'gentle glam for little ones on birthdays'],
      ['Beauty training academy', 'ISO certified academy that has trained more than 200 students; students learn on real makeovers in class'],
    ],
    prices: [],
    facts: [
      'The parlour is at H.No 16-3-902, Fort Road, Vidya Nagar Colony, Khila Warangal, Telangana 506002. The map and a Get directions button are in the Visit section of this page.',
      'Open every day, 10:30 AM to 8:00 PM.',
      'Visitors can ask for a booking with the "Book an appointment" button on this page. Jalaja garu then confirms the time by phone or WhatsApp.',
      'The phone and WhatsApp number is shown on this page.',
      'The price depends on the look and the work. Jalaja garu tells the price.',
    ],
    // What the booking form may send. The parlour's hours are not known yet, so visitors pick a part of the day.
    booking: {
      services: ['Bridal makeup', 'Engagement / reception look', 'Haircut', 'Hair styling', 'Saree draping', 'Nail art', 'Baby makeover', 'Academy admission enquiry', 'Something else'],
      times: ['Morning', 'Afternoon', 'Evening'],
      days: 180,
    },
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
