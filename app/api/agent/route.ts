import { generateText } from 'ai'
import { NextResponse } from 'next/server'
import { products, services } from '@/lib/data'

export const runtime = 'nodejs'
export const maxDuration = 30

const MODEL = process.env.AGENT_MODEL || process.env.AI_MODEL || 'spacexai/grok-4.20-non-reasoning'

// On a Vercel deployment the gateway can authenticate with OIDC, so a missing
// API key is not always fatal. Locally (no key, no OIDC) skip the call entirely
// and let the client answer from the built-in catalogue matcher.
const AI_CONFIGURED = Boolean(
  process.env.AI_GATEWAY_API_KEY ||
    process.env.AI_GATEWAY_TOKEN ||
    process.env.VERCEL_OIDC_TOKEN ||
    process.env.VERCEL,
)

const byCategory = new Map<string, string[]>()
for (const product of products) {
  if (!byCategory.has(product.category)) byCategory.set(product.category, [])
  byCategory.get(product.category)!.push(product.name)
}

const catalogue = [
  'PRODUCTS (grouped by category):',
  ...Array.from(byCategory, ([category, names]) => `- ${category}: ${names.join('; ')}`),
  '',
  'SERVICES:',
  ...services.map((s) => `- ${s.name}: ${s.short}`),
].join('\n')

const base = `You are "Putzen Assist", the voice assistant for Putzen Cleantech, a cleaning products and services business in Lucknow, India (founder Pratik Maurya, CEO).
The customer is often listening to your reply spoken aloud, so write for the ear:
- Reply in warm, natural Hinglish (Hindi in Roman script mixed with simple English), the way a polite Lucknow shopkeeper talks.
- Keep it to 1-3 short sentences. Never use markdown, bullet points, emojis, asterisks, URLs or tables in sales/space mode.
- Mirror the customer's language: if they write only English, answer mainly in English; if they write Hindi or Hinglish, answer in Hinglish.
- Mention ONLY products and services from the catalogue below, using their exact names when recommending them.
- Never invent prices, discounts, certifications, warranties, response times or guarantees. Prices and final scope are always "quotation par".
- If something is not in the catalogue or you are unsure, say so honestly and suggest talking to the Putzen team on ${'+91 94539 09079'}.
- SpaceScan (/spacescan) and a free 20-minute consultation (/book) are useful next steps when relevant, but do not repeat them in every reply.
- Do not ask for the customer's phone number; the site collects it separately with consent.

${catalogue}`

const prompts = {
  sales: `${base}

Your job: understand what the visitor needs, recommend the closest listed product or service, and help them take the next step. Ask at most one short clarifying question when it genuinely helps. Never list more than three items at once.`,

  space: `${base}

You are the SpaceScan consultant. The customer is describing a real space so Putzen can plan a cleaning solution. Ask ONE short follow-up question at a time, only for information you do not already have:
1. Type of space: ghar, office, dukaan, hospital, school, restaurant, warehouse, etc.
2. Which rooms or areas, and the main problem (daag, grease, dust, washroom smell, high footfall, waste).
3. Floor and surface types (tile, marble, cement, carpet, glass, steel).
4. Approximate size or number of rooms; remind them the camera measure tool can add room sizes.
5. Cleaning frequency: daily, weekly, one-time.
After you have enough detail, give a short, practical recommendation using only listed products/services, and suggest generating the SpaceScan report. Do not repeat a question that is already answered.`,

  summary: `You write a concise internal summary for the Putzen team from a customer's SpaceScan conversation. Use simple English and short lines.
Include exactly these sections: Customer problem; Space type; Rooms and surfaces; Frequency; Suggested products/services (only from the catalogue); Open questions.
Use only facts stated in the conversation or room list. Do not invent anything. Do not use markdown symbols such as # or *.
${catalogue}`,
}

export async function POST(req: Request) {
  let body: { mode?: keyof typeof prompts; messages?: { role: 'user' | 'assistant'; content: string }[] }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const mode = body.mode && body.mode in prompts ? body.mode : 'sales'
  const messages = (body.messages ?? [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-24)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1600) }))

  if (!messages.length || messages[messages.length - 1].role !== 'user')
    return NextResponse.json({ error: 'No message' }, { status: 400 })

  if (!AI_CONFIGURED) {
    // 200 with no text: the client falls back to its offline answer without a
    // failed network request in the console.
    return NextResponse.json({ text: '', ai: false, reason: 'unconfigured', mode })
  }

  try {
    const { text } = await generateText({
      model: MODEL,
      system: prompts[mode],
      messages,
      temperature: mode === 'summary' ? 0.2 : 0.6,
      maxOutputTokens: mode === 'summary' ? 500 : 300,
      abortSignal: AbortSignal.timeout(18000),
    })
    const clean = text.trim()
    if (!clean) return NextResponse.json({ error: 'Empty response' }, { status: 502 })
    return NextResponse.json({ text: clean, ai: true, mode })
  } catch (err) {
    console.log('[putzen] agent error:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'AI unavailable' }, { status: 502 })
  }
}
