import type { BlogPost } from "@/data/blog-posts"

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "can", "do", "does", "for", "from", "how", "in", "is", "it", "of", "on", "or",
  "the", "to", "use", "using", "vs", "what", "which", "why", "with", "your", "you",
  // In nearly every title, so they say nothing about what a post is about.
  "whatsapp", "ai", "nigeria", "nigerian", "business", "businesses", "dailzero",
])

function topicWords(post: BlogPost): Set<string> {
  const words = `${post.title} ${post.primaryKeyword}`.toLowerCase().match(/[a-z0-9]+/g) ?? []
  return new Set(words.filter((w) => w.length > 2 && !STOP_WORDS.has(w)))
}

function overlap(a: Set<string>, b: Set<string>): number {
  let shared = 0
  for (const w of a) if (b.has(w)) shared++
  return shared / Math.max(1, Math.min(a.size, b.size))
}

/**
 * The posts closest in topic to this one. The old pick was "first three in the
 * category", which sent every link in a category to the same three posts and
 * left most of the blog with no inbound links at all.
 */
export function relatedPosts(post: BlogPost, all: BlogPost[], count = 3): BlogPost[] {
  const words = topicWords(post)
  return all
    .filter((p) => p.id !== post.id)
    .map((p) => ({
      post: p,
      score: overlap(words, topicWords(p)) + (p.category === post.category ? 0.25 : 0),
    }))
    // Ties go to the nearest post in the list, so they spread instead of piling up.
    .sort((a, b) => b.score - a.score || Math.abs(a.post.id - post.id) - Math.abs(b.post.id - post.id))
    .slice(0, count)
    .map((r) => r.post)
}

/**
 * The next posts in list order, wrapping at the end. Every post is "next" for
 * the ones before it, so this guarantees each article is linked from others.
 */
export function nextPosts(post: BlogPost, all: BlogPost[], exclude: BlogPost[], count = 3): BlogPost[] {
  const start = all.findIndex((p) => p.id === post.id)
  const skip = new Set([post.id, ...exclude.map((p) => p.id)])
  const picked: BlogPost[] = []
  for (let i = 1; i < all.length && picked.length < count; i++) {
    const candidate = all[(start + i) % all.length]
    if (!skip.has(candidate.id)) picked.push(candidate)
  }
  return picked
}
