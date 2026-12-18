import { notFound, redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { lagosToday } from "@/lib/blog"
import { toAdminPost } from "@/lib/blog-admin"
import { BlogEditor } from "@/components/admin/BlogEditor"
import styles from "../page.module.css"

export default async function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") redirect("/dashboard")

  const id = Math.floor(Number((await params).id))
  if (!Number.isFinite(id) || id < 1) notFound()
  const row = await db.blogPost.findUnique({ where: { id } })
  if (!row) notFound()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Edit post</h1>
      </div>
      {/* Keyed so saving and refreshing resets the form to what was stored. */}
      <BlogEditor key={row.updatedAt.toISOString()} post={toAdminPost(row)} today={lagosToday()} />
    </div>
  )
}
