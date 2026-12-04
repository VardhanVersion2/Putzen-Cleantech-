import Link from 'next/link'
import type { Metadata } from 'next'
import { BookButton, EnquireButton, SectionHead } from '@/components/cta'
import { services } from '@/lib/data'

export const metadata: Metadata = {
  title: 'Services & Solutions',
  description: 'Facade, commercial, kitchen hood, institutional and housekeeping services from Putzen Cleantech in Lucknow.',
}

const journey = [
  ['Understand', 'Understand what needs cleaning.'],
  ['Assess', 'Collect site dimensions, areas, surface information and requirements.'],
  ['Plan', 'Discuss a suitable service scope with the customer.'],
  ['Confirm', 'Share the proposed scope, schedule and quotation for approval.'],
  ['Deliver', 'Carry out the approved service through the assigned team.'],
  ['Follow up', 'Collect feedback and record any follow-up requirements.'],
]

export default function ServicesPage() {
  return (
    <>
      <section className="container-page pb-16 pt-12 md:pb-24 md:pt-16">
        <p className="eyebrow mb-3">Services &amp; Solutions</p>
        <h1 className="max-w-4xl text-4xl font-semibold leading-[1.05] text-forest md:text-6xl">
          Reliable Cleaning Solutions for the Spaces That Matter.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-graphite/80">
          Tell us about your environment. Our team can understand your requirement, assess the scope and help you
          identify a suitable solution.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <BookButton />
          <EnquireButton topic="Site assessment" label="Request Site Assessment" variant="secondary" />
        </div>
      </section>

      <section className="container-page space-y-px pb-20">
        <div className="overflow-hidden rounded-lg border border-border bg-border">
          {services.map((s, i) => (
            <article
              key={s.slug}
              className="grid gap-6 bg-card p-6 md:grid-cols-12 md:items-center md:gap-10 md:p-8"
            >
              <Link
                href={`/services/${s.slug}`}
                className={`aspect-[4/3] overflow-hidden rounded-lg bg-muted md:col-span-4 ${i % 2 ? 'md:order-2' : ''}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.images[0]} alt={s.name} loading="lazy" className="size-full object-cover" />
              </Link>
              <div className="md:col-span-8">
                <h2 className="text-2xl font-semibold text-forest">{s.name}</h2>
                <p className="mt-2 max-w-xl text-muted-foreground">{s.short}</p>
                <p className="mt-4 text-sm text-graphite/80">
                  <span className="font-semibold">Typical environments:</span> {s.environments.join(' · ')}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Link href={`/services/${s.slug}`} className="text-sm font-semibold text-emerald-deep underline underline-offset-4">
                    View service details
                  </Link>
                  <EnquireButton topic={`Similar service: ${s.name}`} label="Request a Similar Service" variant="secondary" className="py-2" />
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Further services are added only after the business confirms they are currently offered.
        </p>
      </section>

      <section className="bg-forest py-20 text-white">
        <div className="container-page">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/60">Trust through process</p>
          <h2 className="max-w-2xl text-3xl font-semibold text-white md:text-4xl">A clear journey from first conversation to follow-up.</h2>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-lg bg-white/15 md:grid-cols-3">
            {journey.map(([t, d], i) => (
              <li key={t} className="bg-forest p-6">
                <span className="font-heading text-sm text-white/50">0{i + 1}</span>
                <h3 className="mt-2 text-lg font-semibold uppercase tracking-wider text-white">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{d}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-xs text-white/50">
            The operating sequence will be confirmed with Putzen before publication. No response times, warranties or
            certifications are promised on this site until verified.
          </p>
        </div>
      </section>

      <section className="container-page py-20">
        <SectionHead
          eyebrow="Real work"
          title="Case studies, when documented."
          body="A case study appears here only when a genuine project record, work photographs and customer permission are supplied. Until then, see the photographs on each service page."
        />
      </section>
    </>
  )
}
