'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, RotateCcw, Star } from 'lucide-react'
import { btn } from '@/lib/ui'

type Slide = { src: string; caption: string }

const TIMELAPSE_MS = 9000
const SLIDE_MS = 4200
const captions = [
  { at: 0, text: 'Dhool, daag aur thakaan…', notes: [392, 523.25] },
  { at: 3000, text: 'Putzen ki team kaam par', notes: [523.25, 659.25] },
  { at: 6200, text: 'Ab space chamak raha hai', notes: [659.25, 783.99, 987.77] },
]

export function HeroStage({ slides, rating }: { slides: Slide[]; rating: { value: number; total: number } }) {
  const [phase, setPhase] = useState<'wait' | 'timelapse' | 'slides'>('wait')
  const [t, setT] = useState(0)
  const [slide, setSlide] = useState(0)
  const lastCaption = useRef(-1)
  const start = useRef(0)

  const play = useCallback(() => {
    lastCaption.current = -1
    start.current = performance.now()
    setT(0)
    setPhase('timelapse')
  }, [])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase('slides')
      return
    }
    // Wait for the loading screen to finish on first visit.
    const delay = sessionStorage.getItem('putzen-intro') ? 200 : 3400
    const id = setTimeout(play, delay)
    return () => clearTimeout(id)
  }, [play])

  useEffect(() => {
    if (phase !== 'timelapse') return
    let raf = 0
    const tick = (now: number) => {
      const el = now - start.current
      setT(el)
      const idx = captions.reduce((a, c, i) => (el >= c.at ? i : a), 0)
      if (idx !== lastCaption.current) {
        lastCaption.current = idx
      }
      if (el >= TIMELAPSE_MS) {
        setSlide(0)
        setPhase('slides')
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  useEffect(() => {
    if (phase !== 'slides') return
    const id = setInterval(() => {
      setSlide((s) => {
        const n = (s + 1) % slides.length
        return n
      })
    }, SLIDE_MS)
    return () => clearInterval(id)
  }, [phase, slides.length])

  const p = Math.min(1, t / (TIMELAPSE_MS - 1500))
  const eased = p * p * (3 - 2 * p)
  const capIndex = captions.reduce((a, c, i) => (t >= c.at ? i : a), 0)
  const caption = phase === 'timelapse' ? captions[capIndex].text : slides[slide]?.caption

  return (
    <section aria-label="Putzen Cleantech introduction" className="container-page pt-2 md:pt-4">
      <div className="relative min-h-[560px] overflow-hidden rounded-xl bg-forest md:min-h-[640px]">
        {/* Timelapse */}
        <div className={`absolute inset-0 transition-opacity duration-1000 ${phase !== 'slides' ? 'opacity-100' : 'opacity-0'}`} aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/room-dirty.png" alt="" className="absolute inset-0 size-full scale-105 object-cover" style={{ filter: 'saturate(0.7) contrast(0.95)' }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/room-clean.png"
            alt=""
            className="absolute inset-0 size-full scale-105 object-cover"
            style={{ clipPath: `inset(0 ${100 - eased * 100}% 0 0)` }}
          />
          <div
            className="absolute inset-y-0 w-24 -translate-x-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent blur-sm"
            style={{ left: `${eased * 100}%`, opacity: p < 1 ? 1 : 0 }}
          />
          {p < 0.85 &&
            Array.from({ length: 14 }).map((_, i) => (
              <span
                key={i}
                className="absolute size-1.5 rounded-full bg-white/50"
                style={{ left: `${(i * 37) % 100}%`, top: 0, height: 6, animation: `dust-fall ${3 + (i % 4)}s linear ${(i % 5) * 0.4}s infinite` }}
              />
            ))}
          {p >= 0.9 &&
            [18, 42, 66, 82].map((l, i) => (
              <span
                key={l}
                className="absolute size-3 rotate-45 bg-white shadow-[0_0_14px_4px_rgba(255,255,255,0.9)]"
                style={{ left: `${l}%`, top: `${30 + (i % 2) * 28}%`, animation: `sparkle 1.6s ease-in-out ${i * 0.25}s infinite` }}
              />
            ))}
        </div>

        {/* Slideshow with themed colour filter */}
        <div className={`absolute inset-0 transition-opacity duration-1000 ${phase === 'slides' ? 'opacity-100' : 'opacity-0'}`} aria-hidden>
          {slides.map((s, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={s.src}
              src={s.src}
              alt=""
              className={`absolute inset-0 size-full object-cover transition-opacity duration-[1400ms] ${i === slide ? 'opacity-100' : 'opacity-0'}`}
              style={{ filter: 'grayscale(0.6) contrast(1.05)' }}
            />
          ))}
          <div className="absolute inset-0 bg-[#1763e6] mix-blend-multiply" />
        </div>

        {/* Gloss + readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-forest/95 via-forest/70 to-forest/10" />
        <div className="pointer-events-none absolute -left-1/4 top-0 h-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        <div className="relative flex min-h-[560px] flex-col justify-between p-6 md:min-h-[640px] md:p-12">
          <div className="max-w-2xl fade-up">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Lucknow · Easy Cleaning</p>
            <h1 className="text-4xl font-semibold leading-[1.04] text-white md:text-6xl">
              Professional Cleaning Solutions. Built Around Your Space.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 md:text-lg">
              Cleaning products aur facility services, aapke space ke hisaab se. Planning se lekar maintenance tak.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/spacescan" className={btn.light}>
                Start Your Space Assessment <ArrowRight className="size-4" />
              </Link>
              <Link href="/services" className={btn.outlineLight}>
                Explore Our Services
              </Link>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-sm">
              <p key={caption} className="fade-up font-heading text-xl font-semibold text-white md:text-2xl" aria-live="polite">
                {caption}
              </p>
              <div className="mt-3 flex gap-1.5" aria-hidden>
                {(phase === 'timelapse' ? captions : slides).map((_, i) => (
                  <span
                    key={i}
                    className={`h-1 rounded-full transition-all ${(phase === 'timelapse' ? capIndex : slide) === i ? 'w-8 bg-white' : 'w-3 bg-white/40'}`}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full bg-white/15 px-3 py-2 text-sm text-white backdrop-blur sm:flex">
                <Star className="size-4 fill-current" aria-hidden /> {rating.value}/5 · {rating.total} IndiaMART ratings
              </span>
              <button onClick={play} aria-label="Replay cleaning timelapse" className="rounded-full bg-white/15 p-2.5 text-white backdrop-blur hover:bg-white/25">
                <RotateCcw className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
