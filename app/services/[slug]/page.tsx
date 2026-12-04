import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { BookButton, EnquireButton } from '@/components/cta'
import { btn } from '@/lib/ui'
import { getService, services } from '@/lib/data'
import { site } from '@/lib/site'

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = getService((await params).slug)
  return s ? { title: s.name, description: s.short } : {}
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const s = getService((await params).slug)
  if (!s) notFound()

  const faqs = [
    ['How is the scope decided?', 'After you share your requirement, our team discusses scope with you and confirms it in a proposal for your approval.'],
    ['Is there a fixed price?', 'Pricing depends on area, surfaces and frequency, so it is provided on quotation.'],
    ['Can I start without a site visit?', 'You can start with a consultation or a SpaceScan report. Whether a site visit is needed is confirmed by our team.'],
  ]

  return (
    <>
      <section className="container-page grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-16">
        <div>
          <Link href="/services" className="text-sm text-muted-foreground hover:text-forest">← All services</Link>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.05] text-forest md:text-5xl">{s.name}</h1>
          <p className="mt-5 text-lg leading-relaxed text-graphite/80">{s.short}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <EnquireButton topic={s.name} label="Request Site Assessment" />
            <BookButton label="Book Consultation" />
            {site.whatsappHref && (
              <a href={site.whatsappHref} target="_blank" rel="noreferrer" className={btn.secondary}>
                WhatsApp
              </a>
            )}
          </div>
        </div>
        <div className="aspect-[4/3] overflow-hidden rounded-lg bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.images[0]} alt={s.name} className="size-full object-cover" />
        </div>
      </section>

      <section className="container-page grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2 lg:grid-cols-4">
        <Block title="Environments that may need this" items={s.environments} />
        <Block title="Typical customer problems" items={s.problems} />
        <Block title="Information to have ready" items={s.provide} />
        <Block title="Relevant equipment / products" items={s.equipment} />
      </section>

      <section className="container-page py-16">
        <h2 className="text-2xl font-semibold text-forest">Assessment process</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Understand → assess → plan → confirm. Scope of work is defined together with our team and approved by you before anything begins.
          The scope, schedule and quotation for this service are confirmed individually.
        </p>
      </section>

      {s.images.length > 1 && (
        <section className="container-page pb-16">
          <h2 className="text-2xl font-semibold text-forest">Photographs from our listing</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {s.images.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt={s.name} loading="lazy" className="aspect-square w-full rounded-lg bg-muted object-cover" />
            ))}
          </div>
        </section>
      )}

      <section className="container-page pb-20">
        <h2 className="text-2xl font-semibold text-forest">Common questions</h2>
        <div className="mt-6 divide-y divide-border rounded-lg border border-border bg-card">
          {faqs.map(([q, a]) => (
            <details key={q} className="group p-5">
              <summary className="cursor-pointer list-none font-medium marker:hidden">{q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}

function Block({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="bg-card p-6">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-deep">{title}</h3>
      <ul className="mt-4 space-y-2 text-sm leading-relaxed">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  )
}
