"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useToast } from "@/context/ToastContext"
import { articleProblems } from "@/lib/blog-content"
import { BLOG_CATEGORIES } from "@/lib/blog-types"
import { renderMarkdown } from "@/lib/markdown"
import type { AdminBlogPost } from "@/lib/blog-admin"
import prose from "@/app/(marketing)/blog/[slug]/page.module.css"
import styles from "./BlogEditor.module.css"

type Draft = Pick<
  AdminBlogPost,
  "slug" | "title" | "category" | "metaDescription" | "primaryKeyword" | "excerpt" | "body" | "publishedAt" | "revisedAt"
>

const slugify = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90)

interface Props {
  post: AdminBlogPost | null
  today: string
}

export function BlogEditor({ post, today }: Props) {
  const router = useRouter()
  const { showToast } = useToast()
  const [draft, setDraft] = useState<Draft>(() => ({
    slug: post?.slug ?? "",
    title: post?.title ?? "",
    category: post?.category ?? "Guides",
    metaDescription: post?.metaDescription ?? "",
    primaryKeyword: post?.primaryKeyword ?? "",
    excerpt: post?.excerpt ?? "",
    body: post?.body ?? "",
    publishedAt: post?.publishedAt ?? today,
    revisedAt: post?.revisedAt ?? null,
  }))
  // A new post's slug follows its title until someone edits the slug itself.
  const [slugTouched, setSlugTouched] = useState(Boolean(post))
  const [tab, setTab] = useState<"write" | "preview">("write")
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const status = post?.status ?? "draft"
  const problems = useMemo(() => articleProblems(draft), [draft])
  const preview = useMemo(() => (tab === "preview" ? renderMarkdown(draft.body.trim()) : null), [tab, draft.body])
  const scheduled = draft.publishedAt > today

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }))

  async function save(nextStatus: "draft" | "published") {
    setSaving(true)
    try {
      const res = await fetch(post ? `/api/admin/blog/${post.id}` : "/api/admin/blog", {
        method: post ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, status: nextStatus }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        showToast(data.problems?.[0] ?? data.error ?? "Could not save", "error")
        return
      }
      const verb = nextStatus === "draft"
        ? (status === "published" ? "Unpublished" : "Draft saved")
        : (status === "published" ? "Changes are live" : scheduled ? `Scheduled for ${draft.publishedAt}` : "Published")
      showToast(verb)
      if (post) router.refresh()
      else router.replace(`/admin/blog/${data.post.id}`)
    } catch {
      showToast("Could not reach the server", "error")
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!post) return
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/blog/${post.id}`, { method: "DELETE" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        showToast(data.error ?? "Could not delete", "error")
        return
      }
      showToast("Draft deleted")
      router.replace("/admin/blog")
      router.refresh()
    } finally {
      setSaving(false)
    }
  }

  const categories = BLOG_CATEGORIES.includes(draft.category as (typeof BLOG_CATEGORIES)[number])
    ? BLOG_CATEGORIES
    : [draft.category, ...BLOG_CATEGORIES]

  return (
    <div className={styles.root}>
      <div className={styles.main}>
        <label className={styles.field}>
          <span className={styles.label}>Title</span>
          <input
            className={styles.input}
            value={draft.title}
            onChange={(e) => {
              const title = e.target.value
              setDraft((d) => ({ ...d, title, ...(slugTouched ? {} : { slug: slugify(title) }) }))
            }}
          />
        </label>

        <label className={styles.field}>
          <span className={styles.label}>URL</span>
          <div className={styles.slugRow}>
            <span className={styles.slugPrefix}>/blog/</span>
            <input
              className={styles.input}
              value={draft.slug}
              spellCheck={false}
              onChange={(e) => {
                setSlugTouched(true)
                set("slug", e.target.value)
              }}
            />
          </div>
          {status === "published" && post && draft.slug !== post.slug && (
            <span className={styles.warn}>Changing a live URL breaks links to it. Keep the old slug unless you must.</span>
          )}
        </label>

        <div className={styles.tabs} role="tablist">
          <button type="button" role="tab" aria-selected={tab === "write"} className={tab === "write" ? styles.tabActive : styles.tab} onClick={() => setTab("write")}>
            Write
          </button>
          <button type="button" role="tab" aria-selected={tab === "preview"} className={tab === "preview" ? styles.tabActive : styles.tab} onClick={() => setTab("preview")}>
            Preview
          </button>
        </div>

        {tab === "write" ? (
          <textarea
            className={styles.body}
            value={draft.body}
            spellCheck
            aria-label="Article in Markdown"
            placeholder={"Open with the answer in plain words.\n\n### A section heading\n\nText…\n\n### Frequently asked questions\n\n#### A question?\n\nThe answer."}
            onChange={(e) => set("body", e.target.value)}
          />
        ) : (
          <div className={styles.preview}>
            <h1 className={styles.previewTitle}>{draft.title || "Untitled"}</h1>
            <div className={prose.prose}>{preview}</div>
          </div>
        )}
      </div>

      <aside className={styles.side}>
        <div className={styles.card}>
          <div className={styles.statusRow}>
            <span className={styles.label}>Status</span>
            <span className={styles.status}>
              {status === "draft" ? "Draft" : post?.live ? "Live" : "Scheduled"}
            </span>
          </div>

          {problems.length > 0 && (
            <ul className={styles.problems} aria-live="polite">
              {problems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          )}

          <div className={styles.buttons}>
            {status === "draft" ? (
              <>
                <button type="button" className={styles.primary} disabled={saving || problems.length > 0} onClick={() => save("published")}>
                  {scheduled ? "Schedule" : "Publish"}
                </button>
                <button type="button" className={styles.secondary} disabled={saving || !draft.title.trim() || !draft.slug.trim()} onClick={() => save("draft")}>
                  Save draft
                </button>
              </>
            ) : (
              <>
                <button type="button" className={styles.primary} disabled={saving || problems.length > 0} onClick={() => save("published")}>
                  Save changes
                </button>
                <button type="button" className={styles.secondary} disabled={saving} onClick={() => save("draft")}>
                  Unpublish
                </button>
              </>
            )}
          </div>

          {post?.live && (
            <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" className={styles.viewLink}>View live post</a>
          )}
        </div>

        <div className={styles.card}>
          <label className={styles.field}>
            <span className={styles.label}>Category</span>
            <select className={styles.input} value={draft.category} onChange={(e) => set("category", e.target.value)}>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Publish date</span>
            <input type="date" className={styles.input} value={draft.publishedAt} onChange={(e) => set("publishedAt", e.target.value || today)} />
            {scheduled && <span className={styles.hint}>Goes live on this date, Lagos time.</span>}
          </label>

          {post && (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={draft.revisedAt === today}
                onChange={(e) => set("revisedAt", e.target.checked ? today : post.revisedAt === today ? null : post.revisedAt)}
              />
              <span>Mark as updated today</span>
            </label>
          )}
          {post && <span className={styles.hint}>Tick this after a real rewrite. The page then shows the new date and tells Google it changed.</span>}
        </div>

        <div className={styles.card}>
          <label className={styles.field}>
            <span className={styles.label}>Main keyword</span>
            <input className={styles.input} value={draft.primaryKeyword} onChange={(e) => set("primaryKeyword", e.target.value)} />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>
              Meta description <span className={styles.count}>{draft.metaDescription.length}/158</span>
            </span>
            <textarea className={styles.small} rows={4} value={draft.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Excerpt</span>
            <textarea className={styles.small} rows={4} value={draft.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
            <span className={styles.hint}>Shown on the blog list and in llms.txt.</span>
          </label>
        </div>

        {post && status === "draft" && (
          <button
            type="button"
            className={styles.delete}
            disabled={saving}
            onClick={() => (confirmDelete ? remove() : setConfirmDelete(true))}
            onBlur={() => setConfirmDelete(false)}
          >
            {confirmDelete ? "Click again to delete this draft" : "Delete draft"}
          </button>
        )}

        <Link href="/admin/blog" className={styles.back}>Back to all posts</Link>
      </aside>
    </div>
  )
}
