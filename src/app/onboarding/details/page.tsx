import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { OnboardingDetails } from "@/components/onboarding/OnboardingDetails"

export default async function OnboardingDetailsPage() {
  const session = await auth()
  if (!session) redirect("/login")

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, businessName: true, businessCategory: true, phone: true },
  })
  if (!user) redirect("/login")
  if (user.businessCategory) redirect("/onboarding")

  // Google sign-up fills the business name with the person's own name, which
  // is a placeholder and not an answer worth pre-filling.
  const businessName = user.businessName === user.name ? "" : user.businessName

  return <OnboardingDetails businessName={businessName} phone={user.phone ?? ""} />
}
