import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 30

const STT_URL = 'https://api.sarvam.ai/speech-to-text'
const MODEL = process.env.SARVAM_STT_MODEL || 'saaras:v4'

const KEYTERMS = [
  'Putzen',
  'Putzen Cleantech',
  'SpaceScan',
  'Lucknow',
  'Pratik Maurya',
  'Housekeeping',
  'Facade cleaning',
  'Kitchen hood',
  'Microfiber',
  'Mop wringer trolley',
  'Floor cleaner',
  'Bio medical waste',
]

export async function GET() {
  return NextResponse.json({ configured: Boolean(process.env.SARVAM_API_KEY), model: MODEL })
}

function extensionFor(type: string) {
  if (type.includes('mp4') || type.includes('m4a')) return 'speech.m4a'
  if (type.includes('ogg') || type.includes('opus')) return 'speech.ogg'
  if (type.includes('wav')) return 'speech.wav'
  if (type.includes('aac')) return 'speech.aac'
  return 'speech.webm'
}

export async function POST(req: Request) {
  const key = process.env.SARVAM_API_KEY
  if (!key) return NextResponse.json({ error: 'STT not configured' }, { status: 501 })

  let file: unknown
  try {
    file = (await req.formData()).get('audio')
  } catch {}
  if (!(file instanceof Blob) || file.size < 700 || file.size > 10 * 1024 * 1024)
    return NextResponse.json({ error: 'Audio missing or too large' }, { status: 400 })

  const type = file.type || 'audio/webm'

  try {
    const form = new FormData()
    form.set('file', file, extensionFor(type))
    form.set('model', MODEL)
    form.set('mode', 'codemix')
    form.set('language_code', 'unknown')
    // Bias recognition towards Putzen's catalogue and brand names.
    form.set('keyterms', JSON.stringify(KEYTERMS))

    const res = await fetch(STT_URL, {
      method: 'POST',
      headers: { 'api-subscription-key': key },
      body: form,
      signal: AbortSignal.timeout(20000),
    })
    const data = await res.json().catch(() => null)
    if (!res.ok || typeof data?.transcript !== 'string') {
      console.log('[putzen] sarvam stt failed:', res.status, data?.error?.message)
      return NextResponse.json({ error: 'STT unavailable' }, { status: 502 })
    }
    const text = data.transcript.trim()
    if (!text) return NextResponse.json({ error: 'No speech detected' }, { status: 422 })
    return NextResponse.json({ text, language: data.language_code ?? null })
  } catch (err) {
    console.log('[putzen] sarvam stt error:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'STT unavailable' }, { status: 502 })
  }
}
