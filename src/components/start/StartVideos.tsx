"use client"
import { useRef, useState } from "react"
import { Play } from "lucide-react"
import styles from "./Start.module.css"

export interface StartVideo {
  youtubeId: string
  title: string
  // What the viewer will be able to do after watching, in a sentence.
  desc: string
  duration: string
  thumbnail: string
}

// The poster is ours; YouTube's player only loads once someone presses play,
// so an ad visitor on mobile data does not pay for videos they never watch.
function Player({ video, playing, onPlay, priority }: { video: StartVideo; playing: boolean; onPlay: () => void; priority?: boolean }) {
  return (
    <div className={styles.player}>
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={video.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" className={styles.poster} onClick={onPlay} aria-label={`Play video: ${video.title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={video.thumbnail}
            alt=""
            width={1280}
            height={720}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
          />
          <span className={styles.playBtn} aria-hidden="true"><Play size={26} fill="currentColor" /></span>
          <span className={styles.posterMeta}>
            <span className={styles.posterTitle}>{video.title}</span>
            <span className={styles.duration}>{video.duration}</span>
          </span>
        </button>
      )}
    </div>
  )
}

export function HeroVideo({ video }: { video: StartVideo }) {
  const [playing, setPlaying] = useState(false)
  return <Player video={video} playing={playing} onPlay={() => setPlaying(true)} priority />
}

// One player and a list of chapters, in the order a new owner meets them.
// Picking a chapter plays it straight away: the tap is the "play" press.
export function VideoGuide({ videos }: { videos: StartVideo[] }) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const stage = useRef<HTMLDivElement>(null)

  const pick = (i: number) => {
    setActive(i)
    setPlaying(true)
    // On a phone the player sits above the list and may be off screen.
    const box = stage.current?.getBoundingClientRect()
    if (box && (box.top < 64 || box.bottom > window.innerHeight)) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      stage.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" })
    }
  }

  return (
    <div className={styles.guide}>
      <div ref={stage} className={styles.stage}>
        <Player key={active} video={videos[active]} playing={playing} onPlay={() => setPlaying(true)} />
        <p className={styles.stageDesc}>{videos[active].desc}</p>
      </div>

      <ol className={styles.chapters}>
        {videos.map((v, i) => (
          <li key={v.youtubeId}>
            <button type="button" className={styles.chapter} aria-current={i === active ? "true" : undefined} onClick={() => pick(i)}>
              <span className={styles.chapterNum}>{i + 1}</span>
              <span className={styles.chapterTitle}>{v.title}</span>
              <span className={styles.duration}>{v.duration}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
