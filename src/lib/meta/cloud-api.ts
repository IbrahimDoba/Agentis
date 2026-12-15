import crypto from "crypto"

// Thin client for the official Meta WhatsApp Cloud API. Credentials are always
// passed in rather than read from env: every number belongs to a business that
// connected it through Embedded Signup, and each carries its own token.

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v21.0"

export interface MetaConfig {
  phoneNumberId: string
  accessToken: string
}

export interface SendTextResult {
  waMessageId: string | null
  raw: unknown
}

// Send a free-form text via POST /{phone_number_id}/messages. Only delivers
// inside the 24h customer-service window (the customer must have messaged
// first) — which is exactly the inbound→reply flow this harness demonstrates.
export async function sendText(
  to: string,
  body: string,
  // Which number to send AS, always explicit: every number belongs to a
  // business that connected it, and its replies must go out with that
  // business's own credentials.
  from: MetaConfig
): Promise<SendTextResult> {
  const { phoneNumberId, accessToken } = from
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: false, body },
    }),
  })

  const raw = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = (raw as { error?: { message?: string } })?.error?.message || res.statusText
    throw new Error(`Cloud API send failed (${res.status}): ${detail}`)
  }

  const waMessageId =
    (raw as { messages?: Array<{ id?: string }> })?.messages?.[0]?.id ?? null
  return { waMessageId, raw }
}

// GET webhook verification handshake. Meta calls with hub.mode=subscribe and the
// verify token you configured; echo hub.challenge back on a match. Depends only
// on the verify token so you can complete Meta's handshake before the access
// token / app secret are filled in.
export function verifyWebhookChallenge(params: URLSearchParams): string | null {
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN
  if (!verifyToken) throw new Error("Missing Meta env var: META_WEBHOOK_VERIFY_TOKEN")
  const mode = params.get("hub.mode")
  const token = params.get("hub.verify_token")
  const challenge = params.get("hub.challenge")
  if (mode === "subscribe" && token === verifyToken) return challenge
  return null
}

// Validate the X-Hub-Signature-256 header on inbound webhooks. Meta signs the
// RAW request body with the app secret (HMAC-SHA256) — so callers must pass the
// unparsed body string, and we compare in constant time to avoid a timing leak.
export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  if (!signatureHeader?.startsWith("sha256=")) return false
  const appSecret = process.env.META_APP_SECRET
  if (!appSecret) throw new Error("Missing Meta env var: META_APP_SECRET")
  const expected = "sha256=" + crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex")
  const a = Buffer.from(signatureHeader)
  const b = Buffer.from(expected)
  // timingSafeEqual throws on length mismatch, so length-guard first.
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export interface TemplateParam {
  type: "text"
  text: string
}

// Send an approved template via POST /{phone_number_id}/messages.
//
// This is the ONLY way to reach a customer outside the 24-hour service window,
// which is why broadcasts must use it: a free-form send to someone who hasn't
// messaged recently is rejected by Meta, not merely undelivered.
export async function sendTemplate(
  to: string,
  template: { name: string; language: string; params?: TemplateParam[] },
  from: MetaConfig
): Promise<SendTextResult> {
  const { phoneNumberId, accessToken } = from
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "template",
      template: {
        name: template.name,
        language: { code: template.language },
        // Components are omitted entirely when the template has no variables —
        // Meta rejects an empty parameters array.
        ...(template.params?.length
          ? { components: [{ type: "body", parameters: template.params }] }
          : {}),
      },
    }),
  })

  const raw = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = (raw as { error?: { message?: string } })?.error?.message || res.statusText
    throw new Error(`Cloud API template send failed (${res.status}): ${detail}`)
  }

  const waMessageId =
    (raw as { messages?: Array<{ id?: string }> })?.messages?.[0]?.id ?? null
  return { waMessageId, raw }
}

