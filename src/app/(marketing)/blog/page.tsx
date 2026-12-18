import { BlogIndex } from "@/components/blog/BlogIndex"
import { getPublishedPosts } from "@/lib/blog"

// Rendered on request from the cached post list, so a newly published post is
// listed without a deploy. See lib/blog.ts.
export const dynamic = "force-dynamic"

export default async function BlogPage() {
  return <BlogIndex posts={await getPublishedPosts()} />
}
