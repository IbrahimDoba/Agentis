import { unstable_cache, revalidateTag } from "next/cache"
import { db } from "@/lib/db"
import type { BlogArticle, BlogPost } from "@/lib/blog-types"

// Every public read of the blog is cached under this tag and dropped the moment
// a post is written, so a publish shows up on the next request without a deploy.
const BLOG_TAG = "blog"

// The backstop for anything that changes without a write, such as a scheduled
// post whose date arrives. The date is also part of the cache key below, so in
// practice a scheduled post appears at Lagos midnight.
const MAX_AGE_SECONDS = 3600

/** Today in Lagos as "YYYY-MM-DD", the day a scheduled post goes live. */
export function lagosToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(now)
}

const day = (d: Date) => d.toISOString().slice(0, 10)

const POST_FIELDS = {
  id: true,
  slug: true,
  title: true,
  category: true,
  metaDescription: true,
  primaryKeyword: true,
  excerpt: true,
  publishedAt: true,
  revisedAt: true,
} as const

type PostRow = {
  id: number
  slug: string
  title: string
  category: string
  metaDescription: string
  primaryKeyword: string
  excerpt: string
  publishedAt: Date
  revisedAt: Date | null
}

function toPost(row: PostRow): BlogPost {
  const { revisedAt, publishedAt, ...rest } = row
  return { ...rest, publishedAt: day(publishedAt), ...(revisedAt ? { updatedAt: day(revisedAt) } : {}) }
}

const livePosts = (today: string) => ({ status: "published", publishedAt: { lte: new Date(today) } })

const cachedPosts = unstable_cache(
  async (today: string): Promise<BlogPost[]> => {
    const rows = await db.blogPost.findMany({
      where: livePosts(today),
      orderBy: [{ listOrder: "desc" }, { id: "desc" }],
      select: POST_FIELDS,
    })
    return rows.map(toPost)
  },
  ["blog-posts"],
  { tags: [BLOG_TAG], revalidate: MAX_AGE_SECONDS },
)

const cachedArticle = unstable_cache(
  async (slug: string, today: string): Promise<BlogArticle | null> => {
    const row = await db.blogPost.findFirst({
      where: { slug, ...livePosts(today) },
      select: { ...POST_FIELDS, body: true },
    })
    return row ? { ...toPost(row), body: row.body.trim() } : null
  },
  ["blog-article"],
  { tags: [BLOG_TAG], revalidate: MAX_AGE_SECONDS },
)

/** Published posts in /blog order, newest batch first. */
export function getPublishedPosts(): Promise<BlogPost[]> {
  return cachedPosts(lagosToday())
}

/** One published post with its body, or null for a draft, future or unknown slug. */
export function getPublishedArticle(slug: string): Promise<BlogArticle | null> {
  return cachedArticle(slug, lagosToday())
}

/**
 * Drop every cached blog read. `expire: 0` makes the next request wait for
 * fresh data instead of being served the old page once more.
 */
export function refreshBlog() {
  revalidateTag(BLOG_TAG, { expire: 0 })
}
