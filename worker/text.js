/** "+919398438637", or null. Ten digits are read as an Indian mobile number. */
export function phoneNumber(raw) {
  const text = String(raw ?? '').trim()
  const digits = text.replace(/\D/g, '')
  if (/^(?:0|91)?[6-9]\d{9}$/.test(digits) && !(text.startsWith('+') && !digits.startsWith('91'))) return `+91${digits.slice(-10)}`
  return text.startsWith('+') && /^[1-9]\d{7,14}$/.test(digits) && !digits.startsWith('91') ? `+${digits}` : null
}

/** Phone numbers and emails are not sent to Google. */
export const withoutContacts = (text) => text
  .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
  .replace(/(?:\+?\d[\s-]?){8,14}/g, '[number] ')
