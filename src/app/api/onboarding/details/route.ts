import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { accountDetailsSchema } from "@/lib/validations"
import { sendNewSignupNotification } from "@/lib/email"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const parsed = accountDetailsSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    const errors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? "form")
      if (!errors[field]) errors[field] = issue.message
    }
    return NextResponse.json({ errors }, { status: 400 })
  }

  try {
    const { businessName, businessCategory, phone } = parsed.data
    // Guarded on the type still being empty so a double submit saves once and
    // the team is told about the signup once.
    const saved = await db.user.updateMany({
      where: { id: session.user.id, businessCategory: null },
      data: { businessName, businessCategory, ...(phone ? { phone } : {}) },
    })

    if (saved.count === 1) {
      const user = await db.user.findUnique({
        where: { id: session.user.id },
        select: { name: true, email: true, businessName: true, businessCategory: true, phone: true },
      })
      if (user) {
        sendNewSignupNotification({
          name: user.name, email: user.email, businessName: user.businessName,
          businessType: user.businessCategory, phone: user.phone,
        }).catch((err) => console.error("[ONBOARDING DETAILS] notify error:", err))
      }
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[POST /api/onboarding/details]", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
