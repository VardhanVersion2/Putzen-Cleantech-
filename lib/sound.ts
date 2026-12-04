let ctx: AudioContext | null = null
let played = false

// The site is silent. The only sound is one nostalgic music-box melody with a long echo, played once per visit.
export function chime(_notes?: number[], _volume?: number) {}
export function setSoundEnabled(_v: boolean) {}

export function hasPlayedIntroEcho() {
  return played
}

export function playIntroEcho(): boolean {
  if (played || typeof window === 'undefined') return false
  try {
    ctx ??= new AudioContext()
    if (ctx.state !== 'running') {
      void ctx.resume()
      return false
    }
    played = true
    const out = ctx.createGain()
    out.gain.value = 0.55
    const delay = ctx.createDelay(1)
    delay.delayTime.value = 0.34
    const feedback = ctx.createGain()
    feedback.gain.value = 0.5
    const tone = ctx.createBiquadFilter()
    tone.type = 'lowpass'
    tone.frequency.value = 2400
    delay.connect(feedback).connect(tone).connect(delay)
    out.connect(ctx.destination)
    out.connect(delay)
    tone.connect(ctx.destination)

    // Soft nostalgic phrase (C major pentatonic, music-box timbre).
    const melody: [number, number][] = [
      [523.25, 0], [659.25, 0.45], [783.99, 0.9], [659.25, 1.5], [880, 2.0], [783.99, 2.7], [1046.5, 3.3],
    ]
    melody.forEach(([f, at]) => {
      const t = ctx!.currentTime + at
      ;[1, 2.01].forEach((mult, k) => {
        const o = ctx!.createOscillator()
        const g = ctx!.createGain()
        o.type = 'sine'
        o.frequency.value = f * mult
        const peak = k === 0 ? 0.09 : 0.025
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(peak, t + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6)
        o.connect(g).connect(out)
        o.start(t)
        o.stop(t + 1.7)
      })
    })
    setTimeout(() => {
      out.gain.linearRampToValueAtTime(0, ctx!.currentTime + 0.5)
    }, 9000)
    return true
  } catch {
    return false
  }
}
