import { NextResponse } from "next/server"
import { z } from "zod"
import { buildWhatsAppMessage, normalisePhone } from "@/lib/start-funnel"

const schema = z.object({
  kind: z.string().trim().min(2).max(80),
  volume: z.string().trim().min(1).max(40),
  pain: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(80),
  business: z.string().trim().max(120),
  phone: z.string().trim().min(7).max(24),
  ref: z.string().regex(/^S-[A-Z0-9]{5}$/),
  via: z.enum(["whatsapp", "callback"]),
})

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 })

  const lead = parsed.data
  const phone = normalisePhone(lead.phone)
  if (!phone) return NextResponse.json({ error: "Invalid phone number" }, { status: 400 })

  try {
    const key = process.env.RESEND_API_KEY
    const to = process.env.DEMO_EMAIL
    if (key && to) {
      const { Resend } = await import("resend")
      const rows: [string, string][] = [
        ["Ref", lead.ref],
        ["Wants", lead.via === "callback" ? "Us to message them first" : "Opened WhatsApp to message us"],
        ["Name", lead.name],
        ["Business", lead.business || "Not given"],
        ["WhatsApp", `+${phone}`],
        ["Kind of business", lead.kind],
        ["Chats a day", lead.volume],
        ["Biggest problem", lead.pain],
      ]
      await new Resend(key).emails.send({
        from: "Dailzero Leads <noreply@dailzero.com>",
        to,
        subject: `[Start] ${lead.name}, ${lead.kind} (${lead.ref})`,
        html: `
          <h2>New lead from the start page</h2>
          <table cellpadding="8" style="border-collapse:collapse">
            ${rows.map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${escapeHtml(v)}</td></tr>`).join("")}
          </table>
          <p><a href="https://wa.me/${phone}">Open their WhatsApp chat</a></p>
          <h3 style="margin-top:16px">The message they were given</h3>
          <p>${escapeHtml(buildWhatsAppMessage(lead, lead.ref))}</p>
        `,
      })
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[POST /api/start/lead]", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
