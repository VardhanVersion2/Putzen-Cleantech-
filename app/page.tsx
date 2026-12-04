import Link from 'next/link'
import { ArrowRight, MapPin, ShieldCheck, Star, Store, Building2, PhoneCall } from 'lucide-react'
import { BookButton, SectionHead } from '@/components/cta'
import { btn } from '@/lib/ui'
import { ProductCard } from '@/components/product-card'
import { HeroStage } from '@/components/hero-stage'
import { ImageMarquee, TagMarquee } from '@/components/marquee'
import { Parallax } from '@/components/parallax'
import {
  categoryCover,
  featuredCategories,
  problemCards,
  products,
  rating,
  reviews,
  serviceHref,
  services,
} from '@/lib/data'
import { site } from '@/lib/site'

const steps = [
  { t: 'Understand the Space', d: 'Tell us what kind of environment you manage and what needs attention.' },
  { t: 'Assess the Requirement', d: 'Share areas, surfaces and frequency, manually or with SpaceScan.' },
  { t: 'Recommend Relevant Solutions', d: 'We match your requirement to listed products and services.' },
  { t: 'Connect With Our Team', d: 'Talk to a person to confirm scope, schedule and a quotation.' },
]

const highlightNames = [
  'Disposable Garbage Bags',
  'Microfiber Cloths',
  '50L Mop Wringer Trolley Single Bucket',
  '350mm Silver Que Manager',
]

const keywords = [
  'Floor Cleaning', 'Facade Cleaning', 'Housekeeping', 'Kitchen Hood Cleaning', 'Waste Management', 'Bio Medical Bins',
  'Microfiber Cloths', 'Mop Trolleys', 'Hospital Housekeeping', 'Facility Management', 'Garbage Bags', 'Cleaning Chemicals',
  'Lucknow', 'Easy Cleaning',
]

