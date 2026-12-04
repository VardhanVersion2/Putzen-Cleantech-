'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ShoppingBasket, X } from 'lucide-react'
import { useEnquiry } from './enquiry-context'
import { site } from '@/lib/site'

type Result = { reference: string; delivered: boolean } | null

export function EnquiryDrawer() {
  const { open, setOpen, items, remove, clear, topic } = useEnquiry()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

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
          type: 'enquiry',
          name: fd.get('name'),
          phone: fd.get('phone'),
          email: fd.get('email'),
          message: fd.get('message'),
          consent: fd.get('consent') === 'on',
          topic,
          items: items.map((i) => ({ id: i.id, name: i.name, type: i.type })),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
      setResult(data)
      clear()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Enquiry list">
      <button
        aria-label="Close enquiry panel"
        className="absolute inset-0 bg-graphite/50"
        onClick={() => setOpen(false)}
      />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-card shadow-2xl">
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBasket className="size-5 text-emerald-deep" aria-hidden />
            <h2 className="text-lg font-semibold">Your enquiry</h2>
          </div>
          <button
            ref={closeRef}
            onClick={() => {
              setOpen(false)
              setResult(null)
            }}
            className="rounded-md p-2 hover:bg-muted"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {result ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-secondary text-forest">
                <Check className="size-7" />
              </div>
              <h3 className="text-xl font-semibold">Thank you — enquiry submitted</h3>
              <p className="mt-2 text-sm text-muted-foreground">Reference</p>
              <p className="font-mono text-lg font-semibold">{result.reference}</p>
              {!result.delivered && (
                <p className="mt-4 rounded-md bg-muted p-3 text-left text-sm text-muted-foreground">
                  Our notification channel is still being configured. To make sure we see your request, please also
                  reach us on our{' '}
                  <a className="font-medium text-emerald-deep underline" href={site.marketplaceUrl} target="_blank" rel="noreferrer">
                    IndiaMART profile
                  </a>
                  {site.phoneHref && (
                    <>
                      {' '}
                      or call <a className="font-medium text-emerald-deep underline" href={site.phoneHref}>{site.phone}</a>
                    </>
                  )}
                  .
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              {topic && (
                <p className="rounded-md bg-secondary px-3 py-2 text-sm text-forest">Regarding: {topic}</p>
              )}
              {items.length > 0 ? (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {items.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 p-3">
                      {i.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={i.image} alt="" className="size-12 rounded-md bg-muted object-cover" />
                      )}
                      <span className="flex-1 text-sm font-medium">{i.name}</span>
                      <button
                        type="button"
                        onClick={() => remove(i.id)}
                        className="rounded p-1 text-muted-foreground hover:bg-muted"
                        aria-label={`Remove ${i.name}`}
                      >
                        <X className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No items selected. Tell us what you need below, or add products from the catalogue.
                </p>
              )}
              <Field label="Name" name="name" required autoComplete="name" />
              <Field label="Phone" name="phone" required type="tel" autoComplete="tel" />
              <Field label="Email (optional)" name="email" type="email" autoComplete="email" />
              <div>
                <label htmlFor="enq-message" className="mb-1 block text-sm font-medium">
                  Requirement
                </label>
                <textarea
                  id="enq-message"
                  name="message"
                  rows={4}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2"
                  placeholder="Quantities, location, timeline…"
                />
              </div>
              <label className="flex items-start gap-2 text-sm text-muted-foreground">
                <input type="checkbox" name="consent" required className="mt-1" />
                I agree that Putzen may contact me about this enquiry.
              </label>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <button
                disabled={busy}
                className="w-full rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-emerald-deep disabled:opacity-60"
              >
                {busy ? 'Sending…' : 'Request a Quote'}
              </button>
            </form>
          )}
        </div>
      </aside>
    </div>
  )
}

function Field({
  label,
  name,
  type = 'text',
  required,
  autoComplete,
}: {
  label: string
  name: string
  type?: string
  required?: boolean
  autoComplete?: string
}) {
  return (
    <div>
      <label htmlFor={`enq-${name}`} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={`enq-${name}`}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2"
      />
    </div>
  )
}
