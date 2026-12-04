'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/* -------------------------------------------------------------------------- */
/* Browser speech APIs are still prefixed on some browsers.                   */
/* -------------------------------------------------------------------------- */

type SRResult = { isFinal: boolean; 0: { transcript: string; confidence: number } }
type SREvent = { resultIndex: number; results: ArrayLike<SRResult> }
type SR = {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: SREvent) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string; message?: string }) => void) | null
}

type ServerStatus = { stt: boolean; tts: boolean }

const errorText: Record<string, string> = {
  'not-allowed':
    'Microphone ki permission band hai. Browser mein mic allow karein (address bar ke lock icon se), phir dobara try karein.',
  'service-not-allowed': 'Is browser ne voice service block ki hai. Chrome ya Edge mein kholein, ya type karke poochein.',
  'audio-capture': 'Microphone nahi mila. Kripya mic connect karke dobara try karein.',
  network: 'Voice recognition ke liye internet chahiye. Connection check karein.',
  'language-not-supported': 'Is browser mein Hindi voice support nahi hai. Type karke poochein.',
}

const DEVANAGARI = /[\u0900-\u097F]/
const ROMAN_HINDI =
  /\b(hai|hain|kya|nahi|nahin|aap|mujhe|hum|kar|karein|karna|karni|chahiye|chaiye|batao|batayein|dijiye|kijiye|ji|haan|theek|thik|namaste|dhanyavad|shukriya|kaise|kahan|kab|kitna|kitne|kaun|kaunsi|mera|meri|apna|apni|achha|accha|bahut|abhi|phir|lekin|magar|aur|ya|se|ko|ka|ki|ke|mein|par|liye|saath|baat|kaam|ghar|safai|saaf|gandagi|daag|paisa|price|kimat|keemat|rupaye|rupees|zaroor|zarurat|dikkat|problem|samajh|milega|dekhein|kholein)\b/i

let statusPromise: Promise<ServerStatus> | null = null

