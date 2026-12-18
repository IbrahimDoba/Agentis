import { describe, expect, it } from "vitest"
import type { BlogPost } from "./blog-types"
import { relatedPosts, nextPosts } from "./blog-related"

// A spread of real-looking titles. Posts now live in the database, so the test
// builds its own list rather than reading the live blog.
const TOPICS = [
  "How to sell on WhatsApp", "WhatsApp broadcast limits", "WhatsApp catalog setup", "Restaurant order taking",
  "Hotel booking enquiries", "Real estate viewing requests", "Fintech customer support", "Agency client follow up",
  "Status posting schedule", "Saving customer contacts", "Voice note replies", "Appointment reminders",
  "Comparing chatbot pricing", "Official API versus linked device", "Avoiding a WhatsApp ban", "Getting unbanned",
]
const CATEGORIES = ["Guides", "Comparisons", "E-commerce", "Real Estate"]

const posts: BlogPost[] = Array.from({ length: 48 }, (_, i) => ({
  id: i + 1,
  slug: `post-${i + 1}`,
  title: `${TOPICS[i % TOPICS.length]} ${i < 16 ? "" : i < 32 ? "for shops" : "in Lagos"}`.trim(),
  category: CATEGORIES[i % CATEGORIES.length],
  metaDescription: "",
  primaryKeyword: TOPICS[(i * 5) % TOPICS.length].toLowerCase(),
  excerpt: "",
  publishedAt: "2026-01-01",
}))

function linksFrom(post: BlogPost) {
  const related = relatedPosts(post, posts)
  return { related, more: nextPosts(post, posts, related) }
}

describe("blog article links", () => {
  it("never links a post to itself or to the same post twice", () => {
    for (const post of posts) {
      const { related, more } = linksFrom(post)
      const ids = [...related, ...more].map((p) => p.id)
      expect(ids).not.toContain(post.id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(ids.length).toBe(6)
    }
  })

  // The reason this exists: 85 of 160 posts once had no link from any other article.
  it("gives every post a link from at least one other article", () => {
    const inbound = new Map<number, number>()
    for (const post of posts) {
      const { related, more } = linksFrom(post)
      for (const p of [...related, ...more]) inbound.set(p.id, (inbound.get(p.id) ?? 0) + 1)
    }
    const orphans = posts.filter((p) => !inbound.has(p.id)).map((p) => p.slug)
    expect(orphans).toEqual([])
  })
})
