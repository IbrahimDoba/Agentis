// Shared by the /start page (client) and its lead route (server), so it must
// stay free of db and server-only imports.

// Digits only, the form wa.me expects.
export const SALES_WHATSAPP = "2348163807158"

export const BUSINESS_KINDS = [
  "Fashion and clothing",
  "Food and drinks",
  "Beauty and skincare",
  "Phones and gadgets",
  "Real estate",
  "Services",
] as const

export const OTHER_KIND = "Other"

// "Other" is only a way to reach the text box: what they type is what we keep.
export function resolveBusinessKind(kind: string, other: string): string {
  return kind === OTHER_KIND ? other.trim() : kind
}

export const CHAT_VOLUMES = ["Under 10", "10 to 50", "50 to 200", "Over 200"] as const

export const PAINS = [
  "Replying fast enough",
  "Answering the same questions",
  "Following up quiet customers",
  "Messages that come at night",
  "Chats from my ads",
] as const

export interface FunnelAnswers {
  kind: string
  volume: string
  pain: string
  name: string
  business: string
  phone: string
}

// Nigerian numbers are typed three ways (0803…, 803…, +234803…); anything else
// is kept as typed so a customer abroad is not turned away. Returns null when
// it cannot be a phone number at all.
export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "")
  if (/^0\d{10}$/.test(digits)) return `234${digits.slice(1)}`
  if (/^[789]\d{9}$/.test(digits)) return `234${digits}`
  if (digits.length >= 10 && digits.length <= 15 && !digits.startsWith("0")) return digits
  return null
}

// Unambiguous characters only: the code is read off a chat and typed into a search box.
const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

export function makeRef(random: () => number = Math.random): string {
  let code = ""
  for (let i = 0; i < 5; i++) code += REF_ALPHABET[Math.floor(random() * REF_ALPHABET.length)]
  return `S-${code}`
}

function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

// The first message the visitor sends us. Written in their voice, and it
// carries the ref so the chat can be matched to the form they filled.
export function buildWhatsAppMessage(a: FunnelAnswers, ref: string): string {
  const who = a.business.trim() ? `${a.name.trim()} from ${a.business.trim()}` : a.name.trim()
  return [
    `Hi Dailzero, I'm ${who}.`,
    `I run a ${lowerFirst(a.kind.trim())} business and get ${lowerFirst(a.volume)} customer chats a day.`,
    `My biggest problem is ${lowerFirst(a.pain)}.`,
    `I'd like an AI agent for my WhatsApp. (Ref ${ref})`,
  ].join(" ")
}

export function buildWhatsAppUrl(a: FunnelAnswers, ref: string): string {
  return `https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(buildWhatsAppMessage(a, ref))}`
}
