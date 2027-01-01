import { describe, expect, it } from "vitest"
import { buildWhatsAppMessage, buildWhatsAppUrl, makeRef, normalisePhone, resolveBusinessKind, SALES_WHATSAPP } from "./start-funnel"

const answers = {
  kind: "Fashion and clothing",
  volume: "10 to 50",
  pain: "Messages that come at night",
  name: " Amaka ",
  business: "Amaka Styles",
  phone: "08031234567",
}

describe("normalisePhone", () => {
  it("turns the three Nigerian spellings into one", () => {
    expect(normalisePhone("0803 123 4567")).toBe("2348031234567")
    expect(normalisePhone("8031234567")).toBe("2348031234567")
    expect(normalisePhone("+234 803 123 4567")).toBe("2348031234567")
  })

  it("keeps a foreign number as typed", () => {
    expect(normalisePhone("+44 7700 900123")).toBe("447700900123")
  })

  it("rejects what cannot be a phone number", () => {
    expect(normalisePhone("12345")).toBeNull()
    expect(normalisePhone("call me")).toBeNull()
    expect(normalisePhone("0803123456789012")).toBeNull()
  })
})

describe("buildWhatsAppMessage", () => {
  it("writes the answers in the visitor's voice with the ref", () => {
    expect(buildWhatsAppMessage(answers, "S-AB2CD")).toBe(
      "Hi Dailzero, I'm Amaka from Amaka Styles. I run a fashion and clothing business and get 10 to 50 customer chats a day. My biggest problem is messages that come at night. I'd like an AI agent for my WhatsApp. (Ref S-AB2CD)",
    )
  })

  it("leaves the business out when it was not given", () => {
    expect(buildWhatsAppMessage({ ...answers, business: " " }, "S-AB2CD")).toContain("I'm Amaka. I run")
  })
})

describe("buildWhatsAppUrl", () => {
  it("points at the sales number with the message encoded", () => {
    const url = new URL(buildWhatsAppUrl(answers, "S-AB2CD"))
    expect(url.origin + url.pathname).toBe(`https://wa.me/${SALES_WHATSAPP}`)
    expect(url.searchParams.get("text")).toBe(buildWhatsAppMessage(answers, "S-AB2CD"))
  })
})

describe("makeRef", () => {
  it("is S- plus five characters that cannot be misread", () => {
    expect(makeRef()).toMatch(/^S-[A-HJ-NP-Z2-9]{5}$/)
    expect(makeRef(() => 0)).toBe("S-AAAAA")
  })
})

describe("resolveBusinessKind", () => {
  it("keeps a listed kind as chosen", () => {
    expect(resolveBusinessKind("Real estate", "ignored")).toBe("Real estate")
  })

  it("keeps what was typed when Other is chosen", () => {
    expect(resolveBusinessKind("Other", "  Car parts ")).toBe("Car parts")
  })

  it("is empty when Other is chosen and nothing is typed", () => {
    expect(resolveBusinessKind("Other", "   ")).toBe("")
  })
})
