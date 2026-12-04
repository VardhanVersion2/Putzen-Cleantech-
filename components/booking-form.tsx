'use client'

import { useState } from 'react'
import { services } from '@/lib/data'

const topics = ['Product requirement', ...services.map((s) => s.name), 'Property assessment (SpaceScan)', 'Something else']
const windows = ['Morning (10–12)', 'Midday (12–2)', 'Afternoon (2–5)', 'Evening (5–7)']

export function BookingForm() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<{ reference: string; delivered: boolean; date: string; time: string } | null>(null)

  const today = new Date().toISOString().slice(0, 10)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const fd = new FormData(e.currentTarget)
    try {
      const res = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'booking',
          name: fd.get('name'),
          phone: fd.get('phone'),
          email: fd.get('email'),
          organization: fd.get('organization'),
          topic: fd.get('topic'),
          date: fd.get('date'),
          time: fd.get('time'),
          message: fd.get('message'),
          consent: fd.get('consent') === 'on',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not submit. Please try again.')
      setDone({ ...data, date: String(fd.get('date')), time: String(fd.get('time')) })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  if (done)
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center md:p-12" role="status">
        <svg viewBox="0 0 52 52" className="mx-auto size-20" aria-hidden>
          <circle cx="26" cy="26" r="24" fill="#dbe8fb" />
          <path d="M15 27l8 8 14-17" fill="none" stroke="#0a2a66" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="40" strokeDashoffset="40" style={{ animation: 'draw-check 0.7s 0.2s ease forwards' }} />
        </svg>
        <h2 className="mt-5 text-3xl font-semibold text-forest">Consultation request received</h2>
        <p className="mt-2 text-muted-foreground">Reference</p>
        <p className="font-mono text-xl font-semibold">{done.reference}</p>
        <p className="mt-4 text-sm">
          Preferred: <strong>{done.date}</strong>, {done.time} (India Standard Time, IST)
        </p>
        <p className="mx-auto mt-4 max-w-md text-sm text-muted-foreground">
          This is your preferred time. Our team will confirm the final slot with you directly.
          {!done.delivered && ' Our notification channel is still being configured, so please also reach us through the contact page.'}
        </p>
      </div>
    )

  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-xl border border-border bg-card p-6 md:p-8">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">Free · 20 minutes</p>
      </div>

      <div>
        <label htmlFor="b-topic" className="mb-1 block text-sm font-medium">What would you like to discuss?</label>
        <select id="b-topic" name="topic" className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm">
          {topics.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="b-date" className="mb-1 block text-sm font-medium">Preferred date</label>
          <input id="b-date" name="date" type="date" min={today} required className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label htmlFor="b-time" className="mb-1 block text-sm font-medium">Preferred time</label>
          <select id="b-time" name="time" className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm">
            {windows.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <F label="Name" name="name" required autoComplete="name" />
        <F label="Phone" name="phone" type="tel" required autoComplete="tel" />
        <F label="Email (optional)" name="email" type="email" autoComplete="email" />
        <F label="Organization (optional)" name="organization" autoComplete="organization" />
      </div>

      <div>
        <label htmlFor="b-msg" className="mb-1 block text-sm font-medium">Anything we should know? (optional)</label>
        <textarea id="b-msg" name="message" rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
      </div>

      <label className="flex items-start gap-2 text-sm text-muted-foreground">
        <input type="checkbox" name="consent" required className="mt-1" />
        I agree that Putzen may contact me about this consultation.
      </label>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <button disabled={busy} className="w-full rounded-md bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-emerald-deep disabled:opacity-60">
        {busy ? 'Sending…' : 'Request My Free Consultation'}
      </button>
    </form>
  )
}

function F({ label, name, type = 'text', required, autoComplete }: { label: string; name: string; type?: string; required?: boolean; autoComplete?: string }) {
  return (
    <div>
      <label htmlFor={`b-${name}`} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={`b-${name}`} name={name} type={type} required={required} autoComplete={autoComplete} className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm" />
    </div>
  )
}
