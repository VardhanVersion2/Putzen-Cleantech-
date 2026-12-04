'use client'

import { useEffect, useState } from 'react'
import { playIntroEcho } from '@/lib/sound'

const DURATION = 2400
const LEAVE_MS = 500
const TICK_MS = 100

/** sessionStorage can throw in private mode or when storage is blocked. */
function readFlag(key: string) {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function writeFlag(key: string) {
  try {
    window.sessionStorage.setItem(key, '1')
  } catch {
    /* storage unavailable — the intro will simply show again next visit */
  }
}

export function LoadingScreen() {
  const [phase, setPhase] = useState<'show' | 'leave' | 'gone'>('show')
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (readFlag('putzen-intro')) {
      setPhase('gone')
      return
    }

    let done = false

    const finish = () => {
      if (done) return
      done = true
      writeFlag('putzen-intro')
      setProgress(1)
      setPhase('leave')
      window.setTimeout(() => setPhase('gone'), LEAVE_MS)
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }

    // One nostalgic echo per visit. If the browser blocks audio, it plays on the first tap or key press.
    playIntroEcho()
    const unlock = () => {
      if (playIntroEcho()) {
        window.removeEventListener('pointerdown', unlock)
        window.removeEventListener('keydown', unlock)
      }
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)

    // Wall-clock driven (not rAF) so the intro still finishes in a background tab.
    const start = Date.now()
    const interval = window.setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / DURATION)
      setProgress(p)
      if (p >= 1) {
        window.clearInterval(interval)
        finish()
      }
    }, TICK_MS)

    // Hard failsafe: never let the overlay outlive its welcome.
    const failsafe = window.setTimeout(finish, DURATION + 1500)

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        const p = Math.min(1, (Date.now() - start) / DURATION)
        setProgress(p)
        if (p >= 1) finish()
      }
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      window.clearInterval(interval)
      window.clearTimeout(failsafe)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  if (phase === 'gone') return null

  const eased = 1 - Math.pow(1 - progress, 1.8)
  const pct = Math.round(eased * 100)

  return (
    <div
      role="status"
      aria-label="Loading Putzen Cleantech"
      aria-hidden={phase === 'leave'}
      className={`pointer-events-none fixed inset-0 z-[200] flex flex-col items-center justify-center bg-white px-6 transition-opacity ease-out ${phase === 'leave' ? 'opacity-0 duration-500' : 'opacity-100 duration-300'}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo.png" alt="Putzen Cleantech" className="w-48 max-w-[70vw] sm:w-60 md:w-72" />

      <div className="mt-10 w-full max-w-[18rem] sm:max-w-xs md:max-w-sm">
        <div className="mb-2 flex items-baseline justify-between text-xs text-[#586480] sm:text-sm">
          <span>Loading</span>
          <span className="font-mono tabular-nums text-[#0a2a66]">{pct}%</span>
        </div>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8eef8]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div className="relative h-full rounded-full bg-gradient-to-r from-[#0a2a66] to-[#1763e6]" style={{ width: `${pct}%` }}>
            <span aria-hidden className="absolute inset-y-0 right-0 w-10 rounded-full bg-gradient-to-r from-transparent to-white/50" />
          </div>
        </div>
      </div>
    </div>
  )
}
