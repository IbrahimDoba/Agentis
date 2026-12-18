import { timingSafeEqual } from "crypto"
import type { NextRequest } from "next/server"
import { z } from "zod"
import { auth } from "@/lib/auth"
import { lagosToday } from "@/lib/blog"

/**
 * An admin session, or `Authorization: Bearer <BLOG_API_KEY>` so a post can be
 * published from a script or an assistant without a browser login. The key is
 * optional: with it unset, only admins in the dashboard can write.
 */
export async function canEditBlog(req: NextRequest): Promise<boolean> {
  const key = process.env.BLOG_API_KEY
  const header = req.headers.get("authorization") ?? ""
  if (key && header.startsWith("Bearer ")) {
    const given = Buffer.from(header.slice(7).trim())
    const expected = Buffer.from(key)
    // timingSafeEqual throws on a length mismatch, so compare lengths first.
    return given.length === expected.length && timingSafeEqual(given, expected)
  }
  const session = await auth()
  return session?.user.role === "ADMIN"
}

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")

const fields = {
  slug: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(60),
  metaDescription: z.string().trim().max(300),
  primaryKeyword: z.string().trim().max(120),
  excerpt: z.string().trim().max(400),
  body: z.string().max(200_000),
  status: z.enum(["draft", "published"]),
  publishedAt: date,
  revisedAt: date.nullable(),
}

export const createPostSchema = z.object({
  ...fields,
  metaDescription: fields.metaDescription.default(""),
  primaryKeyword: fields.primaryKeyword.default(""),
  excerpt: fields.excerpt.default(""),
  body: fields.body.default(""),
  status: fields.status.default("draft"),
  publishedAt: fields.publishedAt.optional(),
  revisedAt: fields.revisedAt.optional(),
})

export const updatePostSchema = z.object(fields).partial()

/** "YYYY-MM-DD" to the Date a `@db.Date` column stores. */
export const toDbDate = (value: string) => new Date(`${value}T00:00:00.000Z`)

type Row = {
  id: number
  slug: string
  title: string
  category: string
  metaDescription: string
  primaryKeyword: string
  excerpt: string
  body: string
  status: string
  publishedAt: Date
  revisedAt: Date | null
  listOrder: number
  createdAt: Date
  updatedAt: Date
}

export type AdminBlogPost = ReturnType<typeof toAdminPost>

export function toAdminPost(row: Row) {
  const publishedAt = row.publishedAt.toISOString().slice(0, 10)
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    metaDescription: row.metaDescription,
    primaryKeyword: row.primaryKeyword,
    excerpt: row.excerpt,
    body: row.body,
    status: row.status as "draft" | "published",
    publishedAt,
    revisedAt: row.revisedAt ? row.revisedAt.toISOString().slice(0, 10) : null,
    // Published with a future date means scheduled.
    live: row.status === "published" && publishedAt <= lagosToday(),
    listOrder: row.listOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export const isUniqueViolation = (err: unknown) =>
  typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002"
