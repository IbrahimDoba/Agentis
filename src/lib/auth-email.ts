import { db } from "@/lib/db"

// Only Gmail's consumer domains have documented dot and plus equivalence.
// Keep other providers' local parts intact: their addressing rules may differ.
export function canonicalAccountEmail(email: string): string {
  const normalized = email.trim().toLowerCase()
  const at = normalized.lastIndexOf("@")
  if (at < 0) return normalized
  const local = normalized.slice(0, at)
  const domain = normalized.slice(at + 1)
  if (domain !== "gmail.com" && domain !== "googlemail.com") return normalized
  return `${local.split("+")[0].replaceAll(".", "")}@gmail.com`
}

export async function accountEmailExists(resellerId: string, email: string): Promise<boolean> {
  const canonical = canonicalAccountEmail(email)
  const rows = await db.$queryRaw<{ exists: boolean }[]>`
    SELECT EXISTS (SELECT 1 FROM "User"
      WHERE "resellerId" = ${resellerId} AND dz_account_email("email") = ${canonical}) AS "exists"
  `
  return rows[0]?.exists ?? false
}
