"use client"

import { useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import styles from "./page.module.css"
import { Input, Textarea, Select } from "@/components/ui/Input"
import Button from "@/components/ui/Button"
import { useDashboardData } from "@/hooks/useDashboardData"
import { useTheme } from "@/components/ThemeProvider"
import { SunIcon, MoonIcon, ArrowRightStartOnRectangleIcon } from "@heroicons/react/24/outline"
import { signOut } from "next-auth/react"
import { useToast } from "@/context/ToastContext"
import { AdminSupportNumber } from "@/components/dashboard/AdminSupportNumber"

const BUSINESS_CATEGORIES = [
  { value: "Non-Online Gambling & Gaming (E.g. Brick and mortar)", label: "Non-Online Gambling & Gaming (E.g. Brick and mortar)" },
  { value: "Event Planning and Service", label: "Event Planning and Service" },
  { value: "Matrimonial Service", label: "Matrimonial Service" },
  { value: "Finance and Banking", label: "Finance and Banking" },
  { value: "Food and Grocery", label: "Food and Grocery" },
  { value: "Alcoholic Beverages", label: "Alcoholic Beverages" },
  { value: "Public Service", label: "Public Service" },
  { value: "Hotel and Lodging", label: "Hotel and Lodging" },
  { value: "Medical and Health", label: "Medical and Health" },
  { value: "Over-the-Counter Drugs", label: "Over-the-Counter Drugs" },
  { value: "Non-profit", label: "Non-profit" },
  { value: "Professional Services", label: "Professional Services" },
  { value: "Shopping and Retail", label: "Shopping and Retail" },
  { value: "Travel and Transportation", label: "Travel and Transportation" },
  { value: "Restaurant", label: "Restaurant" },
  { value: "Other", label: "Other" },
]

export default function ProfilePage() {
  const queryClient = useQueryClient()
  const { data, isLoading } = useDashboardData()
  const { theme, toggle } = useTheme()
  const hasPassword = data?.user?.hasPassword ?? false

  const [referralsEnabled, setReferralsEnabled] = useState(false)
  const [togglingReferrals, setTogglingReferrals] = useState(false)

  const [developerModeEnabled, setDeveloperModeEnabled] = useState(false)
  const [togglingDeveloper, setTogglingDeveloper] = useState(false)

  const [leadNotificationsEnabled, setLeadNotificationsEnabled] = useState(true)
  const [togglingLeadNotifications, setTogglingLeadNotifications] = useState(false)
  const [handoffEmailsEnabled, setHandoffEmailsEnabled] = useState(true)
  const [togglingHandoffEmails, setTogglingHandoffEmails] = useState(false)
  const [whatsappNotificationsEnabled, setWhatsappNotificationsEnabled] = useState(false)
  const [togglingWhatsapp, setTogglingWhatsapp] = useState(false)

  const [messagingEnabled, setMessagingEnabled] = useState(true)
  const [togglingMessaging, setTogglingMessaging] = useState(false)
  const [messagingError, setMessagingError] = useState("")

  const [form, setForm] = useState({
    name: "",
    phone: "",
    notifyWhatsappNumber: "",
    businessName: "",
    businessCategory: "",
    businessDescription: "",
    businessAddress: "",
    businessEmail: "",
    businessWebsite: "",
  })
  const { showToast } = useToast()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({})
  const [passwordLoading, setPasswordLoading] = useState(false)

  useEffect(() => {
    if (data?.user) {
      setReferralsEnabled(data.user.referralsEnabled ?? false)
      setDeveloperModeEnabled(data.user.developerModeEnabled ?? false)
      setLeadNotificationsEnabled(data.user.leadNotificationsEnabled ?? true)
      setHandoffEmailsEnabled(data.user.handoffEmailsEnabled ?? true)
      setWhatsappNotificationsEnabled(data.user.whatsappNotificationsEnabled ?? false)
    }
  }, [data?.user])

  useEffect(() => {
    if (data?.agent) {
      setMessagingEnabled(data.agent.messagingEnabled ?? true)
    }
  }, [data?.agent])

  useEffect(() => {
    if (data?.user) {
      const u = data.user
      setForm({
        name: u.name ?? "",
        phone: u.phone ?? "",
        notifyWhatsappNumber: u.notifyWhatsappNumber ?? "",
        businessName: u.businessName ?? "",
        businessCategory: u.businessCategory ?? "",
        businessDescription: u.businessDescription ?? "",
        businessAddress: u.businessAddress ?? "",
        businessEmail: u.businessEmail ?? "",
        businessWebsite: u.businessWebsite ?? "",
      })
    }
  }, [data?.user])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: "" }))
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setPasswordForm((f) => ({ ...f, [name]: value }))
    setPasswordErrors((prev) => ({ ...prev, [name]: "" }))
  }

  const handleToggleMessaging = async (enabled: boolean) => {
    if (!data?.agent?.id) return
    setMessagingEnabled(enabled)
    setTogglingMessaging(true)
    setMessagingError("")
    try {
      const res = await fetch(`/api/agents/${data.agent.id}/messaging`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      })
      if (!res.ok) throw new Error("Failed to update")
      queryClient.invalidateQueries({ queryKey: ["me"] })
    } catch {
      setMessagingEnabled(!enabled)
      setMessagingError("Failed to update. Please try again.")
    } finally {
      setTogglingMessaging(false)
    }
  }

  const handleToggleReferrals = async (enabled: boolean) => {
    setReferralsEnabled(enabled)
    setTogglingReferrals(true)
    try {
      await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referralsEnabled: enabled }),
      })
      queryClient.invalidateQueries({ queryKey: ["me"] })
    } catch {
      setReferralsEnabled(!enabled) // revert on failure
    } finally {
      setTogglingReferrals(false)
    }
  }

  const handleToggleDeveloper = async (enabled: boolean) => {
    setDeveloperModeEnabled(enabled)
    setTogglingDeveloper(true)
    try {
      await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ developerModeEnabled: enabled }),
      })
      queryClient.invalidateQueries({ queryKey: ["me"] })
    } catch {
      setDeveloperModeEnabled(!enabled) // revert on failure
    } finally {
      setTogglingDeveloper(false)
    }
  }

  const handleToggleLeadNotifications = async (enabled: boolean) => {
    setLeadNotificationsEnabled(enabled)
    setTogglingLeadNotifications(true)
    try {
      await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadNotificationsEnabled: enabled }),
      })
      queryClient.invalidateQueries({ queryKey: ["me"] })
    } catch {
      setLeadNotificationsEnabled(!enabled) // revert on failure
    } finally {
      setTogglingLeadNotifications(false)
    }
  }

  const handleToggleHandoffEmails = async (enabled: boolean) => {
    setHandoffEmailsEnabled(enabled)
    setTogglingHandoffEmails(true)
    try {
      await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handoffEmailsEnabled: enabled }),
      })
      queryClient.invalidateQueries({ queryKey: ["me"] })
    } catch {
      setHandoffEmailsEnabled(!enabled) // revert on failure
    } finally {
      setTogglingHandoffEmails(false)
    }
  }

  const handleToggleWhatsapp = async (enabled: boolean) => {
    setWhatsappNotificationsEnabled(enabled)
    setTogglingWhatsapp(true)
    try {
      await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsappNotificationsEnabled: enabled }),
      })
      queryClient.invalidateQueries({ queryKey: ["me"] })
    } catch {
      setWhatsappNotificationsEnabled(!enabled) // revert on failure
    } finally {
      setTogglingWhatsapp(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrors({})

    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })

      const data = await res.json()

      if (!res.ok) {
        if (data.errors) {
          setErrors(data.errors)
        } else {
          showToast(data.error || "Failed to save profile", "error")
        }
        return
      }

      showToast("Profile updated successfully!")
      queryClient.invalidateQueries({ queryKey: ["me"] })
    } catch {
      showToast("Something went wrong. Please try again.", "error")
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault()

    const fieldErrors: Record<string, string> = {}
    if (hasPassword && !passwordForm.currentPassword) {
      fieldErrors.currentPassword = "Current password is required"
    }
    if (!passwordForm.newPassword) {
      fieldErrors.newPassword = "New password is required"
    } else if (passwordForm.newPassword.length < 8) {
      fieldErrors.newPassword = "Password must be at least 8 characters"
    }
    if (!passwordForm.confirmPassword) {
      fieldErrors.confirmPassword = "Please confirm your new password"
    } else if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      fieldErrors.confirmPassword = "Passwords do not match"
    }

    if (Object.keys(fieldErrors).length > 0) {
      setPasswordErrors(fieldErrors)
      return
    }

    setPasswordLoading(true)
    setPasswordErrors({})

    try {
      const res = await fetch("/api/me/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword || undefined,
          newPassword: passwordForm.newPassword,
        }),
      })

      const payload = await res.json()

      if (!res.ok) {
        if (payload.errors) {
          setPasswordErrors(payload.errors)
        } else {
          showToast(payload.error || "Failed to update password", "error")
        }
        return
      }

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      })
      queryClient.invalidateQueries({ queryKey: ["me"] })
      showToast(hasPassword ? "Password changed successfully!" : "Password created successfully!")
    } catch {
      showToast("Something went wrong. Please try again.", "error")
    } finally {
      setPasswordLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className={styles.page}>
        <div className={styles.header}>
          <div style={{ height: 28, width: 160, background: "var(--border)", borderRadius: 6, marginBottom: 8 }} />
          <div style={{ height: 14, width: 260, background: "var(--border)", borderRadius: 6 }} />
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Profile</h1>
        <p className={styles.subtitle}>Manage your personal and business information.</p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        {/* Personal Information */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Personal Information</div>
            <div className={styles.sectionDesc}>Your name and contact details.</div>
          </div>
          <div className={styles.fields}>
            <div className={styles.row}>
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
                label="Phone Number"
                name="phone"
                type="tel"
                placeholder="+234 801 234 5678"
                value={form.phone}
                onChange={handleChange}
                error={errors.phone}
              />
            </div>
            <div>
              <Input
                label="Email Address"
                name="email"
                type="email"
                value={data?.user?.email ?? ""}
                disabled
              />
              <p className={styles.emailNote}>Email address cannot be changed.</p>
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Account Security</div>
            <div className={styles.sectionDesc}>
              {hasPassword
                ? "Change the password you use for email login. Google sign-in will keep working too."
                : "Create a password for this account so you can sign in with either Google or email and password."}
            </div>
          </div>
          <div className={styles.securityIntro}>
            <div className={styles.securityBadge}>
              {hasPassword ? "Password login enabled" : "Google-only login right now"}
            </div>
            <p className={styles.securityNote}>
              {hasPassword
                ? "Use the same email address with either Google sign-in or your password."
                : "Once you create a password here, the same email address will work for both Google sign-in and manual login."}
            </p>
          </div>
          {/* Plain div, not a form element: this lives inside the main profile
              form, and nested forms are invalid HTML (hydration error). Submit
              is driven by the button's onClick instead. */}
          <div className={styles.securityForm}>
            {hasPassword && (
              <Input
                label="Current Password"
                name="currentPassword"
                type="password"
                placeholder="Enter your current password"
                value={passwordForm.currentPassword}
                onChange={handlePasswordChange}
                error={passwordErrors.currentPassword}
                autoComplete="current-password"
              />
            )}
            <div className={styles.row}>
              <Input
                label={hasPassword ? "New Password" : "Create Password"}
                name="newPassword"
                type="password"
                placeholder="At least 8 characters"
                value={passwordForm.newPassword}
                onChange={handlePasswordChange}
                error={passwordErrors.newPassword}
                autoComplete="new-password"
              />
              <Input
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                value={passwordForm.confirmPassword}
                onChange={handlePasswordChange}
                error={passwordErrors.confirmPassword}
                autoComplete="new-password"
              />
            </div>
            <div className={styles.securityActions}>
              <Button type="button" loading={passwordLoading} onClick={handlePasswordSubmit}>
                {hasPassword ? "Change Password" : "Create Password"}
              </Button>
            </div>
          </div>
        </div>

        {/* Business Information */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Business Information</div>
            <div className={styles.sectionDesc}>Add some details about your business.</div>
          </div>
          <div className={styles.fields}>
            <div className={styles.row}>
              <Input
                label="Business Name"
                name="businessName"
                placeholder="Your Company Ltd"
                value={form.businessName}
                onChange={handleChange}
                error={errors.businessName}
                required
              />
              <Select
                label="Category"
                name="businessCategory"
                value={form.businessCategory}
                onChange={handleChange}
                error={errors.businessCategory}
                // Onboarding saves a shorter list of business types; keep such a
                // value selectable so saving the profile does not blank it.
                options={
                  form.businessCategory && !BUSINESS_CATEGORIES.some((c) => c.value === form.businessCategory)
                    ? [{ value: form.businessCategory, label: form.businessCategory }, ...BUSINESS_CATEGORIES]
                    : BUSINESS_CATEGORIES
                }
                placeholder="Select a category"
              />
            </div>

            <Textarea
              label="Description · Optional"
              name="businessDescription"
              placeholder="Briefly describe your business"
              value={form.businessDescription}
              onChange={handleChange}
              error={errors.businessDescription}
              maxLength={512}
              style={{ minHeight: 90 }}
              hint={`${form.businessDescription.length}/512`}
            />

            <Input
              label="Address · Optional"
              name="businessAddress"
              placeholder="Enter business address"
              value={form.businessAddress}
              onChange={handleChange}
              error={errors.businessAddress}
              maxLength={256}
            />

            <div className={styles.row}>
              <Input
                label="Email · Optional"
                name="businessEmail"
                type="email"
                placeholder="Enter business email"
                value={form.businessEmail}
                onChange={handleChange}
                error={errors.businessEmail}
                maxLength={128}
              />
              <Input
                label="Website · Optional"
                name="businessWebsite"
                type="url"
                placeholder="https://www.example.com"
                value={form.businessWebsite}
                onChange={handleChange}
                error={errors.businessWebsite}
                maxLength={256}
              />
            </div>
          </div>
        </div>

        {/* Appearance */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Appearance</div>
            <div className={styles.sectionDesc}>Choose how the dashboard looks to you.</div>
          </div>
          <div className={styles.themeOptions}>
            <button
              type="button"
              className={`${styles.themeOption} ${theme === "light" ? styles.themeOptionActive : ""}`}
              onClick={() => theme !== "light" && toggle()}
            >
              <SunIcon width={22} height={22} className={styles.themeOptionIcon} />
              <span className={styles.themeOptionLabel}>Light</span>
              <span className={styles.themeOptionDesc}>Clean white interface</span>
            </button>
            <button
              type="button"
              className={`${styles.themeOption} ${theme === "dark" ? styles.themeOptionActive : ""}`}
              onClick={() => theme !== "dark" && toggle()}
            >
              <MoonIcon width={22} height={22} className={styles.themeOptionIcon} />
              <span className={styles.themeOptionLabel}>Dark</span>
              <span className={styles.themeOptionDesc}>Easy on the eyes</span>
            </button>
          </div>
        </div>

        {/* AI Agent */}
        {data?.agent && (
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitle}>AI Agent</div>
              <div className={styles.sectionDesc}>Turn your WhatsApp AI agent on or off.</div>
            </div>
            {messagingError && <div className={styles.error} style={{ marginBottom: "1rem" }}>{messagingError}</div>}
            <div className={styles.toggleRow}>
              <div className={styles.toggleInfo}>
                <div className={styles.toggleLabel}>
                  {messagingEnabled ? "Agent is active" : "Agent is paused"}
                </div>
                <div className={styles.toggleDesc}>
                  {messagingEnabled
                    ? "Your AI agent is responding to WhatsApp messages."
                    : "Your AI agent is paused and will not respond to messages."}
                </div>
              </div>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={messagingEnabled}
                  disabled={togglingMessaging || !data.agent.elevenlabsAgentId}
                  onChange={(e) => handleToggleMessaging(e.target.checked)}
                />
                <span className={styles.toggleTrack} />
              </label>
            </div>
          </div>
        )}

        {/* Referral Program */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Referral Program</div>
            <div className={styles.sectionDesc}>Earn 15% commission for every paying customer you refer.</div>
          </div>
          <div className={styles.toggleRow}>
            <div className={styles.toggleInfo}>
              <div className={styles.toggleLabel}>
                {referralsEnabled ? "Referrals enabled" : "Enable referrals"}
              </div>
              <div className={styles.toggleDesc}>
                {referralsEnabled
                  ? "Your referral link is active and the Referrals tab is visible in your sidebar."
                  : "Turn this on to get your referral link and track your commissions."}
              </div>
            </div>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={referralsEnabled}
                disabled={togglingReferrals}
                onChange={(e) => handleToggleReferrals(e.target.checked)}
              />
              <span className={styles.toggleTrack} />
            </label>
          </div>
        </div>

        {/* Developer mode */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Developer mode</div>
            <div className={styles.sectionDesc}>Access integrations and the API to use your agents from your own apps.</div>
          </div>
          <div className={styles.toggleRow}>
            <div className={styles.toggleInfo}>
              <div className={styles.toggleLabel}>
                {developerModeEnabled ? "Developer mode enabled" : "Enable developer mode"}
              </div>
              <div className={styles.toggleDesc}>
                {developerModeEnabled
                  ? "The Developer tab is visible in your sidebar — manage integrations and API keys there."
                  : "Turn this on to show the Developer tab (integrations + API keys) in your sidebar."}
              </div>
            </div>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={developerModeEnabled}
                disabled={togglingDeveloper}
                onChange={(e) => handleToggleDeveloper(e.target.checked)}
              />
              <span className={styles.toggleTrack} />
            </label>
          </div>
        </div>

        {/* Email notification toggles */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Email notifications</div>
            <div className={styles.sectionDesc}>Get emailed about hot leads, handoff requests, and daily &amp; weekly summaries.</div>
          </div>
          <div className={styles.toggleRow}>
            <div className={styles.toggleInfo}>
              <div className={styles.toggleLabel}>
                {leadNotificationsEnabled ? "Lead alerts on" : "Lead alerts off"}
              </div>
              <div className={styles.toggleDesc}>
                {leadNotificationsEnabled
                  ? "We email you when a qualified lead comes in, plus daily & weekly activity summaries."
                  : "Turn this on to get emailed about qualified leads, plus daily & weekly summaries."}
              </div>
            </div>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={leadNotificationsEnabled}
                disabled={togglingLeadNotifications}
                onChange={(e) => handleToggleLeadNotifications(e.target.checked)}
              />
              <span className={styles.toggleTrack} />
            </label>
          </div>
          <div className={styles.toggleRow}>
            <div className={styles.toggleInfo}>
              <div className={styles.toggleLabel}>
                {handoffEmailsEnabled ? "Handoff alerts on" : "Handoff alerts off"}
              </div>
              <div className={styles.toggleDesc}>
                {handoffEmailsEnabled
                  ? "We email you the moment one of your chats is handed off to a human."
                  : "Turn this on to get emailed when a chat needs a human to step in."}
              </div>
            </div>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={handoffEmailsEnabled}
                disabled={togglingHandoffEmails}
                onChange={(e) => handleToggleHandoffEmails(e.target.checked)}
              />
              <span className={styles.toggleTrack} />
            </label>
          </div>
        </div>

        {/* WhatsApp notifications */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>WhatsApp notifications</div>
            <div className={styles.sectionDesc}>Also get lead, handoff &amp; appointment-reminder alerts as a WhatsApp message on your own number, sent from your agent&apos;s WhatsApp.</div>
          </div>
          <div className={styles.toggleRow}>
            <div className={styles.toggleInfo}>
              <div className={styles.toggleLabel}>
                {whatsappNotificationsEnabled ? "WhatsApp alerts on" : "WhatsApp alerts off"}
              </div>
              <div className={styles.toggleDesc}>
                {whatsappNotificationsEnabled
                  ? "We WhatsApp the number below for a new lead, a chat that needs a human, or a due appointment reminder."
                  : "Turn this on to also receive leads, handoffs & appointment reminders on WhatsApp (independent of email)."}
              </div>
            </div>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={whatsappNotificationsEnabled}
                disabled={togglingWhatsapp}
                onChange={(e) => handleToggleWhatsapp(e.target.checked)}
              />
              <span className={styles.toggleTrack} />
            </label>
          </div>
          <div style={{ marginTop: "1rem" }}>
            <Input
              label="Notification WhatsApp number"
              name="notifyWhatsappNumber"
              type="tel"
              placeholder="+234 801 234 5678"
              value={form.notifyWhatsappNumber}
              onChange={handleChange}
              error={errors.notifyWhatsappNumber}
            />
            <div className={styles.sectionDesc} style={{ marginTop: "0.4rem" }}>
              Your own WhatsApp number for alerts. Use a different number than your agent&apos;s business line. Saved with the button below.
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <Button type="submit" loading={loading} size="lg">
            Save Changes
          </Button>
        </div>

        {/* Support number — admins only (Dailzero admin sets platform's; a
            reseller admin sets her tenant's) */}
        {(data?.user?.role === "ADMIN" || data?.user?.role === "RESELLER_ADMIN") && (
          <div className={styles.section}>
            <AdminSupportNumber />
          </div>
        )}

        {/* Sign Out */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Sign Out</div>
            <div className={styles.sectionDesc}>Sign out of your account on this device.</div>
          </div>
          <button
            type="button"
            className={styles.signOutBtn}
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            <ArrowRightStartOnRectangleIcon width={16} height={16} />
            Sign out
          </button>
        </div>
      </form>
    </div>
  )
}
