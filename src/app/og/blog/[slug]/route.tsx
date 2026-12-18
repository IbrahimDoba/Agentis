import { ImageResponse } from "next/og"
import { readFileSync } from "fs"
import { join } from "path"
import { getPublishedArticle } from "@/lib/blog"

export const runtime = "nodejs"

const SIZE = { width: 1200, height: 630 }

// The share card for one article: its title on the brand background. A route
// rather than an opengraph-image file because the blog sets its own openGraph
// block, and that replaces any image inherited from a parent segment.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPublishedArticle(slug)
  if (!post) return new Response("Not found", { status: 404 })

  const logo = readFileSync(join(process.cwd(), "public/logo-removed-bg.png")).toString("base64")
  const titleSize = post.title.length > 70 ? 52 : post.title.length > 45 ? 60 : 70

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          background: "#0a1a0e",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          fontFamily: "sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: "760px",
            height: "760px",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(0,220,130,0.14) 0%, transparent 70%)",
            top: "-260px",
            right: "-220px",
          }}
        />

        <div style={{ display: "flex", alignItems: "center" }}>
          <img alt="" src={`data:image/png;base64,${logo}`} width={52} height={52} style={{ borderRadius: "12px" }} />
          <div style={{ marginLeft: "16px", fontSize: "30px", fontWeight: 700, color: "#ffffff", letterSpacing: "-1px" }}>
            Dailzero
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: "24px", color: "#00dc82", fontWeight: 500, marginBottom: "20px" }}>
            {post.category}
          </div>
          <div
            style={{
              fontSize: `${titleSize}px`,
              fontWeight: 700,
              color: "#ffffff",
              letterSpacing: "-2px",
              lineHeight: 1.12,
              display: "flex",
            }}
          >
            {post.title}
          </div>
        </div>

        <div style={{ fontSize: "20px", color: "rgba(255,255,255,0.4)", display: "flex" }}>dailzero.com/blog</div>
      </div>
    ),
    {
      ...SIZE,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" },
    },
  )
}
