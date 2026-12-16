import { describe, expect, it } from "vitest"
import { blogPosts } from "@/data/blog-posts"
import { relatedPosts, nextPosts } from "./blog-related"

function linksFrom(post: (typeof blogPosts)[number]) {
  const related = relatedPosts(post, blogPosts)
  return { related, more: nextPosts(post, blogPosts, related) }
}

describe("blog article links", () => {
  it("never links a post to itself or to the same post twice", () => {
    for (const post of blogPosts) {
      const { related, more } = linksFrom(post)
      const ids = [...related, ...more].map((p) => p.id)
      expect(ids).not.toContain(post.id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(ids.length).toBe(6)
    }
  })

  // The reason this exists: 85 of 160 posts had no link from any other article.
  it("gives every post a link from at least one other article", () => {
    const inbound = new Map<number, number>()
    for (const post of blogPosts) {
      const { related, more } = linksFrom(post)
      for (const p of [...related, ...more]) inbound.set(p.id, (inbound.get(p.id) ?? 0) + 1)
    }
    const orphans = blogPosts.filter((p) => !inbound.has(p.id)).map((p) => p.slug)
    expect(orphans).toEqual([])
  })
})