// Mark an inbound message read and show the typing bubble while the AI composes.
// One call does both: Meta ties the typing indicator to the read receipt of a
// specific message rather than exposing it as a standalone endpoint.
//
// Best-effort by design — the caller must not let this fail a reply. The
// indicator expires on its own after ~25 seconds, or when the reply lands.
export async function markReadWithTyping(
  messageId: string,
  from: MetaConfig
): Promise<void> {
  const { phoneNumberId, accessToken } = from
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      status: "read",
      message_id: messageId,
      typing_indicator: { type: "text" },
    }),
  })

  if (!res.ok) {
    const raw = await res.json().catch(() => ({}))
    const detail = (raw as { error?: { message?: string } })?.error?.message || res.statusText
    // Logged, never thrown: a cosmetic indicator must not cost the customer a reply.
    console.warn(`[meta/cloud-api] typing indicator failed (${res.status}): ${detail}`)
  }
}

export type MediaKind = "image" | "video" | "document"

export interface SendMediaInput {
  mediaUrl: string
  kind: MediaKind
  caption?: string
  /** Shown to the recipient for documents; ignored for image and video. */
  fileName?: string
}

// Send an image, video or document via POST /{phone_number_id}/messages.
//
// Meta fetches the URL itself rather than accepting an upload, so the link must
// be publicly reachable for the lifetime of the call — the R2 signed URLs the
// media tools already mint (1 hour) are fine. The alternative is a two-step
// upload to /media for a reusable id, which is only worth it for assets sent
// over and over; these are per-conversation sends.
//
// Like sendText, this only delivers inside the 24-hour customer service window.
export async function sendMedia(
  to: string,
  media: SendMediaInput,
  from: MetaConfig
): Promise<SendTextResult> {
  const { phoneNumberId, accessToken } = from
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`

  // Each kind takes its own object under its own key, and only document
  // carries a filename — sending one on an image is rejected, not ignored.
  const payload: Record<string, unknown> = {
    link: media.mediaUrl,
    ...(media.caption ? { caption: media.caption } : {}),
    ...(media.kind === "document" && media.fileName ? { filename: media.fileName } : {}),
  }

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: media.kind,
      [media.kind]: payload,
    }),
  })

  const raw = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = (raw as { error?: { message?: string } })?.error?.message || res.statusText
    throw new Error(`Cloud API media send failed (${res.status}): ${detail}`)
  }

  const waMessageId =
    (raw as { messages?: Array<{ id?: string }> })?.messages?.[0]?.id ?? null
  return { waMessageId, raw }
}

// Inbound media arrives as an ID, not a URL, and retrieving it is two hops:
// resolve the ID to a short-lived CDN url, then fetch that url — which also
// requires the Authorization header, unlike most CDN links. Returns a data URL
// for the vision pipeline, or null if anything along the way fails.
//
// Capped because the orchestrator refuses an imageDataUrl over 15M characters,
// and base64 inflates by about a third. Oversized media is skipped rather than
// sent and rejected downstream.
const MAX_INBOUND_MEDIA_BYTES = 10 * 1024 * 1024

export async function fetchMediaDataUrl(
  mediaId: string,
  accessToken: string
): Promise<string | null> {
  try {
    const metaRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${mediaId}`,
      { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
    )
    if (!metaRes.ok) {
      console.warn(`[meta/cloud-api] media lookup failed (${metaRes.status}) for ${mediaId}`)
      return null
    }
    const meta = (await metaRes.json()) as {
      url?: string
      mime_type?: string
      file_size?: number
    }
    if (!meta.url) return null
    if (meta.file_size && meta.file_size > MAX_INBOUND_MEDIA_BYTES) {
      console.warn(`[meta/cloud-api] media ${mediaId} too large (${meta.file_size} bytes) — skipped`)
      return null
    }

    // The CDN url is Meta's own and still needs the token; a bare GET 401s.
    const binRes = await fetch(meta.url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    })
    if (!binRes.ok) {
      console.warn(`[meta/cloud-api] media download failed (${binRes.status}) for ${mediaId}`)
      return null
    }

    const buf = Buffer.from(await binRes.arrayBuffer())
    if (buf.byteLength > MAX_INBOUND_MEDIA_BYTES) {
      console.warn(`[meta/cloud-api] media ${mediaId} over cap after download — skipped`)
      return null
    }
    const mime = meta.mime_type?.split(";")[0] || "image/jpeg"
    return `data:${mime};base64,${buf.toString("base64")}`
  } catch (err) {
    console.warn(`[meta/cloud-api] media fetch threw for ${mediaId}:`, err)
    return null
  }
}
