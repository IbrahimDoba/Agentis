import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { refreshBlog, lagosToday } from "@/lib/blog"
import { articleProblems } from "@/lib/blog-content"
import { canEditBlog, createPostSchema, isUniqueViolation, toAdminPost, toDbDate } from "@/lib/blog-admin"

// Every post, drafts and scheduled included, without bodies.
export async function GET(req: NextRequest) {
  if (!(await canEditBlog(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    const rows = await db.blogPost.findMany({
      orderBy: [{ listOrder: "desc" }, { id: "desc" }],
      omit: { body: true },
    })
    return NextResponse.json({ posts: rows.map((r) => ({ ...toAdminPost({ ...r, body: "" }), body: undefined })) })
  } catch (error) {
    console.error("[GET /api/admin/blog]", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  if (!(await canEditBlog(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const parsed = createPostSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 })
  }
  const input = parsed.data

  if (input.status === "published") {
    const problems = articleProblems(input)
    if (problems.length) return NextResponse.json({ error: "Not ready to publish", problems }, { status: 400 })
  }

  try {
    const top = await db.blogPost.aggregate({ _max: { listOrder: true } })
    const row = await db.blogPost.create({
      data: {
        ...input,
        publishedAt: toDbDate(input.publishedAt ?? lagosToday()),
        revisedAt: input.revisedAt ? toDbDate(input.revisedAt) : null,
        listOrder: (top._max.listOrder ?? 0) + 1,
      },
    })
    refreshBlog()
    return NextResponse.json({ post: toAdminPost(row) }, { status: 201 })
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: "Another post already uses this slug" }, { status: 409 })
    }
    console.error("[POST /api/admin/blog]", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
