import { describe, expect, it } from "vitest"
import { canonicalAccountEmail } from "./auth-email"

describe("account email equivalence", () => {
  it("recognizes consumer Gmail aliases", () => {
    expect(canonicalAccountEmail(" Ibra.Him+1@GoogleMail.com ")).toBe("ibrahim@gmail.com")
    expect(canonicalAccountEmail("ibrahim@gmail.com")).toBe("ibrahim@gmail.com")
  })
  it("does not assume custom domains ignore dots or tags", () => {
    expect(canonicalAccountEmail(" Ada+Shop@Example.com ")).toBe("ada+shop@example.com")
    expect(canonicalAccountEmail("ada.smith@example.com")).toBe("ada.smith@example.com")
  })
})
