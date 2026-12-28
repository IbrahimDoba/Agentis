import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { sendMedia, type MediaKind } from "@/lib/meta/cloud-api"
import { resolveNumberContext } from "@/lib/meta/routing"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const KINDS: MediaKind[] = ["image", "video", "document"]

// Media counterpart to /api/meta/internal/send. Same reason for existing: the
// orchestrator runs the turn but the connected business's token is encrypted
// with a key only this service holds.
//
// Before this route, the media tools dispatched unconditionally to the Baileys
// worker, which picks its socket by agentId — so a product photo asked for on a
// Cloud API number went out over that agent's Baileys number instead, from a
// number the customer had never seen.
export async function POST(req: NextRequest) {
  const expected = process.env.ORCHESTRATOR_API_KEY
  const provided = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "")
  if (!expected || provided !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json().catch(() => null)
  const conversationId = typeof body?.conversationId === "string" ? body.conversationId : ""
  const to = typeof body?.to === "string" ? body.to.replace(/\D/g, "") : ""
  const mediaUrl = typeof body?.mediaUrl === "string" ? body.mediaUrl : ""
  const caption = typeof body?.caption === "string" ? body.caption.trim() : ""
  const fileName = typeof body?.fileName === "string" ? body.fileName : ""
  const kind: MediaKind = KINDS.includes(body?.kind) ? body.kind : "image"

  if (!conversationId || !to || !mediaUrl) {
    return NextResponse.json(
      { error: "conversationId, to and mediaUrl are required" },
      { status: 400 }
    )
  }

  const conversation = await db.conversation.findUnique({
    where: { id: conversationId },
    select: { metaPhoneNumberId: true, channel: true },
  })
  if (!conversation || conversation.channel !== "meta" || !conversation.metaPhoneNumberId) {
    return NextResponse.json({ error: "Not a Meta conversation" }, { status: 400 })
  }

  const context = await resolveNumberContext(conversation.metaPhoneNumberId)
  if (!context) {
    return NextResponse.json(
      { error: `No connection for phone_number_id ${conversation.metaPhoneNumberId}` },
      { status: 400 }
    )
  }

  try {
    const sent = await sendMedia(
      to,
      { mediaUrl, kind, caption: caption || undefined, fileName: fileName || undefined },
      { phoneNumberId: context.phoneNumberId, accessToken: context.accessToken }
    )
    return NextResponse.json({ ok: true, waMessageId: sent.waMessageId })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Send failed"
    console.error("[meta/internal/send-media] failed:", message)
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
