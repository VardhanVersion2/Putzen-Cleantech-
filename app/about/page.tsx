import type { Metadata } from 'next'
import { Star } from 'lucide-react'
import { BookButton, SectionHead } from '@/components/cta'
import { products, productCategories, rating, reviews, services } from '@/lib/data'
import { site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'About & Trust',
  description: 'About Putzen Cleantech: our business, founder Pratik Maurya, and the verified information behind our listings.',
}

export default function AboutPage() {
  return (
    <>
      <section className="container-page py-12 md:py-20">
        <p className="eyebrow mb-3">About &amp; Trust</p>
        <h1 className="max-w-4xl text-4xl font-semibold leading-[1.05] text-forest md:text-6xl">
          People, Purpose and a Commitment to Cleaner Spaces.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-graphite/80">
          Putzen Cleantech is a Lucknow-based business offering cleaning products, housekeeping supplies and
          professional cleaning and facility services.
        </p>
      </section>

      <section className="container-page grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-3">
        {[
          ['Business overview', `${products.length} listed products in ${productCategories.length} categories and ${services.length} listed services.`],
          ['Mission', 'Help businesses plan and maintain cleaner environments with the right products and the right conversation.'],
          ['Values', 'Honest information, clear process and a human contact at every step.'],
        ].map(([t, d]) => (
          <div key={t} className="bg-card p-7">
            <h2 className="text-lg font-semibold text-forest">{t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
          </div>
        ))}
      </section>

      <section id="founder" className="container-page scroll-mt-24 py-20">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/founder.jpg" alt="Pratik Maurya, CEO of Putzen Cleantech" className="aspect-square w-full rounded-lg object-cover" />
          </div>
          <div className="lg:col-span-8 lg:pt-6">
            <p className="eyebrow mb-3">Founder</p>
            <h2 className="text-3xl font-semibold text-forest md:text-4xl">{site.founder.name}</h2>
            <p className="mt-1 text-muted-foreground">{site.founder.role}, Putzen Cleantech</p>
            <p className="mt-6 max-w-xl leading-relaxed text-graphite/80">
              Pratik Maurya leads Putzen Cleantech, a Lucknow-based supplier of professional cleaning products and provider of
              housekeeping and facility services. The team works with businesses to understand their site requirements and
              recommend practical solutions for cleaner, well-maintained spaces.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <BookButton className="" label="Book a Consultation" />
              <a href="/contact" className="inline-flex items-center justify-center rounded-md border border-border px-5 py-3 text-sm font-semibold text-forest hover:bg-secondary">Contact Putzen</a>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page pb-20">
        <h2 className="text-2xl font-semibold text-forest">Team</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          The team directory will appear here once verified team records are provided.
        </p>
      </section>

      <section id="trust" className="scroll-mt-24 bg-forest py-20 text-white">
        <div className="container-page">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/60">Trust Center</p>
          <h2 className="max-w-2xl text-3xl font-semibold text-white md:text-4xl">What we can show you, and where it comes from.</h2>

          <div className="mt-12 grid gap-10 lg:grid-cols-2">
            <div>
              <p className="flex items-center gap-2 font-heading text-4xl font-semibold">
                <Star className="size-7 fill-current" aria-hidden /> {rating.value}
                <span className="text-lg font-normal text-white/60">/5</span>
              </p>
              <p className="mt-1 text-sm text-white/70">Based on {rating.total} buyer ratings on IndiaMART</p>
              <div className="mt-6 space-y-2">
                {rating.bars.map((b) => (
                  <div key={b.stars} className="flex items-center gap-3 text-sm">
                    <span className="w-10 text-white/70">{b.stars} star</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                      <div className="h-full bg-sage" style={{ width: `${b.pct}%` }} />
                    </div>
                    <span className="w-10 text-right text-white/70">{b.pct}%</span>
                  </div>
                ))}
              </div>
              <p className="mt-6 text-xs text-white/50">
                Source:{' '}
                <a className="underline" href={site.reviewsUrl} target="_blank" rel="noreferrer">IndiaMART profile reviews</a>.
                Third-party ratings; not a company-wide performance guarantee.
              </p>
            </div>

            <ul className="space-y-3 text-sm text-white/85">
              <li>Company profile on IndiaMART: <a className="underline" href={site.marketplaceUrl} target="_blank" rel="noreferrer">view listing</a></li>
              <li>Actual product and service categories, listed in our catalogue</li>
              <li>Real photographs from our marketplace listings</li>
              <li>GST and registration details: published after confirmation</li>
              <li>Approved company documents and testimonials: added when verified</li>
            </ul>
          </div>

          <h3 className="mt-14 text-lg font-semibold text-white">Buyer reviews on IndiaMART</h3>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {reviews.map((r) => (
              <div key={r.name + r.date} className="rounded-lg bg-white/5 p-4 text-sm">
                <p className="font-semibold">{r.name}</p>
                <p className="text-white/60">{r.location}</p>
                <p className="mt-2 text-white/80">{r.product}</p>
                <p className="text-xs text-white/50">{r.date}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20 text-center">
        <h2 className="mx-auto max-w-xl text-3xl font-semibold text-forest">Ready to talk it through?</h2>
        <BookButton className="mt-6" />
      </section>
    </>
  )
}
