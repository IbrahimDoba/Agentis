import type { Faq } from "@/lib/seo"

const FAQ_HEADING = /^### frequently asked questions\s*$/im

/**
 * The questions under an article's "Frequently asked questions" heading, as
 * plain text, for FAQ structured data. Each question is a "#### " heading and
 * its answer is the text up to the next heading.
 */
export function getArticleFaqs(content: string): Faq[] {
  const start = content.search(FAQ_HEADING)
  if (start === -1) return []
  const rest = content.slice(start).split("\n").slice(1)
  const faqs: Faq[] = []
  let q: string | null = null
  let a: string[] = []
  const flush = () => {
    if (q && a.length) faqs.push({ q, a: plain(a.join(" ")) })
    q = null
    a = []
  }
  for (const line of rest) {
    if (line.startsWith("#### ")) {
      flush()
      q = plain(line.slice(5))
    } else if (line.startsWith("### ")) {
      break
    } else if (q && line.trim()) {
      a.push(line.replace(/^(- |\d+\. |> )/, "").trim())
    }
  }
  flush()
  return faqs
}

// Strip the Markdown the renderer supports, leaving readable text.
function plain(text: string): string {
  return text
    .replace(/\[(.+?)\]\((.+?)\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DASHES = /[–—]/

export interface ArticleDraft {
  slug: string
  title: string
  metaDescription: string
  excerpt: string
  body: string
}

/**
 * Why an article may not go live yet, in words for the editor. Publishing is
 * refused while this is non-empty; drafts may be saved in any state. These are
 * the rules the file-based blog enforced in a test before every deploy.
 */
export function articleProblems(post: ArticleDraft): string[] {
  const problems: string[] = []
  const body = post.body.trim()
  if (!SLUG_PATTERN.test(post.slug)) problems.push("The URL slug may only use lowercase letters, numbers and single hyphens.")
  if (!post.title.trim()) problems.push("Add a title.")
  if (!post.metaDescription.trim()) problems.push("Add a meta description.")
  if (!post.excerpt.trim()) problems.push("Add an excerpt.")
  if (!body) problems.push("The article is empty.")
  else if (body.startsWith("#")) problems.push("Don't start the article with a heading. The page already prints the title.")
  const faqs = getArticleFaqs(body).length
  if (body && faqs < 3) {
    problems.push(`End with "### Frequently asked questions" and at least 3 "####" questions (found ${faqs}).`)
  }
  const fields: Array<[string, string]> = [
    ["title", post.title],
    ["excerpt", post.excerpt],
    ["meta description", post.metaDescription],
    ["article", body],
  ]
  for (const [field, text] of fields) {
    if (DASHES.test(text)) problems.push(`Remove the em or en dash from the ${field}.`)
  }
  return problems
}
