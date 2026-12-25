import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowRight, Gauge, Hand, Plus, Sprout, TrendingDown } from "lucide-react"
import { getTenant } from "@/lib/tenant"
import { pageMetadata, HOME_FAQS, SITE_NAME } from "@/lib/seo"
import { getTutorial, type TutorialId } from "@/lib/tutorial-videos"
import { LogoIcon } from "@/components/landing/Logo"
import { testimonials } from "@/components/home/testimonials-data"
import { display, geist, geistMono } from "@/components/home/fonts"
import { StartFunnel } from "@/components/start/StartFunnel"
import { HeroVideo, VideoGuide, type StartVideo } from "@/components/start/StartVideos"
import home from "@/components/home/Home.module.css"
import styles from "@/components/start/Start.module.css"

// The page ads point at. Kept out of search so it does not compete with the
// home page for the same words.
export const metadata = {
  ...pageMetadata({
    title: "Still Losing Customers on WhatsApp?",
    description: "Put an AI agent on your own WhatsApp number. It answers every customer in seconds, takes orders and hands over to you when it matters.",
    path: "/start",
  }),
  robots: { index: false, follow: true },
}

// One label for the one thing this page asks for, wherever it appears.
const CTA = "Get my AI agent"

// The dashboard tutorials, in the order a new owner meets each screen. The
// titles here say what the owner gets done, not what the screen is called.
const GUIDE: { id: TutorialId; title: string }[] = [
  { id: "create-agent", title: "Create your AI agent" },
  { id: "agent-configuration", title: "Teach it your products and prices" },
  { id: "channels", title: "Connect your WhatsApp number" },
  { id: "conversations", title: "Read every chat and take over" },
  { id: "broadcasts", title: "Message all your customers at once" },
  { id: "status", title: "Post your Status on autopilot" },
]

const DAY = [
  { time: "7:00 am", text: "You wake up to messages from last night.", cost: "Some of those people already bought somewhere else." },
  { time: "12:30 pm", text: "The same price question, typed out again.", cost: "And again for the next person who asks." },
  { time: "3:00 pm", text: "Your ad is running and chats come in faster than you can reply.", cost: "You paid for every one of those clicks." },
  { time: "6:45 pm", text: "A customer said they would get back to you three days ago.", cost: "Nobody followed up." },
  { time: "11:47 pm", text: "Someone is ready to pay.", cost: "You are asleep." },
]

const SAFETY = [
  { icon: Gauge, name: "Sent at a human pace", desc: "Every message is queued and spaced out, never fired off in a burst." },
  { icon: Sprout, name: "New numbers are warmed up", desc: "A fresh number starts slowly and earns its way to sending more." },
  { icon: TrendingDown, name: "It slows down by itself", desc: "When WhatsApp signals a limit, sending backs off without you doing anything." },
  { icon: Hand, name: "You can take over anytime", desc: "Reply from your phone or the dashboard and the AI pauses on that chat." },
]

const FAQ_QUESTIONS = [
  "How much does Dailzero cost?",
  "Does Dailzero work with my existing WhatsApp number?",
  "Can I take over a conversation from the AI?",
  "Do I need a developer to set it up?",
]

