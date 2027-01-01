"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import { useBrand } from "@/components/BrandProvider"
import { Input } from "@/components/ui/Input"
import Button from "@/components/ui/Button"
import { BusinessTypeField } from "@/components/ui/BusinessTypeField"
import { accountDetailsSchema } from "@/lib/validations"
import { OTHER_KIND, resolveBusinessKind } from "@/lib/start-funnel"
import flow from "./OnboardingFlow.module.css"
import connect from "./OnboardingConnect.module.css"
import styles from "./OnboardingDetails.module.css"

interface OnboardingDetailsProps {
  businessName: string
  phone: string
}

export function OnboardingDetails({ businessName, phone }: OnboardingDetailsProps) {
  const router = useRouter()
  const brand = useBrand()
  const [form, setForm] = useState({ businessName, businessCategory: "", businessCategoryOther: "", phone })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const setField = (name: string, value: string) => {
    setForm((f) => ({ ...f, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: "" }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    const payload = {
      businessName: form.businessName,
      businessCategory: resolveBusinessKind(form.businessCategory, form.businessCategoryOther),
      phone: form.phone,
    }
    if (form.businessCategory === OTHER_KIND && payload.businessCategory.length < 2) {
      setErrors({ businessCategoryOther: "Tell us what kind of business you run" })
      return
    }
    const parsed = accountDetailsSchema.safeParse(payload)
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {}
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string
        if (!fieldErrors[field]) fieldErrors[field] = issue.message
      })
      setErrors(fieldErrors)
      return
    }

    setErrors({})
    setLoading(true)
    try {
      const res = await fetch("/api/onboarding/details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (data.errors) setErrors(data.errors)
        else setError(data.error || "Something went wrong. Please try again.")
        setLoading(false)
        return
      }
      // Stays in the loading state on purpose: /onboarding creates the agent
      // and redirects on, and the button should not come back in between.
      router.push("/onboarding")
    } catch {
      setError("Something went wrong. Please try again.")
      setLoading(false)
    }
  }

  return (
    <div className={flow.root}>
      <div className={flow.brand}>
        <span className={flow.brandDot} />
        {brand.appName}
        <button type="button" className={connect.signOut} onClick={() => signOut({ callbackUrl: "/login" })}>
          Sign out
        </button>
      </div>

      <div className={`${flow.card} ${connect.card}`}>
        <h1 className={flow.stepTitle}>Tell us about your business</h1>
        <p className={flow.stepSub}>Three quick details and your AI agent is ready to set up.</p>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {error && <div className={flow.error} role="alert">{error}</div>}

          <Input
            label="Business Name"
            name="businessName"
            placeholder="Your Company Ltd"
            value={form.businessName}
            onChange={(e) => setField("businessName", e.target.value)}
            error={errors.businessName}
            maxLength={120}
            autoComplete="organization"
            required
          />

          <BusinessTypeField
            kind={form.businessCategory}
            other={form.businessCategoryOther}
            onChange={setField}
            kindError={errors.businessCategory}
            otherError={errors.businessCategoryOther}
          />

          <Input
            label="WhatsApp Phone Number"
            name="phone"
            type="tel"
            placeholder="+234 800 000 0000"
            value={form.phone}
            onChange={(e) => setField("phone", e.target.value)}
            error={errors.phone}
            hint="Optional. Our team uses it to reach you on WhatsApp if you need help getting set up."
            autoComplete="tel"
          />

          <Button type="submit" fullWidth loading={loading}>
            Continue
          </Button>
        </form>
      </div>
    </div>
  )
}
