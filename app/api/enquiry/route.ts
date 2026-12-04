import { NextResponse } from 'next/server'

const clean = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const name = clean(body.name, 120)
  const phone = clean(body.phone, 30)
  const email = clean(body.email, 160)
  const digits = phone.replace(/[^\d]/g, '')

  if (!name) return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 })
  if (digits.length < 10 || digits.length > 15)
    return NextResponse.json({ error: 'Please enter a valid phone number.' }, { status: 400 })
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
  if (body.consent !== true)
    return NextResponse.json({ error: 'Consent is required so we can contact you.' }, { status: 400 })

  const prefix = body.type === 'booking' ? 'PTZ-BK' : body.type === 'spacescan' ? 'PTZ-SS' : 'PTZ-EQ'
  const reference = `${prefix}-${Date.now().toString(36).toUpperCase().slice(-6)}`

  const lead = {
    reference,
    type: clean(body.type, 20),
    name,
    phone,
    email,
    organization: clean(body.organization, 160),
    topic: clean(body.topic, 200),
    message: clean(body.message, 2000),
    report: clean(body.report, 9000),
    date: clean(body.date, 20),
    time: clean(body.time, 20),
    items: Array.isArray(body.items) ? body.items.slice(0, 50) : [],
    receivedAt: new Date().toISOString(),
  }

  // Leads are forwarded only when a delivery channel is configured. Nothing is stored locally.
  let delivered = false
  const hook = process.env.ENQUIRY_WEBHOOK_URL
  if (hook) {
    try {
      const res = await fetch(hook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead),
      })
      delivered = res.ok
    } catch {
      delivered = false
    }
  }

  return NextResponse.json({ reference, delivered }, { status: 202 })
}