export default function HomePage() {
  const highlights = highlightNames
    .map((n) => products.find((p) => p.name === n))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
  const slides = [
    ...services.slice(0, 5).map((s) => ({ src: s.images[0], caption: s.name })),
    ...featuredCategories.slice(0, 3).map((c) => ({ src: categoryCover(c), caption: c })),
  ]
  const trustImages = products.filter((_, i) => i % 4 === 0).slice(0, 14).map((p) => ({ src: p.images[0], alt: p.name }))
  const gallery = services.flatMap((s) => s.images.slice(0, 2).map((src) => ({ src, name: s.name }))).slice(0, 8)

  return (
    <>
      <HeroStage slides={slides} rating={{ value: rating.value, total: rating.total }} />
      <div className="mt-8">
        <TagMarquee items={keywords} />
      </div>

      {/* Trust strip */}
      <section aria-label="Trust" className="border-y border-border bg-card">
        <div className="container-page grid gap-5 py-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { i: MapPin, t: 'Lucknow-based business', d: 'Uttar Pradesh, India' },
            { i: Building2, t: 'Products and services', d: 'Cleaning supplies and professional services' },
            { i: PhoneCall, t: 'Direct business contact', d: 'Consultation, enquiry or call' },
            { i: Store, t: 'IndiaMART profile', d: `${rating.value}/5 · ${rating.total} buyer ratings` },
          ].map((x) => (
            <div key={x.t} className="flex items-start gap-3">
              <x.i className="mt-0.5 size-5 shrink-0 text-emerald-deep" aria-hidden />
              <div>
                <p className="text-sm font-semibold">{x.t}</p>
                <p className="text-sm text-muted-foreground">{x.d}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="container-page pb-4 text-xs text-muted-foreground">
          Rating source:{' '}
          <a className="underline" href={site.reviewsUrl} target="_blank" rel="noreferrer">
            IndiaMART buyer ratings
          </a>
          , third-party data shown as listed on the marketplace profile.
        </p>
      </section>

      <section aria-label="Products we supply" className="py-10">
        <p className="eyebrow container-page mb-4">Real products from our catalogue</p>
        <ImageMarquee images={trustImages} />
      </section>

      {/* Problems */}
      <section className="container-page py-20 md:py-28">
        <SectionHead
          eyebrow="Customer needs"
          title="Every Space Has Different Cleaning Needs."
          body="Start with your environment. Each need connects to a service or product category we actually list."
        />
        <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
          {problemCards.map((c) => (
            <div key={c.title} className="flex flex-col gap-4 bg-card p-7">
              <h3 className="text-xl font-semibold text-forest">{c.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{c.body}</p>
              <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-2 text-sm font-semibold text-emerald-deep">
                <Link href={serviceHref(c.match)} className="hover:underline">
                  View service
                </Link>
                <Link href={`/products?category=${encodeURIComponent(c.productCat)}`} className="hover:underline">
                  {c.productCat}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section className="bg-forest py-20 text-white md:py-28">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/60">Our cleaning services</p>
              <h2 className="text-3xl font-semibold leading-[1.1] text-white md:text-4xl">
                Reliable cleaning solutions for the spaces that matter.
              </h2>
            </div>
            <Link href="/services" className={btn.outlineLight}>
              All services
            </Link>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {services.slice(0, 4).map((s) => (
              <Link key={s.slug} href={`/services/${s.slug}`} className="group block">
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-emerald-deep">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.images[0]} alt={s.name} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-white">{s.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-white/70">{s.short}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-20 md:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead eyebrow="Featured categories" title="Products for every routine." />
          <Link href="/products" className={btn.secondary}>
            Browse full catalogue
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
          {featuredCategories.map((c) => (
            <Link
              key={c}
              href={`/products?category=${encodeURIComponent(c)}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={categoryCover(c)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest/90 to-transparent p-4 pt-12 font-heading text-base font-semibold text-white md:text-lg">
                {c}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Why planning */}
      <section className="bg-sage/60 py-20 md:py-24">
        <div className="container-page grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHead eyebrow="Why planning matters" title="The right product starts with the right questions." />
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:col-span-7">
            {[
              ['Surface and use', 'A lobby, a kitchen and a ward need different products and routines.'],
              ['Area and frequency', 'Measured areas and cleaning frequency make quotes more accurate.'],
              ['Waste streams', 'Segregation needs shape which bins and bags are right.'],
              ['A person to confirm', 'Scope, schedule and quotation are always agreed with our team.'],
            ].map(([t, d]) => (
              <div key={t}>
                <ShieldCheck className="mb-3 size-6 text-emerald-deep" aria-hidden />
                <h3 className="text-lg font-semibold text-forest">{t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-graphite/75">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-20 md:py-28">
        <SectionHead eyebrow="How Putzen works" title="Four steps from question to solution." />
        <ol className="mt-12 grid gap-8 md:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.t} className="border-t-2 border-forest pt-5">
              <span className="font-heading text-sm font-semibold text-emerald-deep">0{i + 1}</span>
              <h3 className="mt-2 text-xl font-semibold text-forest">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Founder */}
      <section className="bg-sage/60 py-20 md:py-28">
        <div className="container-page grid items-center gap-12 lg:grid-cols-12">
          <Parallax speed={0.06} className="lg:col-span-4">
            <div className="relative mx-auto max-w-xs">
              <div aria-hidden className="gloss absolute -inset-3 rounded-2xl opacity-90" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/founder.jpg"
                alt={`${site.founder.name}, ${site.founder.role} of Putzen Cleantech`}
                className="relative aspect-square w-full rounded-xl border-4 border-white object-cover shadow-xl"
              />
            </div>
          </Parallax>
          <div className="lg:col-span-8">
            <p className="eyebrow mb-3">Founder</p>
            <h2 className="text-3xl font-semibold text-forest md:text-4xl">{site.founder.name}</h2>
            <p className="mt-1 text-muted-foreground">{site.founder.role}, Putzen Cleantech</p>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-graphite/80">
              Pratik Maurya leads Putzen Cleantech, a Lucknow-based supplier of professional cleaning products and provider of
              housekeeping and facility services. The team works with businesses to understand their site requirements and
              recommend practical solutions for cleaner, well-maintained spaces.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/about" className={btn.secondary}>About Putzen Cleantech</Link>
              <Link href="/book" className={btn.primary}>Book a Consultation</Link>
            </div>
          </div>
        </div>
      </section>

      {/* SpaceScan */}
      <section className="container-page pb-20 md:pb-28">
        <div className="grid items-center gap-10 overflow-hidden relative rounded-xl gloss p-8 text-white md:p-14 lg:grid-cols-2">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/60">Putzen SpaceScan AI</p>
            <h2 className="text-3xl font-semibold leading-[1.1] text-white md:text-4xl">Your space. Mapped. Understood. Planned.</h2>
            <p className="mt-4 max-w-md text-white/75">
              Add rooms and floors, record areas and surfaces, and generate a cleaning report you can download or
              share with our team.
            </p>
            <Link href="/spacescan" className={`${btn.light} mt-8`}>
              Open SpaceScan <ArrowRight className="size-4" />
            </Link>
          </div>
          <div aria-hidden className="grid grid-cols-3 gap-2">
            {[['Lobby', '120 m²', 'col-span-2'], ['Store', '24 m²', ''], ['Pantry', '18 m²', ''], ['Open office', '210 m²', 'col-span-2']].map(([n, a, c]) => (
              <div key={n} className={`${c} rounded-md border border-white/20 bg-white/5 p-4`}>
                <p className="text-sm font-medium">{n}</p>
                <p className="text-xs text-white/60">{a} · example</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="container-page pb-20 md:pb-28">
        <SectionHead
          eyebrow="From our listings"
          title="Work and equipment in the field."
          body="Photographs from Putzen's IndiaMART service listings. Project case studies will be added once documented with customer permission."
        />
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
          {gallery.map((g, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={g.src} alt={g.name} loading="lazy" className="aspect-square w-full rounded-lg bg-muted object-cover" />
          ))}
        </div>
      </section>

      {/* Product highlights */}
      <section className="container-page pb-20 md:pb-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead eyebrow="Product highlights" title="Popular listings." />
          <Link href="/products" className={btn.secondary}>
            View all products
          </Link>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Feedback */}
      <section className="bg-card py-20 md:py-28">
        <div className="container-page">
          <SectionHead
            eyebrow="Customer feedback"
            title={`${rating.value}/5 from ${rating.total} buyer ratings on IndiaMART.`}
            body="Ratings come from IndiaMART's marketplace and describe those transactions only. They are not a guarantee of future performance."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {reviews.slice(0, 4).map((r) => (
              <figure key={r.name + r.date} className="rounded-lg border border-border p-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-secondary font-heading font-semibold text-forest">
                    {r.name[0]}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.location}</p>
                  </div>
                </div>
                <p className="mt-4 text-sm text-muted-foreground">
                  Rated: <span className="font-medium text-foreground">{r.product}</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{r.date}</p>
              </figure>
            ))}
          </div>
          <a href={site.reviewsUrl} target="_blank" rel="noreferrer" className="mt-8 inline-block text-sm font-semibold text-emerald-deep underline underline-offset-4">
            Read all reviews on IndiaMART
          </a>
        </div>
      </section>

      {/* Final CTA */}
      <section className="container-page pb-24">
        <div className="relative overflow-hidden rounded-xl gloss px-8 py-14 text-center text-white md:px-16">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold text-white md:text-4xl">
            Talk through your space with our team.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-white/80">A free 20-minute consultation to understand your requirement and suggest next steps.</p>
          <BookButton className="mt-8 !bg-white !text-forest hover:!bg-secondary" />
        </div>
      </section>
    </>
  )
}
