import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 30

const TTS_URL = 'https://api.sarvam.ai/text-to-speech'
const TRANSLITERATE_URL = 'https://api.sarvam.ai/transliterate'

// Bulbul v4 Flash is the interactive voice model. The code-mixed personas read
// Hinglish naturally, but Sarvam (like every TTS engine) sounds much better when
// Hindi words are written in Devanagari, so Roman Hinglish is transliterated first.
const MODEL = process.env.SARVAM_TTS_MODEL || 'bulbul:v4-flash'
const HINDI_SPEAKER = process.env.SARVAM_SPEAKER || 'simran_enhi_customer'
const ENGLISH_SPEAKER = process.env.SARVAM_EN_SPEAKER || 'simran_en_customer'

type Speech = { audio: Buffer; language: 'hi-IN' | 'en-IN'; speaker: string }

// Warm serverless instances reuse these, so greetings and repeated lines are instant.
const audioCache = new Map<string, Speech>()
const translitCache = new Map<string, string>()
const AUDIO_CACHE_MAX = 40
const TRANSLIT_CACHE_MAX = 80

const DEVANAGARI = /[\u0900-\u097F]/
const ROMAN_HINDI =
  /\b(hai|hain|hoga|hogi|kya|kyu|kyun|nahi|nahin|aap|aapka|aapki|aapke|mujhe|hum|ham|kar|kare|karein|karna|karni|karwa|karwana|chahiye|chaiye|batao|batayein|bataye|dijiye|kijiye|ji|haan|theek|thik|namaste|namaskar|dhanyavad|shukriya|kaise|kahan|kab|kitna|kitne|kitni|kaun|kaunsi|mera|meri|apna|apni|achha|accha|bohot|bahut|abhi|phir|lekin|magar|aur|ya|se|ko|ka|ki|ke|mein|par|liye|saath|baat|kaam|ghar|safai|saaf|safai|gandagi|gandgi|daag|dhabbe|paisa|paisay|price|kimat|keemat|rupaye|rupees|zaroor|zarurat|jarurat|dikkat|problem|samajh|samjha|samjhi|chahte|chahti|dena|lena|milega|milegi|kholna|khol|dekhna|dekh|kholein|dekhein|padta|padti|banta|banti)\b/i

function cleanForSpeech(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\bhttps?:\/\/\S+/gi, ' ')
    .replace(/\bwww\.\S+/gi, ' ')
    .replace(/[*_#>~|•·]/g, ' ')
    .replace(/[→←↑↓]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/₹/g, ' rupees ')
    .replace(/m²|sq\.?\s?m\b/gi, ' square meters ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200)
}

function setCapped<K, V>(map: Map<K, V>, key: K, value: V, max: number) {
  map.set(key, value)
  if (map.size > max) {
    const oldest = map.keys().next().value
    if (oldest !== undefined) map.delete(oldest)
  }
}

async function transliterateToHindi(text: string, key: string) {
  const cached = translitCache.get(text)
  if (cached) return cached
  try {
    const res = await fetch(TRANSLITERATE_URL, {
      method: 'POST',
      headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: text,
        source_language_code: 'en-IN',
        target_language_code: 'hi-IN',
        numerals_format: 'international',
        spoken_form: true,
      }),
      signal: AbortSignal.timeout(9000),
    })
    if (!res.ok) {
      console.log('[putzen] transliteration failed:', res.status)
      return null
    }
    const data = await res.json()
    const out = typeof data.transliterated_text === 'string' ? data.transliterated_text.trim() : ''
    if (!out) return null
    setCapped(translitCache, text, out, TRANSLIT_CACHE_MAX)
    return out
  } catch {
    return null
  }
}

async function synthesize(text: string, language: 'hi-IN' | 'en-IN', speaker: string, key: string) {
  const body = {
    text,
    language_code: language,
    model: MODEL,
    speaker,
    pace: 1.0,
    pitch: 0.02,
    loudness: 1.0,
    temperature: 0.5,
    speech_sample_rate: 24000,
    enable_preprocessing: true,
    output_audio_codec: 'mp3',
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(TTS_URL, {
      method: 'POST',
      headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    })
    const data = await res.json().catch(() => null)
    if (res.ok && data?.audios?.[0]) {
      return { audio: Buffer.from(data.audios.join(''), 'base64'), language, speaker } satisfies Speech
    }
    // 429 is temporary; one short retry is enough for a voice reply.
    if (res.status === 429 && attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      continue
    }
    console.log('[putzen] sarvam tts failed:', res.status, data?.error?.message)
    return null
  }
  return null
}

// Lets the browser know whether the high-quality server voice is available, so
// it can pick the browser voice immediately instead of waiting for a failure.
export async function GET() {
  const key = process.env.SARVAM_API_KEY
  return NextResponse.json({
    configured: Boolean(key),
    model: MODEL,
    speakers: { hindi: HINDI_SPEAKER, english: ENGLISH_SPEAKER },
  })
}

export async function POST(req: Request) {
  const key = process.env.SARVAM_API_KEY
  if (!key) return NextResponse.json({ error: 'TTS not configured' }, { status: 501 })

  let raw = ''
  try {
    raw = String((await req.json()).text ?? '')
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const text = cleanForSpeech(raw)
  if (!text) return NextResponse.json({ error: 'No text' }, { status: 400 })

  try {
    let spoken = text
    let language: 'hi-IN' | 'en-IN' = 'en-IN'

    if (DEVANAGARI.test(text)) {
      // Already mixed-script Hinglish (for example a codemix STT transcript).
      language = 'hi-IN'
    } else if (ROMAN_HINDI.test(text)) {
      const hindi = await transliterateToHindi(text, key)
      if (hindi) {
        spoken = hindi
        language = 'hi-IN'
      }
    }

    const speaker = language === 'hi-IN' ? HINDI_SPEAKER : ENGLISH_SPEAKER
    const cacheKey = `${language}|${speaker}|${spoken}`
    const cached = audioCache.get(cacheKey)
    if (cached) {
      return new Response(new Uint8Array(cached.audio), {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'no-store',
          'X-Putzen-Voice': `${cached.speaker}:cached`,
        },
      })
    }

    const speech = await synthesize(spoken, language, speaker, key)
    if (!speech) return NextResponse.json({ error: 'TTS unavailable' }, { status: 502 })

    setCapped(audioCache, cacheKey, speech, AUDIO_CACHE_MAX)
    return new Response(new Uint8Array(speech.audio), {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-store',
        'X-Putzen-Voice': speech.speaker,
      },
    })
  } catch (err) {
    console.log('[putzen] sarvam tts error:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'TTS unavailable' }, { status: 502 })
  }
}
