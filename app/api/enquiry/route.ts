import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 30

const clean = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const PDF_LIMIT = 4 * 1024 * 1024
const GRAPH = 'https://graph.facebook.com/v21.0'

type PdfAttachment = { filename: string; content: string }

async function readRequest(req: Request): Promise<{ body: Record<string, unknown>; pdf?: PdfAttachment }> {
  if (req.headers.get('content-type')?.includes('multipart/form-data')) {
    const form = await req.formData()
    const raw = form.get('lead')
    if (typeof raw !== 'string') throw new Error('Missing lead details.')
    const body = JSON.parse(raw) as Record<string, unknown>
    const file = form.get('pdf')
    if (file instanceof File) {
      if (file.type !== 'application/pdf' || file.size > PDF_LIMIT) throw new Error('PDF must be under 4 MB.')
      return {
        body,
        pdf: { filename: file.name.slice(0, 100) || 'putzen-spacescan-report.pdf', content: Buffer.from(await file.arrayBuffer()).toString('base64') },
      }
    }
    return { body }
  }
  return { body: await req.json() as Record<string, unknown> }
}

async function deliverWebhook(hook: string | undefined, lead: Record<string, unknown>) {
  if (!hook) return false
  try {
    const res = await fetch(hook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(12000),
    })
    return res.ok
  } catch {
    return false
  }
}

async function deliverEmail(lead: Record<string, unknown>, pdf?: PdfAttachment) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL
  const to = process.env.LEAD_NOTIFICATION_EMAIL || process.env.NEXT_PUBLIC_PUTZEN_EMAIL || 'putzencleantech@gmail.com'
  if (!apiKey || !from || !to) return { sent: false, configured: false, to: '' }

  const report = clean(lead.report, 9000) || clean(lead.message, 2000)
  const lines = [
    `Reference: ${lead.reference}`,
    `Type: ${lead.type}`,
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    `Email: ${lead.email || 'not provided'}`,
    `Organization: ${lead.organization || 'not provided'}`,
    `Topic: ${lead.topic || 'not provided'}`,
    lead.date ? `Date: ${lead.date}` : '',
    lead.time ? `Time: ${lead.time}` : '',
    Array.isArray(lead.items) && lead.items.length
      ? `Selected items: ${lead.items.map((item) => clean((item as Record<string, unknown>)?.name, 200)).filter(Boolean).join(', ')}`
      : '',
    `Received at: ${lead.receivedAt}`,
    '',
    'Statement, demands, and report:',
    report || 'No additional details provided.',
  ].filter(Boolean).join('\n')

  const payload: Record<string, unknown> = {
    from,
    to: [to],
    subject: `New Putzen enquiry ${lead.reference}: ${String(lead.name).replace(/[\r\n]+/g, ' ')}`,
    text: lines,
    ...(validEmail(String(lead.email || '')) ? { reply_to: lead.email } : {}),
    ...(pdf ? { attachments: [pdf] } : {}),
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': String(lead.reference),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) {
      console.error('[enquiry] Resend rejected delivery:', response.status)
      return { sent: false, configured: true, to }
    }
    return { sent: true, configured: true, to }
  } catch (err) {
    console.error('[enquiry] Resend delivery failed:', err instanceof Error ? err.message : 'unknown error')
    return { sent: false, configured: true, to }
  }
}

async function deliverWhatsApp(lead: Record<string, unknown>) {
  const token = process.env.WHATSAPP_TOKEN
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID
  const to = (process.env.WHATSAPP_TO || '919453909079').replace(/\D/g, '')
  if (!token || !phoneId || !to) return { sent: false, configured: false }

  const report = clean(lead.report, 9000) || clean(lead.message, 2000)
  const summary = [
    `New Putzen ${clean(lead.type, 20) || 'enquiry'}: ${clean(lead.reference, 40)}`,
    `Name: ${clean(lead.name, 120)}`,
    `Phone: ${clean(lead.phone, 30)}`,
    `Email: ${clean(lead.email, 160) || 'not provided'}`,
    `Organization: ${clean(lead.organization, 160) || 'not provided'}`,
    `Topic: ${clean(lead.topic, 200) || 'not provided'}`,
    lead.date ? `Date: ${clean(lead.date, 20)}` : '',
    lead.time ? `Time: ${clean(lead.time, 20)}` : '',
    Array.isArray(lead.items) && lead.items.length
      ? `Selected items: ${lead.items.map((item) => clean((item as Record<string, unknown>)?.name, 200)).filter(Boolean).join(', ')}`
      : '',
    `Requirements/report: ${report || 'not provided'}`,
  ].filter(Boolean).join('\n').slice(0, 3900)

  const templateName = process.env.WHATSAPP_LEAD_TEMPLATE_NAME
  const language = process.env.WHATSAPP_LEAD_TEMPLATE_LANG || 'en'
  const message = templateName
    ? {
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: templateName,
          language: { code: language },
          components: [{ type: 'body', parameters: [{ type: 'text', text: summary.slice(0, 1024) }] }],
        },
      }
    : { messaging_product: 'whatsapp', to, type: 'text', text: { body: summary } }

  try {
    const response = await fetch(`${GRAPH}/${phoneId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(12000),
    })
    if (!response.ok) {
      const result = await response.json().catch(() => null)
      console.error('[enquiry] WhatsApp delivery rejected:', response.status, result?.error?.code)
      return { sent: false, configured: true }
    }
    return { sent: true, configured: true }
  } catch (err) {
    console.error('[enquiry] WhatsApp delivery failed:', err instanceof Error ? err.message : 'unknown error')
    return { sent: false, configured: true }
  }
}

export async function POST(req: Request) {
  let body: Record<string, unknown>
  let pdf: PdfAttachment | undefined
  try {
    const parsed = await readRequest(req)
    body = parsed.body
    pdf = parsed.pdf
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Invalid request.'
    return NextResponse.json({ error }, { status: 400 })
  }

  const name = clean(body.name, 120)
  const phone = clean(body.phone, 30)
  const email = clean(body.email, 160)
  const digits = phone.replace(/[^\d]/g, '')

  if (!name) return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 })
  if (digits.length < 10 || digits.length > 15)
    return NextResponse.json({ error: 'Please enter a valid phone number.' }, { status: 400 })
  if (email && !validEmail(email))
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

  const [webhookSent, emailResult, whatsappResult] = await Promise.all([
    deliverWebhook(process.env.ENQUIRY_WEBHOOK_URL, lead),
    deliverEmail(lead, pdf),
    deliverWhatsApp(lead),
  ])

  return NextResponse.json(
    {
      reference,
      delivered: webhookSent || emailResult.sent || whatsappResult.sent,
      webhookSent,
      emailSent: emailResult.sent,
      emailConfigured: emailResult.configured,
      whatsappSent: whatsappResult.sent,
      whatsappConfigured: whatsappResult.configured,
      emailTo: emailResult.sent ? emailResult.to : undefined,
    },
    { status: 202 },
  )
}
