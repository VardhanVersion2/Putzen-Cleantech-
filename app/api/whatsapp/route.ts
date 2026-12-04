import { NextResponse } from 'next/server'

export const maxDuration = 30

const GRAPH = 'https://graph.facebook.com/v21.0'

export async function POST(req: Request) {
  const token = process.env.WHATSAPP_TOKEN
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID
  const to = (process.env.WHATSAPP_TO || '919453909079').replace(/\D/g, '')
  const template = process.env.WHATSAPP_TEMPLATE_NAME
  const language = process.env.WHATSAPP_TEMPLATE_LANG || 'en'

  if (!token || !phoneId) {
    return NextResponse.json({ sent: false, configured: false }, { status: 501 })
  }

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
  const file = form.get('file')
  const summary = String(form.get('summary') ?? '').slice(0, 900)
  const reference = String(form.get('reference') ?? '').slice(0, 40)
  if (!(file instanceof File) || file.type !== 'application/pdf' || file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'A PDF under 5 MB is required.' }, { status: 400 })
  }

  const headers = { Authorization: `Bearer ${token}` }

  try {
    const upload = new FormData()
    upload.set('messaging_product', 'whatsapp')
    upload.set('type', 'application/pdf')
    upload.set('file', file, 'putzen-cleaning-report.pdf')
    const up = await fetch(`${GRAPH}/${phoneId}/media`, { method: 'POST', headers, body: upload })
    const media = await up.json()
    if (!up.ok || !media.id) {
      console.log('[v0] whatsapp media upload failed:', media?.error?.message)
      return NextResponse.json({ sent: false, configured: true, error: 'Media upload failed' }, { status: 502 })
    }

    const oneLine = summary.replace(/[\r\n\t]+/g, ' | ').replace(/ {2,}/g, ' ')
    const message = template
      ? {
          messaging_product: 'whatsapp',
          to,
          type: 'template',
          template: {
            name: template,
            language: { code: language },
            components: [
              { type: 'header', parameters: [{ type: 'document', document: { id: media.id, filename: 'putzen-cleaning-report.pdf' } }] },
              { type: 'body', parameters: [{ type: 'text', text: oneLine.slice(0, 900) || 'New SpaceScan report' }] },
            ],
          },
        }
      : {
          messaging_product: 'whatsapp',
          to,
          type: 'document',
          document: { id: media.id, filename: 'putzen-cleaning-report.pdf', caption: `New SpaceScan report ${reference}\n${summary}`.slice(0, 1000) },
        }

    const send = await fetch(`${GRAPH}/${phoneId}/messages`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    })
    const out = await send.json()
    if (!send.ok) {
      console.log('[v0] whatsapp send failed:', out?.error?.code, out?.error?.message)
      return NextResponse.json(
        {
          sent: false,
          configured: true,
          error: out?.error?.code === 131047 ? 'Outside the 24 hour window; an approved template is required.' : 'WhatsApp send failed',
        },
        { status: 502 },
      )
    }
    return NextResponse.json({ sent: true, configured: true })
  } catch (err) {
    console.log('[v0] whatsapp error:', err instanceof Error ? err.message : err)
    return NextResponse.json({ sent: false, configured: true, error: 'WhatsApp unreachable' }, { status: 502 })
  }
}
