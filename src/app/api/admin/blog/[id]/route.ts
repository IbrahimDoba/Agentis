import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { refreshBlog } from "@/lib/blog"
import { articleProblems } from "@/lib/blog-content"
import { canEditBlog, isUniqueViolation, toAdminPost, toDbDate, updatePostSchema } from "@/lib/blog-admin"

type Ctx = { params: Promise<{ id: string }> }

async function postId(ctx: Ctx): Promise<number | null> {
  const id = Math.floor(Number((await ctx.params).id))
  return Number.isFinite(id) && id > 0 ? id : null
}

export async function GET(req: NextRequest, ctx: Ctx) {
  if (!(await canEditBlog(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const id = await postId(ctx)
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 })

  try {
    const row = await db.blogPost.findUnique({ where: { id } })
    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 })
    return NextResponse.json({ post: toAdminPost(row) })
  } catch (error) {
    console.error("[GET /api/admin/blog/:id]", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  if (!(await canEditBlog(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const id = await postId(ctx)
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 })

  const parsed = updatePostSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 })
  }
  const input = parsed.data

  try {
    const current = await db.blogPost.findUnique({ where: { id } })
    if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 })

    // Checked against the post as it will be after this edit, so an edit to a
    // live post cannot break the rules it was published under.
    const next = { ...current, ...input }
    if (next.status === "published") {
      const problems = articleProblems(next)
      if (problems.length) return NextResponse.json({ error: "Not ready to publish", problems }, { status: 400 })
    }

    const { publishedAt, revisedAt, ...rest } = input
    const row = await db.blogPost.update({
      where: { id },
      data: {
        ...rest,
        ...(publishedAt ? { publishedAt: toDbDate(publishedAt) } : {}),
        ...(revisedAt !== undefined ? { revisedAt: revisedAt ? toDbDate(revisedAt) : null } : {}),
      },
    })
    refreshBlog()
    return NextResponse.json({ post: toAdminPost(row) })
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: "Another post already uses this slug" }, { status: 409 })
    }
    console.error("[PATCH /api/admin/blog/:id]", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Drafts only. A published post has a URL that search engines and other sites
// point at, so it must be unpublished on purpose first.
export async function DELETE(req: NextRequest, ctx: Ctx) {
  if (!(await canEditBlog(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const id = await postId(ctx)
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 })

  try {
    const { count } = await db.blogPost.deleteMany({ where: { id, status: "draft" } })
    if (count === 0) {
      const exists = await db.blogPost.count({ where: { id } })
      return exists
        ? NextResponse.json({ error: "Unpublish the post before deleting it" }, { status: 409 })
        : NextResponse.json({ error: "Not found" }, { status: 404 })
    }
    refreshBlog()
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[DELETE /api/admin/blog/:id]", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
