import Link from 'next/link'
import { Logo } from './logo'
import { site } from '@/lib/site'
import { featuredCategories, services } from '@/lib/data'

export function SiteFooter() {
  const socials = Object.entries(site.socials).filter(([, v]) => v)
  return (
    <footer className="bg-forest text-white">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo light />
          <p className="mt-5 max-w-sm text-lg font-medium leading-snug text-white">{site.tagline}</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/70">{site.secondary}</p>
          <p className="mt-6 text-sm text-white/70">
            {site.founder.name}, {site.founder.role}
            <br />
            {site.city}
          </p>
        </div>

        <FooterCol title="Company">
          <Link href="/about">About Putzen</Link>
          <Link href="/about#founder">Founder</Link>
          <Link href="/about#trust">Trust Center</Link>
          <Link href="/contact">Contact</Link>
        </FooterCol>

        <FooterCol title="Products">
          {featuredCategories.map((c) => (
            <Link key={c} href={`/products?category=${encodeURIComponent(c)}`}>
              {c}
            </Link>
          ))}
        </FooterCol>

        <FooterCol title="Services">
          {services.slice(0, 6).map((s) => (
            <Link key={s.slug} href={`/services/${s.slug}`}>
              {s.name}
            </Link>
          ))}
        </FooterCol>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-4 py-6 text-sm text-white/70 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {site.phoneHref && <a href={site.phoneHref} className="hover:text-white">{site.phone}</a>}
            {site.whatsappHref && <a href={site.whatsappHref} className="hover:text-white">WhatsApp</a>}
            {site.email && <a href={`mailto:${site.email}`} className="hover:text-white">{site.email}</a>}
            <a href={site.marketplaceUrl} target="_blank" rel="noreferrer" className="hover:text-white">
              IndiaMART profile
            </a>
            {socials.map(([k, v]) => (
              <a key={k} href={v} target="_blank" rel="noreferrer" className="capitalize hover:text-white">
                {k}
              </a>
            ))}
          </div>
          <p>© {new Date().getFullYear()} Putzen Cleantech. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-white/60">{title}</h2>
      <div className="flex flex-col gap-2.5 text-sm text-white/85 [&_a:hover]:text-white [&_a]:w-fit">{children}</div>
    </div>
  )
}
