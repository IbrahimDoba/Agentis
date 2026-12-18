import { describe, it, expect } from "vitest"
import { articleProblems, getArticleFaqs } from "./blog-content"

const FAQS = "### Frequently asked questions\n\n#### One?\n\nYes.\n\n#### Two?\n\nYes.\n\n#### Three?\n\nYes."

const ready = {
  slug: "how-to-sell-on-whatsapp",
  title: "How to sell on WhatsApp",
  metaDescription: "A short guide.",
  excerpt: "The short answer.",
  body: `The answer first.\n\n### Steps\n\nDo this.\n\n${FAQS}`,
}

describe("article FAQs", () => {
  it("strips Markdown from extracted questions and answers", () => {
    const faqs = getArticleFaqs("Intro\n\n### Frequently asked questions\n\n#### Is it **free**?\n\nYes, see [pricing](/pricing).\n\n### Next\n\n#### Not a question")
    expect(faqs).toEqual([{ q: "Is it free?", a: "Yes, see pricing." }])
  })
})

// These are the checks that ran as a test over every article file before each
// deploy. With posts in the database they run on publish instead.
describe("articleProblems", () => {
  it("passes an article that follows every rule", () => {
    expect(articleProblems(ready)).toEqual([])
  })

  it("refuses a body that opens with a heading, since the page prints the title", () => {
    expect(articleProblems({ ...ready, body: `### Intro\n\n${ready.body}` })).toHaveLength(1)
  })

  it("refuses fewer than three FAQ questions", () => {
    const body = "Text.\n\n### Frequently asked questions\n\n#### One?\n\nYes."
    expect(articleProblems({ ...ready, body })[0]).toMatch(/found 1/)
  })

  it("refuses em and en dashes anywhere a reader sees them", () => {
    expect(articleProblems({ ...ready, title: "Sell more — today" })).toEqual(["Remove the em or en dash from the title."])
    expect(articleProblems({ ...ready, body: `Pages 1–2.\n\n${FAQS}` })).toEqual(["Remove the em or en dash from the article."])
  })

  it("refuses a slug that would make an awkward or broken URL", () => {
    for (const slug of ["Has-Caps", "double--hyphen", "-edge", "spaces here", ""]) {
      expect(articleProblems({ ...ready, slug })).toHaveLength(1)
    }
  })

  it("names every missing field", () => {
    expect(articleProblems({ slug: "x", title: " ", metaDescription: "", excerpt: "", body: "" })).toHaveLength(4)
  })
})
