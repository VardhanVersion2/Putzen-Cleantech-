'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { site } from '@/lib/site'

const SEEN_KEY = 'putzen-welcome-enquiry-seen'

export function WelcomeEnquiry() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [delivered, setDelivered] = useState(false)

  useEffect(() => {
    if (sessionStorage.getItem(SEEN_KEY)) return
    const timer = window.setTimeout(() => setOpen(true), 1800)
    return () => window.clearTimeout(timer)
  }, [])

  function close() {
    sessionStorage.setItem(SEEN_KEY, '1')
    setOpen(false)
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'enquiry',
          topic: 'Website welcome enquiry',
          name: form.get('name'),
          phone: form.get('phone'),
          message: form.get('requirements'),
          consent: form.get('consent') === 'on',
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Enquiry submit nahi ho payi. Dobara try karein.')
      setSent(true)
      setDelivered(result.delivered === true)
      sessionStorage.setItem(SEEN_KEY, '1')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enquiry submit nahi ho payi. Dobara try karein.')
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-graphite/60 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="welcome-enquiry-title" className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-card p-6 shadow-2xl sm:p-8">
        <button type="button" onClick={close} aria-label="Close enquiry form" className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-muted">
          <X className="size-5" />
        </button>
        {sent ? (
          <div className="py-6 text-center">
            <h2 id="welcome-enquiry-title" className="text-2xl font-semibold text-forest">Thank you!</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {delivered ? 'Aapki requirement Putzen team ko bhej di gayi hai.' : 'Form submit ho gaya, lekin notification abhi deliver nahi ho saki. Seedha call ya WhatsApp karein:'}
            </p>
            {!delivered && (
              <div className="mt-4 flex justify-center gap-3 text-sm font-medium">
                <a className="text-emerald-deep underline" href={site.phoneHref}>Call {site.phone}</a>
                <a className="text-emerald-deep underline" href={site.whatsappHref} target="_blank" rel="noreferrer">WhatsApp</a>
              </div>
            )}
            <button onClick={close} className="mt-6 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Continue to website</button>
          </div>
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-deep">Putzen Cleantech</p>
            <h2 id="welcome-enquiry-title" className="mt-2 pr-8 text-2xl font-semibold text-forest sm:text-3xl">Aapko kis cleaning solution ki zaroorat hai?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Details bhejein, hamari team aapse baat karegi.</p>
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="welcome-requirements" className="mb-1 block text-sm font-medium">Requirements</label>
                <textarea id="welcome-requirements" name="requirements" required rows={3} placeholder="Products, cleaning service, area ya koi aur zaroorat…" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="welcome-name" className="mb-1 block text-sm font-medium">Name</label>
                  <input id="welcome-name" name="name" required autoComplete="name" placeholder="Aapka naam" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2" />
                </div>
                <div>
                  <label htmlFor="welcome-phone" className="mb-1 block text-sm font-medium">Phone number</label>
                  <input id="welcome-phone" name="phone" required type="tel" inputMode="tel" autoComplete="tel" minLength={10} placeholder="10-digit phone number" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2" />
                </div>
              </div>
              <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <input type="checkbox" name="consent" required className="mt-0.5" />
                I agree that Putzen Cleantech may contact me about this requirement.
              </label>
              {error && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
              <button disabled={busy} className="w-full rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-emerald-deep disabled:opacity-60">
                {busy ? 'Sending…' : 'Request a callback'}
              </button>
            </form>
            <button type="button" onClick={close} className="mt-3 w-full rounded-md px-4 py-2 text-sm text-muted-foreground hover:bg-muted">Skip for now</button>
          </>
        )}
      </section>
    </div>
  )
}
