'use client'

// Jan 2 2027: the homepage walkthrough video (Vince: "we need a video on
// the homepage"). Its own section right under the hero. Click to play with
// sound -- nothing autoplays, and preload="none" means the 3 MB file is not
// downloaded until someone presses play, so it costs the page nothing.
// The poster is a frame from the Safe to Spend scene. Jan 2 2027 (Vince:
// "more upbeat, I want this to not be a depressing task"): re-cut to 30
// seconds with a 124 BPM track, green checks and confetti. All numbers in the
// video are the same sample household the rest of the homepage uses
// (lib/homeSample.ts). The music is original, generated for this video,
// so there is nothing to license.

import { useRef, useState } from 'react'
import { trackCta } from '@/lib/trackClient'

export const WALKTHROUGH_VIDEO = {
  src: '/videos/paycheck-planner-walkthrough.mp4',
  poster: '/videos/paycheck-planner-walkthrough-poster.jpg',
  name: 'Paycheck Planner in 30 seconds',
  description:
    'A quick, upbeat tour of Paycheck Planner: Safe to Spend shows what you can spend before payday, the payday calendar shows every bill covered, and the payoff plan gets you to debt-free faster.',
  duration: 'PT31S',
  uploadDate: '2027-01-02',
}

export default function WalkthroughVideo({
  eyebrow,
  heading,
  desc,
}: {
  eyebrow: string
  heading: string
  desc: string
}) {
  const played = useRef(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: WALKTHROUGH_VIDEO.name,
    description: WALKTHROUGH_VIDEO.description,
    thumbnailUrl: `https://paycheckplanner.ai${WALKTHROUGH_VIDEO.poster}`,
    contentUrl: `https://paycheckplanner.ai${WALKTHROUGH_VIDEO.src}`,
    uploadDate: WALKTHROUGH_VIDEO.uploadDate,
    duration: WALKTHROUGH_VIDEO.duration,
  }

  return (
    <section id="video" className="relative z-10 max-w-5xl mx-auto px-6 pb-20 md:pb-28 scroll-mt-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="text-sm font-bold uppercase tracking-wider text-green-500 mb-3">{eyebrow}</div>
        <h2 className="text-[30px] md:text-[42px] font-extrabold leading-tight mb-3">{heading}</h2>
        <p className="text-gray-400 text-lg">{desc}</p>
      </div>
      <div className="relative rounded-2xl md:rounded-3xl overflow-hidden border border-gray-800 bg-[#020617] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)]">
        <video
          ref={videoRef}
          className="block w-full h-auto aspect-video"
          src={WALKTHROUGH_VIDEO.src}
          poster={WALKTHROUGH_VIDEO.poster}
          controls={started}
          playsInline
          preload="none"
          aria-label={WALKTHROUGH_VIDEO.description}
          onPlay={() => {
            setStarted(true)
            if (!played.current) {
              played.current = true
              trackCta('walkthrough_video_play')
            }
          }}
        />
        {!started && (
          <button
            type="button"
            onClick={() => videoRef.current?.play()}
            aria-label="Play the walkthrough video"
            className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/15 transition group"
          >
            <span className="flex items-center gap-2 md:gap-3 rounded-full bg-green-500 group-hover:bg-green-400 text-black font-bold text-sm md:text-lg px-5 py-3 md:px-7 md:py-4 shadow-lg transition">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              Watch the 30-second tour
            </span>
          </button>
        )}
      </div>
    </section>
  )
}