export default async function StartPage() {
  // A reseller's domain has no Dailzero marketing, same as the home page.
  const tenant = await getTenant()
  if (tenant.id !== "platform") redirect("/signup")

  const guide: StartVideo[] = GUIDE.flatMap(({ id, title }) => {
    const video = getTutorial(id)
    return video ? [{ youtubeId: video.youtubeId, title, desc: video.description, duration: video.duration, thumbnail: video.thumbnail }] : []
  })
  // The dashboard tour opens the page: it shows the whole product in one go.
  const tour = getTutorial("dashboard-tour")
  const heroVideo: StartVideo | null = tour
    ? { youtubeId: tour.youtubeId, title: "A tour of your Dailzero dashboard", desc: tour.description, duration: tour.duration, thumbnail: tour.thumbnail }
    : null
  const faqs = HOME_FAQS.filter((f) => FAQ_QUESTIONS.includes(f.q))
  const [lead, ...others] = testimonials

  return (
    <div className={`${home.page} ${geist.variable} ${geistMono.variable} ${display.variable}`}>
      <header className={styles.bar}>
        <div className={styles.barInner}>
          <Link href="/" className={styles.brand}>
            <LogoIcon size={28} />
            {SITE_NAME}
          </Link>
          <a href="#start" className={styles.barCta}>{CTA}</a>
        </div>
      </header>

      <main>
        <section className={styles.hero}>
          <div className={styles.wrap}>
            <p className={styles.forWho}>For businesses that sell on WhatsApp.</p>
            <h1 className={styles.display}>
              Still losing customers <em>on WhatsApp?</em>
            </h1>
            <p className={styles.lede}>
              Put an AI agent on your number. It answers every customer in seconds, day and night.
            </p>
            <div className={styles.heroCta}>
              <a href="#start" className={styles.cta}>
                {CTA}
                <ArrowRight size={20} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {heroVideo && (
          <div className={`${styles.wrap} ${styles.heroVideo}`}>
            <HeroVideo video={heroVideo} />
            <p className={styles.heroVideoNote}>See where your agents, chats, broadcasts and billing live.</p>
          </div>
        )}

        <section className={styles.section}>
          <div className={styles.wrap}>
            <h2 className={styles.big}>A normal day on your WhatsApp.</h2>
            <ol className={styles.day}>
              {DAY.map((row) => (
                <li key={row.time} className={styles.dayRow}>
                  <span className={styles.dayTime}>{row.time}</span>
                  <p className={styles.dayText}>
                    {row.text} <span>{row.cost}</span>
                  </p>
                </li>
              ))}
            </ol>
            <p className={styles.dayClose}>
              <strong>None of this is your fault.</strong> One person cannot answer a whole market and still run the business.
            </p>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <h2 className={styles.big}>
              Not sure how it works? <em>Watch it.</em>
            </h2>
            <p className={styles.lede}>Six short videos, in the order you will use it. Each one is under three minutes.</p>
            <VideoGuide videos={guide} />
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <h2 className={styles.big}>Will my number get banned?</h2>
            <p className={styles.safeText}>
              A fair question, so here is the straight answer. No tool can promise a number will never be restricted. What we do is send the way a careful person would.
            </p>
            <ul className={styles.safeList}>
              {SAFETY.map(({ icon: Icon, name, desc }) => (
                <li key={name} className={styles.safeItem}>
                  <span className={styles.safeIcon}><Icon size={20} strokeWidth={1.75} aria-hidden="true" /></span>
                  <h3 className={styles.safeName}>{name}</h3>
                  <p className={styles.safeDesc}>{desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <figure style={{ margin: 0 }}>
              <blockquote className={styles.quoteLead}>&ldquo;{lead.quote}&rdquo;</blockquote>
              <figcaption className={styles.quoteBy}><strong>{lead.name}</strong>, {lead.role.toLowerCase()}</figcaption>
            </figure>
            <div className={styles.quotePair}>
              {others.map((t) => (
                <figure key={t.name} style={{ margin: 0 }}>
                  <blockquote className={styles.quoteSmall}>&ldquo;{t.quote}&rdquo;</blockquote>
                  <figcaption className={styles.quoteBy}><strong>{t.name}</strong>, {t.role.toLowerCase()}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section id="start" className={`${styles.section} ${styles.anchor}`}>
          <div className={styles.wrap}>
            <div className={styles.startGrid}>
              <div>
                <h2 className={styles.big}>Tell us about your business.</h2>
                <ol className={styles.next}>
                  <li><span><strong>Answer four questions.</strong> It takes about a minute.</span></li>
                  <li><span><strong>WhatsApp opens</strong> with your message already written. You only press send.</span></li>
                  <li><span><strong>Our own AI agent replies.</strong> It is the same product you are getting.</span></li>
                  <li><span><strong>Start your 7-day free trial.</strong> No card needed.</span></li>
                </ol>
              </div>
              <StartFunnel />
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <h2 className={styles.big}>Questions.</h2>
            <div className={styles.faqs}>
              {faqs.map((f) => (
                <details key={f.q} className={styles.faq}>
                  <summary className={styles.faqQ}>
                    <h3 className={styles.faqTitle}>{f.q}</h3>
                    <Plus size={22} aria-hidden="true" className={styles.faqIcon} />
                  </summary>
                  <p className={styles.faqA}>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.close}>
          <div className={styles.wrap}>
            <h2 className={styles.display}>
              Your customers are messaging <em>right now.</em>
            </h2>
            <a href="#start" className={styles.cta}>
              {CTA}
              <ArrowRight size={20} aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>

      <footer className={styles.foot}>
        <span>© 2026 {SITE_NAME}</span>
        <nav className={styles.footLinks} aria-label="Legal">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
      </footer>
    </div>
  )
}
