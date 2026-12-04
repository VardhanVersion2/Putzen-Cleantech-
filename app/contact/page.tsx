import type { Metadata } from 'next'
import { BookButton, EnquireButton } from '@/components/cta'
import { btn } from '@/lib/ui'
import { site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact Putzen Cleantech in Lucknow: enquiry, consultation, WhatsApp and IndiaMART.',
}

export default function ContactPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow mb-3">Contact</p>
      <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] text-forest md:text-5xl">Talk to a person at Putzen.</h1>
      <p className="mt-5 max-w-2xl text-lg text-graphite/80">
        {site.name}, {site.city}. Led by {site.founder.name}, {site.founder.role}.
      </p>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-6">
          <h2 className="text-xl font-semibold text-forest">Send an enquiry</h2>
          <p className="mt-2 text-sm text-muted-foreground">Tell us what you need and we will get back to you.</p>
          <EnquireButton topic="General enquiry" label="Open enquiry form" className="mt-5" />
        </section>
        <section className="rounded-lg border border-border bg-card p-6">
          <h2 className="text-xl font-semibold text-forest">Free consultation</h2>
          <p className="mt-2 text-sm text-muted-foreground">20 minutes to talk through your space.</p>
          <BookButton className="mt-5" label="Book a time" />
        </section>
      </div>

      <section className="mt-5 rounded-lg border border-border bg-card p-6">
        <h2 className="text-xl font-semibold text-forest">Direct channels</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {site.phoneHref && <a href={site.phoneHref} className={btn.secondary}>Call {site.phone}</a>}
          {site.whatsappHref && <a href={site.whatsappHref} target="_blank" rel="noreferrer" className={btn.secondary}>WhatsApp</a>}
          {site.email && <a href={`mailto:${site.email}`} className={btn.secondary}>{site.email}</a>}
          <a href={site.marketplaceUrl} target="_blank" rel="noreferrer" className={btn.secondary}>IndiaMART profile</a>
        </div>
        {!site.phoneHref && !site.whatsappHref && (
          <p className="mt-4 text-sm text-muted-foreground">
            Phone and WhatsApp details are being added. Until then, use the enquiry form or our IndiaMART profile.
          </p>
        )}
      </section>
    </div>
  )
}
