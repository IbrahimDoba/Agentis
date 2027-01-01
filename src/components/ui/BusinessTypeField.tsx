"use client"

import { Input } from "./Input"
import fieldStyles from "./Input.module.css"
import { BUSINESS_KINDS, OTHER_KIND } from "@/lib/start-funnel"

interface BusinessTypeFieldProps {
  kind: string
  other: string
  onChange: (name: "businessCategory" | "businessCategoryOther", value: string) => void
  kindError?: string
  otherError?: string
}

// Same list the /start page asks with, so leads and accounts compare.
export function BusinessTypeField({ kind, other, onChange, kindError, otherError }: BusinessTypeFieldProps) {
  return (
    <>
      <div className={fieldStyles.group}>
        <label htmlFor="businessCategory" className={fieldStyles.label}>
          Business Type
          <span className={fieldStyles.required}>*</span>
        </label>
        <select
          id="businessCategory"
          name="businessCategory"
          className={`${fieldStyles.input} ${kindError ? fieldStyles.inputError : ""}`}
          value={kind}
          onChange={(e) => onChange("businessCategory", e.target.value)}
          required
          aria-invalid={Boolean(kindError)}
          aria-describedby={kindError ? "businessCategory-error" : undefined}
        >
          <option value="">Select your business type</option>
          {BUSINESS_KINDS.map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
          <option value={OTHER_KIND}>Other</option>
        </select>
        {kindError && (
          <span id="businessCategory-error" className={fieldStyles.error}>{kindError}</span>
        )}
      </div>

      {kind === OTHER_KIND && (
        <Input
          label="What kind of business do you run?"
          name="businessCategoryOther"
          placeholder="e.g. Car parts, Logistics"
          value={other}
          onChange={(e) => onChange("businessCategoryOther", e.target.value)}
          error={otherError}
          maxLength={80}
          autoComplete="off"
          required
        />
      )}
    </>
  )
}
