"use client"

import { useState, useEffect, Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { BrandWordmark, useBrand } from "@/components/BrandProvider"
import styles from "./page.module.css"
import { Input } from "@/components/ui/Input"
import fieldStyles from "@/components/ui/Input.module.css"
import Button from "@/components/ui/Button"
import { signupSchema } from "@/lib/validations"
import { BUSINESS_KINDS } from "@/lib/start-funnel"
import { signIn } from "next-auth/react"

function SignupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [refCode, setRefCode] = useState<string | null>(null)
  // Fallback attribution. The httpOnly dz_attr cookie set by /r/<token> is the
  // primary path; these only matter when it is missing, e.g. Safari ITP or a
  // link the prospect copied to another device.
  const [attribution, setAttribution] = useState<Record<string, string>>({})

  useEffect(() => {
    const ref = searchParams.get("ref")
    if (ref) setRefCode(ref)

    const utm: Record<string, string> = {}
    const source = searchParams.get("utm_source")
    const medium = searchParams.get("utm_medium")
    const campaign = searchParams.get("utm_campaign")
    if (source) utm.utmSource = source.slice(0, 64)
    if (medium) utm.utmMedium = medium.slice(0, 64)
    if (campaign) utm.utmCampaign = campaign.slice(0, 64)
    if (Object.keys(utm).length > 0) {
      utm.landingPath = window.location.pathname.slice(0, 256)
      setAttribution(utm)
    }
  }, [searchParams])

  const [form, setForm] = useState({
    name: "",
    email: "",
    businessName: "",
    businessCategory: "",
    businessCategoryOther: "",
    phone: "",
    referralSource: "",
    password: "",
    confirmPassword: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [agreeError, setAgreeError] = useState("")
  const brand = useBrand()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: "" }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    // Client-side validation. confirmPassword is a UX-only field — we check
    // the match here but never send it to the API.
    const { confirmPassword, businessCategoryOther, ...fields } = form
    // "Other" is only a way to reach the text box: what they type is what we keep.
    const isOther = fields.businessCategory === "Other"
    const payload = { ...fields, businessCategory: isOther ? businessCategoryOther.trim() : fields.businessCategory }
    if (isOther && payload.businessCategory.length < 2) {
      setErrors({ businessCategoryOther: "Tell us what kind of business you run" })
      return
    }
    const parsed = signupSchema.safeParse(payload)
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {}
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string
        if (!fieldErrors[field]) fieldErrors[field] = issue.message
      })
      setErrors(fieldErrors)
      return
    }
    if (payload.password !== confirmPassword) {
      setErrors({ confirmPassword: "Passwords don't match" })
      return
    }
    if (!agreed) {
      setAgreeError("You must agree to the Terms & Conditions to continue.")
      return
    }
    setAgreeError("")
    setErrors({})
    setLoading(true)

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, ...attribution, ...(refCode ? { refCode } : {}) }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (data.errors) {
          setErrors(data.errors)
        } else {
          setError(data.error || "Something went wrong")
        }
        return
      }

      // Store password briefly so verify page can auto sign-in after verification
      sessionStorage.setItem("__signup_pw", form.password)
      router.push(`/verify-email?email=${encodeURIComponent(form.email)}`)
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.container}>
      <Link href="/" className={styles.logo}>
        <BrandWordmark size={32} />
      </Link>

      <div className={styles.card}>
        <h1 className={styles.title}>Create your account</h1>
        <p className={styles.subtitle}>Start automating your WhatsApp customer support</p>
        {refCode && (
          <div style={{ background: "var(--accent-light)", border: "1px solid var(--accent)", borderRadius: "var(--radius-md)", padding: "0.6rem 0.9rem", fontSize: "13px", color: "var(--accent)", fontWeight: 600, marginBottom: "0.5rem" }}>
            🎉 You were invited — you&apos;re signing up with a referral link.
          </div>
        )}

        {brand.isPlatform && (
          <>
            <button
              type="button"
              className={styles.googleBtn}
              onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" fill="#4285F4"/>
                <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
                <path d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" fill="#FBBC05"/>
                <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 6.293C4.672 4.166 6.656 3.58 9 3.58z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </button>

            <div className={styles.divider}>
              <span>or</span>
            </div>
          </>
        )}

        <form className={styles.form} onSubmit={handleSubmit}>
          {error && <div className={styles.error}>{error}</div>}

          <Input
            label="Full Name"
            name="name"
            placeholder="John Doe"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
            required
          />

          <Input
            label="Business Name"
            name="businessName"
            placeholder="Your Company Ltd"
            value={form.businessName}
            onChange={handleChange}
            error={errors.businessName}
            required
          />

          {/* Same list the /start page asks with, so leads and accounts compare. */}
          <div className={fieldStyles.group}>
            <label htmlFor="businessCategory" className={fieldStyles.label}>
              Business Type
            </label>
            <select
              id="businessCategory"
              name="businessCategory"
              className={`${fieldStyles.input} ${errors.businessCategory ? fieldStyles.inputError : ""}`}
              value={form.businessCategory}
              onChange={(e) => {
                setForm((f) => ({ ...f, businessCategory: e.target.value }))
                setErrors((prev) => ({ ...prev, businessCategory: "" }))
              }}
              required
              aria-invalid={Boolean(errors.businessCategory)}
              aria-describedby={errors.businessCategory ? "businessCategory-error" : undefined}
            >
              <option value="">Select your business type</option>
              {BUSINESS_KINDS.map((kind) => (
                <option key={kind} value={kind}>{kind}</option>
              ))}
              <option value="Other">Other</option>
            </select>
            {errors.businessCategory && (
              <span id="businessCategory-error" className={fieldStyles.error}>{errors.businessCategory}</span>
            )}
          </div>

          {form.businessCategory === "Other" && (
            <Input
              label="What kind of business do you run?"
              name="businessCategoryOther"
              placeholder="e.g. Car parts, Logistics"
              value={form.businessCategoryOther}
              onChange={handleChange}
              error={errors.businessCategoryOther}
              maxLength={80}
              autoComplete="off"
              required
            />
          )}

          <div className={styles.fieldWithTooltip}>
            <Input
              label="WhatsApp Phone Number"
              name="phone"
              type="tel"
              placeholder="+234 800 000 0000"
              value={form.phone}
              onChange={handleChange}
              error={errors.phone}
              autoComplete="tel"
            />
            <p className={styles.tooltip}>
              📞 Optional. Our team uses it to reach you on WhatsApp if you need help getting set up.
            </p>
          </div>

          <Input
            label="Email Address"
            name="email"
            type="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
            required
            autoComplete="email"
          />

          <Input
            label="Password"
            name="password"
            type="password"
            placeholder="At least 8 characters"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            required
            autoComplete="new-password"
          />

          <Input
            label="Confirm Password"
            name="confirmPassword"
            type="password"
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            required
            autoComplete="new-password"
          />

          {/* Optional attribution — reuses the Input CSS module so it matches. */}
          <div className={fieldStyles.group}>
            <label htmlFor="referralSource" className={fieldStyles.label}>
              How did you hear about us?
            </label>
            <select
              id="referralSource"
              name="referralSource"
              className={fieldStyles.input}
              value={form.referralSource}
              onChange={(e) => setForm((f) => ({ ...f, referralSource: e.target.value }))}
            >
              <option value="">Select an option (optional)</option>
              <option value="Instagram">Instagram</option>
              <option value="TikTok">TikTok</option>
              <option value="Facebook">Facebook</option>
              <option value="X (Twitter)">X (Twitter)</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Google Search">Google Search</option>
              <option value="YouTube">YouTube</option>
              <option value="LinkedIn">LinkedIn</option>
              <option value="Friend / Referral">Friend / Referral</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className={styles.checkboxWrapper}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={agreed}
                onChange={(e) => {
                  setAgreed(e.target.checked)
                  if (e.target.checked) setAgreeError("")
                }}
              />
              <span>
                I agree to the{" "}
                <Link href="/terms" className={styles.link} target="_blank">
                  Terms &amp; Conditions
                </Link>
              </span>
            </label>
            {agreeError && <p className={styles.agreeError}>{agreeError}</p>}
          </div>

          <Button type="submit" fullWidth loading={loading}>
            Create Account
          </Button>
        </form>

        <div className={styles.footer}>
          Already have an account?{" "}
          <Link href="/login" className={styles.link}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  )
}
