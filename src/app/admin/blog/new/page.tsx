import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { lagosToday } from "@/lib/blog"
import { BlogEditor } from "@/components/admin/BlogEditor"
import styles from "../page.module.css"

export default async function NewBlogPostPage() {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") redirect("/dashboard")

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>New post</h1>
      </div>
      <BlogEditor post={null} today={lagosToday()} />
    </div>
  )
}
