import { MetadataRoute } from "next"
import { getPublishedPosts } from "@/lib/blog"
import type { BlogPost } from "@/lib/blog-types"
import { SITE_URL as BASE_URL } from "@/lib/seo"

// Static pages carry no lastModified on purpose. Stamping them with the request
// time made every date in this file change on every fetch, and Google stops
// trusting lastmod it can see is not real. Only articles have a true date.
// Built on request: posts come from the database, which the image build has none of.
export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // A database outage should cost the article URLs for one fetch, not the
  // whole sitemap: a missing URL is not taken as a removal.
  const blogPosts: BlogPost[] = await getPublishedPosts().catch((err) => {
    console.error("[sitemap] blog posts unavailable", err)
    return []
  })

  return [
    {
      url: `${BASE_URL}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${BASE_URL}/pricing`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/how-it-works`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/features`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/developers`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/contact`,
      changeFrequency: "yearly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/blog`,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/careers`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/terms`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/privacy`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/security`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/signup`,
      changeFrequency: "yearly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/changelog`,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/data-deletion`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    // Solution pages
    ...[
      "ecommerce",
      "restaurants",
      "real-estate",
      "healthcare",
      "logistics",
      "finance",
      "customer-support",
      "lead-generation",
      "appointment-booking",
      "broadcasts",
    ].map((slug) => ({
      url: `${BASE_URL}/solutions/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.85,
    })),

    ...blogPosts.map((post) => ({
      url: `${BASE_URL}/blog/${post.slug}`,
      // The rewrite date when there is one, so a crawler can tell the article
      // changed since it last looked.
      lastModified: new Date(post.updatedAt ?? post.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ]
}