function serverStatus(): Promise<ServerStatus> {
  if (!statusPromise) {
    const read = (url: string) =>
      fetch(url, { method: 'GET', cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
    statusPromise = Promise.all([read('/api/stt'), read('/api/tts')]).then(([stt, tts]) => ({
      stt: Boolean(stt?.configured),
      tts: Boolean(tts?.configured),
    }))
  }
  return statusPromise
}

function browserSR() {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: new () => SR
    webkitSpeechRecognition?: new () => SR
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

function canRecord() {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  )
}

function cleanSpeech(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\bhttps?:\/\/\S+/gi, ' ')
    .replace(/[*_#>~|•·→←↑↓]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/₹/g, ' rupees ')
    .replace(/m²|sq\.?\s?m\b/gi, ' square meters ')
    .replace(/\s+/g, ' ')
    .trim()
}

function chunkSpeech(text: string, max = 180) {
  const sentences = text.match(/[^.!?।]+[.!?।]*/g) ?? [text]
  const chunks: string[] = []
  let current = ''
  for (const raw of sentences) {
    const sentence = raw.trim()
    if (!sentence) continue
    if (sentence.length > max) {
      if (current) {
        chunks.push(current)
        current = ''
      }
      for (let i = 0; i < sentence.length; i += max) chunks.push(sentence.slice(i, i + max))
      continue
    }
    if (`${current} ${sentence}`.trim().length > max) {
      if (current) chunks.push(current)
      current = sentence
    } else {
      current = `${current} ${sentence}`.trim()
    }
  }
  if (current) chunks.push(current)
  return chunks.length ? chunks : [text]
}

function pickVoice(voices: SpeechSynthesisVoice[], indic: boolean) {
  if (!voices.length) return null
  let best: { voice: SpeechSynthesisVoice; score: number } | null = null

  for (const voice of voices) {
    const name = voice.name.toLowerCase()
    const lang = voice.lang.toLowerCase().replace('_', '-')
    let score = 0

    if (indic) {
      if (lang.startsWith('hi')) score += 50
      else if (lang.startsWith('en-in')) score += 25
      else if (lang.startsWith('en')) score += 5
      if (/swara|neerja|heera|kalpana|madhur|sapna|hindi|हिन्दी/.test(name)) score += 25
    } else {
      if (lang === 'en-in') score += 50
      else if (lang.startsWith('en-gb')) score += 35
      else if (lang.startsWith('en')) score += 25
      if (/neerja|prabhat|ravi|heera|samantha|google uk english female|google us english/.test(name)) score += 25
    }

    if (/natural|online|neural/.test(name)) score += 30
    if (voice.localService === false) score += 15
    if (/espeak|festival|compact|robot|zira|david/.test(name)) score -= 40

    if (!best || score > best.score) best = { voice, score }
  }

  return best && best.score > 0 ? best.voice : null
}

function silentWavUri() {
  const sampleRate = 8000
  const samples = 400
  const buffer = new ArrayBuffer(44 + samples)
  const view = new DataView(buffer)
  const write = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i))
  }
  write(0, 'RIFF')
  view.setUint32(4, 36 + samples, true)
  write(8, 'WAVE')
  write(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  write(36, 'data')
  view.setUint32(40, samples, true)
  for (let i = 0; i < samples; i++) view.setUint8(44 + i, 128)
  let binary = ''
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return `data:audio/wav;base64,${btoa(binary)}`
}

/* -------------------------------------------------------------------------- */

export function useVoice(onFinal: (text: string) => void) {
  const [supported, setSupported] = useState(true)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [level, setLevel] = useState(0)
  const [error, setError] = useState('')

  const cb = useRef(onFinal)
  cb.current = onFinal

  const recorder = useRef<{ stop: () => void } | null>(null)
  const sr = useRef<SR | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const audioUrl = useRef<string | null>(null)
  const speechTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const speechToken = useRef(0)
  const ttsDownUntil = useRef(0)
  const retried = useRef(false)
  const unlocked = useRef(false)

  const browserListen = useRef<() => boolean>(() => false)
  const serverListen = useRef<() => void>(() => {})

  const ensureAudio = useCallback(() => {
    if (typeof window === 'undefined') return null
    if (!audio.current) {
      const a = new Audio()
      a.preload = 'auto'
      a.setAttribute('playsinline', '')
      audio.current = a
    }
    return audio.current
  }, [])

  const releaseAudio = useCallback(() => {
    const a = audio.current
    if (a) {
      a.onended = null
      a.onerror = null
      try {
        a.pause()
      } catch {}
    }
    if (audioUrl.current) {
      URL.revokeObjectURL(audioUrl.current)
      audioUrl.current = null
    }
  }, [])

  const unlockAudio = useCallback(() => {
    if (unlocked.current || typeof window === 'undefined') return
    try {
      const a = new Audio(silentWavUri())
      a.volume = 0.01
      const played = a.play()
      if (played && typeof played.then === 'function') {
        played.then(() => {
          a.pause()
          unlocked.current = true
        }).catch(() => {})
      } else {
        unlocked.current = true
      }
    } catch {
      // A blocked unlock only means the browser voice will be used later.
    }
  }, [])

  const loadVoices = useCallback((): Promise<SpeechSynthesisVoice[]> => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return Promise.resolve([])
    const synth = window.speechSynthesis
    const voices = synth.getVoices()
    if (voices.length) return Promise.resolve(voices)
    return new Promise((resolve) => {
      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        synth.removeEventListener('voiceschanged', finish)
        resolve(synth.getVoices())
      }
      synth.addEventListener('voiceschanged', finish)
      setTimeout(finish, 1000)
    })
  }, [])

  const stop = useCallback(() => {
    speechToken.current += 1
    if (speechTimer.current) {
      clearTimeout(speechTimer.current)
      speechTimer.current = null
    }
    recorder.current?.stop()
    recorder.current = null
    sr.current?.abort()
    sr.current = null
    releaseAudio()
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
    setListening(false)
    setSpeaking(false)
    setLevel(0)
  }, [releaseAudio])

  /* ---------------------------------------------------------------------- */
  /* Listening                                                              */
  /* ---------------------------------------------------------------------- */

  const listenBrowser = useCallback((): boolean => {
    const Ctor = browserSR()
    if (!Ctor) return false

    setError('')
    setSpeaking(false)
    releaseAudio()
    window.speechSynthesis?.cancel()

    let settled = false
    let gotFinal = false

    const r = new Ctor()
    r.lang = 'hi-IN'
    r.interimResults = true
    r.continuous = false
    r.maxAlternatives = 1

    const kill = () => {
      settled = true
      try {
        r.abort()
      } catch {}
    }

    r.onresult = (e) => {
      let finalText = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i]
        const text = result[0]?.transcript?.trim() ?? ''
        if (!text) continue
        if (result.isFinal) finalText = `${finalText} ${text}`.trim()
      }
      if (!finalText) return
      settled = true
      gotFinal = true
      retried.current = false
      recorder.current = null
      sr.current = null
      setListening(false)
      setLevel(0)
      try {
        r.stop()
      } catch {}
      cb.current(finalText)
    }

    r.onerror = (e) => {
      if (e.error === 'aborted') return
      if (settled) return
      settled = true
      recorder.current = null
      sr.current = null
      setListening(false)
      setLevel(0)

      if (e.error === 'no-speech') {
        if (!retried.current) {
          retried.current = true
          setTimeout(() => {
            if (!gotFinal) browserListen.current()
          }, 260)
          return
        }
        setError('Kuch sunai nahi diya. Mic ke paas bolkar dobara try karein.')
        return
      }

      // Chrome's speech service needs a connection. If it is blocked, the
      // server transcriber is a reliable fallback.
      if ((e.error === 'network' || e.error === 'service-not-allowed') && canRecord()) {
        void serverStatus().then((status) => {
          if (status.stt) serverListen.current()
          else setError(errorText[e.error] ?? `Voice error: ${e.error}`)
        })
        return
      }

      setError(errorText[e.error] ?? `Voice error: ${e.error}`)
    }

    r.onend = () => {
      if (settled || gotFinal) return
      settled = true
      recorder.current = null
      sr.current = null
      setListening(false)
      setLevel(0)
      if (!retried.current) {
        retried.current = true
        setTimeout(() => browserListen.current(), 260)
        return
      }
      setError('Kuch sunai nahi diya. Mic ke paas bolkar dobara try karein.')
    }

    recorder.current = { stop: kill }
    sr.current = r
    try {
      r.start()
      setListening(true)
      return true
    } catch {
      recorder.current = null
      sr.current = null
      setError('Mic start nahi ho paya. Dobara try karein.')
      return false
    }
  }, [releaseAudio])

  const listenServer = useCallback(async () => {
    setError('')
    setSpeaking(false)
    releaseAudio()
    window.speechSynthesis?.cancel()

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
    } catch {
      setListening(false)
      setError(errorText['not-allowed'])
      return
    }

    const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg']
    const mime = preferred.find((type) => {
      try {
        return MediaRecorder.isTypeSupported(type)
      } catch {
        return false
      }
    })

    let mr: MediaRecorder
    try {
      mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
    } catch {
      stream.getTracks().forEach((t) => t.stop())
      setError('Is device par recording support nahi hai. Type karke poochein.')
      return
    }

    const chunks: Blob[] = []
    const started = Date.now()
    const buffer = mime || mr.mimeType || 'audio/webm'
    let heard = false
    let quietMs = 0
    let finished = false
    let cancelled = false
    let timer: ReturnType<typeof setInterval> | null = null
    let audioContext: AudioContext | null = null

    const finish = () => {
      if (finished) return
      finished = true
      if (timer) clearInterval(timer)
      if (mr.state !== 'inactive') mr.stop()
    }

    try {
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (AudioCtor) {
        audioContext = new AudioCtor()
        await audioContext.resume().catch(() => {})
        const analyser = audioContext.createAnalyser()
        analyser.fftSize = 1024
        audioContext.createMediaStreamSource(stream).connect(analyser)
        const values = new Uint8Array(analyser.fftSize)
        timer = setInterval(() => {
          if (finished) return
          analyser.getByteTimeDomainData(values)
          let sum = 0
          for (const value of values) sum += ((value - 128) / 128) ** 2
          const rms = Math.sqrt(sum / values.length)
          const now = Date.now()
          setLevel(Math.min(1, rms * 9))
          if (rms > 0.028) {
            heard = true
            quietMs = 0
          } else if (heard) {
            quietMs += 110
            if (quietMs >= 1000) finish()
          }
          if (!heard && now - started > 6000) finish()
          if (now - started > 15000) finish()
        }, 110)
      } else {
        heard = true
        timer = setInterval(finish, 8000)
      }
    } catch {
      heard = true
      timer = setInterval(finish, 8000)
    }

    recorder.current = {
      stop: () => {
        cancelled = true
        finished = true
        if (timer) clearInterval(timer)
        if (mr.state !== 'inactive') mr.stop()
      },
    }

    mr.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }

    mr.onstop = async () => {
      if (timer) clearInterval(timer)
      stream.getTracks().forEach((t) => t.stop())
      if (audioContext) void audioContext.close().catch(() => {})
      recorder.current = null
      setLevel(0)
      if (cancelled) return
      setListening(false)

      const blob = new Blob(chunks, { type: buffer })
      if (!heard || blob.size < 700) {
        setError('Kuch sunai nahi diya. Mic ke paas bolkar dobara try karein.')
        return
      }

      try {
        const form = new FormData()
        const ext = buffer.includes('mp4') ? 'm4a' : buffer.includes('ogg') ? 'ogg' : buffer.includes('wav') ? 'wav' : 'webm'
        form.set('audio', blob, `speech.${ext}`)
        const res = await fetch('/api/stt', {
          method: 'POST',
          body: form,
          signal: AbortSignal.timeout(25000),
        })
        const data = await res.json().catch(() => ({}))
        if (res.status === 501) {
          if (browserSR()) browserListen.current()
          else setError('Voice service configure nahi hai. Type karke poochein.')
          return
        }
        if (!res.ok || typeof data.text !== 'string' || !data.text.trim()) throw new Error('stt')
        retried.current = false
        cb.current(data.text.trim())
      } catch {
        if (browserSR()) browserListen.current()
        else setError('Awaaz samajh nahi paya. Dobara try karein ya type karke poochein.')
      }
    }

    mr.start()
    setListening(true)
  }, [releaseAudio])

  browserListen.current = listenBrowser
  serverListen.current = () => void listenServer()

  const listen = useCallback((): boolean => {
    stop()
    setError('')
    unlockAudio()
    if (browserSR()) return listenBrowser()
    if (canRecord()) {
      void serverStatus().then((status) => {
        if (status.stt) void listenServer()
        else setError('Voice service abhi configure nahi hai. Type karke poochein ya Chrome/Edge mein try karein.')
      })
      return true
    }
    setError('Is browser mein voice support nahi hai. Chrome ya Edge try karein, ya type karein.')
    return false
  }, [listenBrowser, listenServer, stop, unlockAudio])

  /* ---------------------------------------------------------------------- */
  /* Speaking                                                               */
  /* ---------------------------------------------------------------------- */

  const speakBrowser = useCallback(
    (text: string, then?: () => void, token = speechToken.current) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        then?.()
        return
      }

      const synth = window.speechSynthesis
      synth.cancel()
      // Roman Hinglish still needs a Hindi voice: an English voice reads Hindi
      // words with English phonetics, which is what makes the fallback sound odd.
      const indic = DEVANAGARI.test(text) || ROMAN_HINDI.test(text)

      void loadVoices().then((voices) => {
        if (token !== speechToken.current) return
        const voice = pickVoice(voices, indic)
        const chunks = chunkSpeech(text)
        let index = 0
        let finished = false

        const complete = () => {
          if (finished) return
          finished = true
          if (speechTimer.current) {
            clearTimeout(speechTimer.current)
            speechTimer.current = null
          }
          if (token !== speechToken.current) return
          setSpeaking(false)
          then?.()
        }

        setSpeaking(true)
        speechTimer.current = setTimeout(
          () => {
            if (token !== speechToken.current) return
            synth.cancel()
            complete()
          },
          Math.max(8000, text.length * 110),
        )

        const next = () => {
          if (token !== speechToken.current) return
          if (index >= chunks.length) {
            complete()
            return
          }
          const utterance = new SpeechSynthesisUtterance(chunks[index++])
          if (voice) utterance.voice = voice
          utterance.lang = voice?.lang || (indic ? 'hi-IN' : 'en-IN')
          utterance.rate = indic ? 0.98 : 1
          utterance.pitch = 1.01
          utterance.volume = 1
          utterance.onend = next
          utterance.onerror = next
          synth.speak(utterance)
        }
        next()
      })
    },
    [loadVoices],
  )

  const speak = useCallback(
    async (rawText: string, then?: () => void) => {
      const text = cleanSpeech(rawText)
      if (!text) {
        then?.()
        return
      }

      stop()
      setError('')
      // Must run inside the user gesture that triggered the reply, before any
      // await, otherwise Chrome/Safari can block server audio playback.
      unlockAudio()
      const token = speechToken.current

      let status: ServerStatus = { stt: false, tts: false }
      try {
        status = await serverStatus()
      } catch {}
      if (token !== speechToken.current) return

      if (status.tts && Date.now() > ttsDownUntil.current) {
        try {
          setSpeaking(true)
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
            signal: AbortSignal.timeout(22000),
          })
          if (token !== speechToken.current) return
          if (!res.ok) throw new Error(`tts ${res.status}`)
          const blob = await res.blob()
          if (blob.size < 400) throw new Error('empty audio')
          if (token !== speechToken.current) return

          const player = ensureAudio()
          if (!player) throw new Error('no audio element')
          releaseAudio()
          const url = URL.createObjectURL(blob)
          audioUrl.current = url
          player.volume = 1
          player.src = url
          let finished = false
          const complete = () => {
            if (finished) return
            finished = true
            if (speechTimer.current) {
              clearTimeout(speechTimer.current)
              speechTimer.current = null
            }
            if (token !== speechToken.current) return
            setSpeaking(false)
            releaseAudio()
            then?.()
          }
          player.onended = complete
          player.onerror = complete
          speechTimer.current = setTimeout(
            () => {
              if (token !== speechToken.current) return
              complete()
            },
            Math.max(9000, text.length * 120),
          )
          await player.play()
          return
        } catch {
          ttsDownUntil.current = Date.now() + 5 * 60 * 1000
          if (token !== speechToken.current) return
          setSpeaking(false)
          releaseAudio()
        }
      }

      speakBrowser(text, then, token)
    },
    [ensureAudio, releaseAudio, speakBrowser, stop, unlockAudio],
  )

  useEffect(() => {
    const sr = Boolean(browserSR())
    setSupported(sr || canRecord())
    void loadVoices()
    // Without browser recognition the button only works when server STT is
    // configured; disable it instead of failing after the tap.
    void serverStatus().then((status) => {
      if (!sr && !status.stt) setSupported(false)
    })
  }, [loadVoices])

  // Prime the audio element on the first gesture so a reply that arrives a
  // second later can play without the browser blocking it.
  useEffect(() => {
    const prime = () => unlockAudio()
    window.addEventListener('pointerdown', prime, { once: true })
    window.addEventListener('keydown', prime, { once: true })
    return () => {
      window.removeEventListener('pointerdown', prime)
      window.removeEventListener('keydown', prime)
    }
  }, [unlockAudio])

  useEffect(() => () => stop(), [stop])

  return { supported, listening, speaking, level, error, setError, listen, speak, stop }
}
