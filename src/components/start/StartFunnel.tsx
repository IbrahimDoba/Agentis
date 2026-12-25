"use client"
import { useEffect, useId, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Check } from "lucide-react"
import {
  BUSINESS_KINDS, CHAT_VOLUMES, PAINS, buildWhatsAppUrl, makeRef, normalisePhone, type FunnelAnswers,
} from "@/lib/start-funnel"
import hero from "@/components/home/Hero.module.css"
import styles from "./Start.module.css"

const CHOICE_STEPS = [
  { field: "kind", question: "What kind of business do you run?", options: BUSINESS_KINDS, other: true },
  { field: "volume", question: "How many customer chats do you get a day?", options: CHAT_VOLUMES, other: false },
  { field: "pain", question: "What is hardest for you right now?", options: PAINS, other: false },
] as const

const LAST = CHOICE_STEPS.length
const EMPTY: FunnelAnswers = { kind: "", volume: "", pain: "", name: "", business: "", phone: "" }

type Sent = "idle" | "sending" | "done" | "failed"

export function StartFunnel() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState(EMPTY)
  const [otherOpen, setOtherOpen] = useState(false)
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({})
  const [sent, setSent] = useState<Sent>("idle")
  const [ref] = useState(() => makeRef())
  const headingRef = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const ids = useId()

  // Each step replaces the last, so a screen reader or keyboard user needs to
  // be taken to the new question. Not on first paint: that would yank the page.
  useEffect(() => {
    if (moved.current) headingRef.current?.focus()
  }, [step, sent])

  const go = (next: number) => {
    moved.current = true
    setStep(next)
  }

  const set = (field: keyof FunnelAnswers, value: string) => setAnswers((a) => ({ ...a, [field]: value }))

  const validate = () => {
    const next: typeof errors = {}
    if (answers.name.trim().length < 2) next.name = "Enter your name."
    if (!normalisePhone(answers.phone)) next.phone = "Enter a WhatsApp number, like 0803 123 4567."
    setErrors(next)
    if (next.name) document.getElementById(`${ids}-name`)?.focus()
    else if (next.phone) document.getElementById(`${ids}-phone`)?.focus()
    return !next.name && !next.phone
  }

  const lead = (via: "whatsapp" | "callback") => JSON.stringify({ ...answers, ref, via })

  const openWhatsApp = () => {
    if (!validate()) return
    // keepalive lets the request finish after the tab leaves for WhatsApp.
    void fetch("/api/start/lead", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: lead("whatsapp"), keepalive: true,
    }).catch(() => {})
    window.location.href = buildWhatsAppUrl(answers, ref)
  }

  const askForCallback = async () => {
    if (!validate()) return
    moved.current = true
    setSent("sending")
    try {
      const res = await fetch("/api/start/lead", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: lead("callback"),
      })
      setSent(res.ok ? "done" : "failed")
    } catch {
      setSent("failed")
    }
  }

  if (sent === "done") {
    return (
      <div className={styles.funnel}>
        <div className={styles.done} role="status">
          <span className={styles.doneIcon}><Check size={18} aria-hidden="true" /></span>
          <h3 ref={headingRef} tabIndex={-1} className={styles.question}>Thank you, {answers.name.trim()}.</h3>
          <p className={styles.hint}>
            We will message you on WhatsApp at {answers.phone.trim()}. Your reference is <span className={styles.ref}>{ref}</span>.
          </p>
        </div>
      </div>
    )
  }

  const choice = step < LAST ? CHOICE_STEPS[step] : null

  return (
    <div className={styles.funnel}>
      <div className={styles.progress} role="img" aria-label={`Question ${step + 1} of ${LAST + 1}`}>
        {Array.from({ length: LAST + 1 }, (_, i) => (
          <span key={i} className={styles.progressDot} data-on={i <= step ? "true" : "false"} />
        ))}
      </div>

      {choice ? (
        <div key={step} className={styles.stepBody}>
          <h3 ref={headingRef} tabIndex={-1} className={styles.question}>{choice.question}</h3>
          <div className={styles.options}>
            {choice.options.map((option) => (
              <button
                key={option}
                type="button"
                className={styles.option}
                aria-pressed={answers[choice.field] === option}
                onClick={() => {
                  set(choice.field, option)
                  setOtherOpen(false)
                  go(step + 1)
                }}
              >
                {option}
              </button>
            ))}
            {choice.other && (
              <button
                type="button"
                className={`${styles.option} ${styles.optionWide}`}
                aria-pressed={otherOpen}
                onClick={() => {
                  if (!otherOpen) set("kind", "")
                  setOtherOpen(true)
                }}
              >
                Something else
              </button>
            )}
          </div>

          {choice.other && otherOpen && (
            <form
              className={styles.other}
              onSubmit={(e) => {
                e.preventDefault()
                if (answers.kind.trim().length >= 2) go(step + 1)
              }}
            >
              <div className={styles.field}>
                <label htmlFor={`${ids}-kind`} className={styles.label}>What do you sell or do?</label>
                <input
                  id={`${ids}-kind`}
                  name="kind"
                  className={styles.input}
                  value={answers.kind}
                  onChange={(e) => set("kind", e.target.value)}
                  maxLength={80}
                  autoComplete="off"
                  autoFocus
                />
              </div>
              <button type="submit" className={hero.primary} disabled={answers.kind.trim().length < 2}>
                Continue
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>
          )}
        </div>
      ) : (
        <form
          key="details"
          className={styles.stepBody}
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            openWhatsApp()
          }}
        >
          <h3 ref={headingRef} tabIndex={-1} className={styles.question}>Last one. Who should we talk to?</h3>

          <div className={styles.fields}>
            <div className={styles.field}>
              <label htmlFor={`${ids}-name`} className={styles.label}>Your name</label>
              <input
                id={`${ids}-name`}
                name="name"
                className={styles.input}
                value={answers.name}
                onChange={(e) => set("name", e.target.value)}
                maxLength={80}
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? `${ids}-name-error` : undefined}
              />
              {errors.name && <p id={`${ids}-name-error`} className={styles.error}>{errors.name}</p>}
            </div>

            <div className={styles.field}>
              <label htmlFor={`${ids}-business`} className={styles.label}>
                Business name <span className={styles.optional}>optional</span>
              </label>
              <input
                id={`${ids}-business`}
                name="business"
                className={styles.input}
                value={answers.business}
                onChange={(e) => set("business", e.target.value)}
                maxLength={120}
                autoComplete="organization"
              />
            </div>

            <div className={`${styles.field} ${styles.fieldWide}`}>
              <label htmlFor={`${ids}-phone`} className={styles.label}>WhatsApp number</label>
              <input
                id={`${ids}-phone`}
                name="phone"
                className={styles.input}
                value={answers.phone}
                onChange={(e) => set("phone", e.target.value)}
                type="tel"
                inputMode="tel"
                maxLength={24}
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? `${ids}-phone-error` : `${ids}-phone-help`}
              />
              {errors.phone
                ? <p id={`${ids}-phone-error`} className={styles.error}>{errors.phone}</p>
                : <p id={`${ids}-phone-help`} className={styles.help}>The number your customers message you on.</p>}
            </div>
          </div>

          <div className={styles.actions}>
            <button type="submit" className={hero.primary}>
              Continue on WhatsApp
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className={hero.secondary} onClick={askForCallback} disabled={sent === "sending"}>
              {sent === "sending" ? "Sending…" : "Message me instead"}
            </button>
          </div>
          <p className={styles.hint} role={sent === "failed" ? "alert" : undefined}>
            {sent === "failed"
              ? "That did not go through. Try again, or use Continue on WhatsApp."
              : "WhatsApp opens with your message already written. You only press send."}
          </p>
        </form>
      )}

      {step > 0 && (
        <button type="button" className={styles.back} onClick={() => go(step - 1)}>
          <ArrowLeft size={14} aria-hidden="true" />
          Back
        </button>
      )}
    </div>
  )
}
