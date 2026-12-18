// What a public page needs to list or link a post. Dates are "YYYY-MM-DD"
// strings so the shape survives the cache and the client boundary unchanged.
export interface BlogPost {
  id: number
  slug: string
  title: string
  category: string
  metaDescription: string
  primaryKeyword: string
  excerpt: string
  publishedAt: string
  // Set when the article body was last rewritten; shown in place of the
  // original date and reported as dateModified.
  updatedAt?: string
}

export interface BlogArticle extends BlogPost {
  body: string
}

export const BLOG_CATEGORIES = [
  "Guides",
  "Comparisons",
  "General SMBs",
  "E-commerce",
  "Real Estate",
  "Hotels / Hospitality",
  "Fintech / Finance",
  "Agencies / Freelancers",
] as const
