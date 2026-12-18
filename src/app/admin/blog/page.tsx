import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { toAdminPost } from "@/lib/blog-admin"
import styles from "./page.module.css"

function stateOf(post: { status: string; live: boolean }) {
  if (post.status === "draft") return { label: "Draft", className: styles.draft }
  return post.live ? { label: "Live", className: styles.live } : { label: "Scheduled", className: styles.scheduled }
}

export default async function AdminBlogPage() {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") redirect("/dashboard")

  const rows = await db.blogPost.findMany({
    orderBy: [{ listOrder: "desc" }, { id: "desc" }],
    omit: { body: true },
  })
  const posts = rows.map((r) => toAdminPost({ ...r, body: "" }))
  const liveCount = posts.filter((p) => p.live).length

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Blog</h1>
          <p className={styles.subtitle}>
            {liveCount} live of {posts.length}. Publishing takes effect straight away, no deploy needed.
          </p>
        </div>
        <Link href="/admin/blog/new" className={styles.newBtn}>New post</Link>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Status</th>
              <th>Date</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => {
              const state = stateOf(post)
              return (
                <tr key={post.id}>
                  <td>
                    <Link href={`/admin/blog/${post.id}`} className={styles.postTitle}>{post.title}</Link>
                    <span className={styles.slug}>/blog/{post.slug}</span>
                  </td>
                  <td className={styles.muted}>{post.category}</td>
                  <td><span className={`${styles.badge} ${state.className}`}>{state.label}</span></td>
                  <td className={styles.muted}>{post.revisedAt ?? post.publishedAt}</td>
                  <td className={styles.actions}>
                    {post.live && (
                      <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" className={styles.viewLink}>View</a>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
