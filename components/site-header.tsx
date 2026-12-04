'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Menu, Phone, Search, ShoppingBasket, X } from 'lucide-react'
import { Logo } from './logo'
import { nav, site } from '@/lib/site'
import { useEnquiry } from './enquiry-context'
import { cn } from '@/lib/utils'

export function SiteHeader() {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)
  const { items, setOpen } = useEnquiry()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setMenu(false), [pathname])

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))
  const callHref = site.phoneHref || '/contact'

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-colors duration-300',
        scrolled || menu ? 'border-b border-border bg-white/95 backdrop-blur' : 'bg-white',
      )}
    >
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-20">
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? 'page' : undefined}
              className={cn(
                'rounded-md px-3.5 py-2 text-sm font-medium transition-colors hover:text-emerald-deep',
                isActive(n.href) ? 'text-forest underline decoration-2 underline-offset-8' : 'text-graphite/80',
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link
            href="/products?focus=search"
            aria-label="Search products"
            className="rounded-md p-2.5 text-graphite hover:bg-muted"
          >
            <Search className="size-5" />
          </Link>
          <a href={callHref} aria-label="Call Putzen" className="hidden rounded-md p-2.5 text-graphite hover:bg-muted sm:block">
            <Phone className="size-5" />
          </a>
          <button
            onClick={() => setOpen(true)}
            aria-label={`Open enquiry list, ${items.length} items`}
            className="relative rounded-md p-2.5 text-graphite hover:bg-muted"
          >
            <ShoppingBasket className="size-5" />
            {items.length > 0 && (
              <span className="absolute right-0.5 top-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                {items.length}
              </span>
            )}
          </button>
          <Link
            href="/book"
            className="ml-2 hidden rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-emerald-deep md:inline-flex"
          >
            Book Consultation
          </Link>
          <button
            onClick={() => setMenu((m) => !m)}
            aria-expanded={menu}
            aria-label={menu ? 'Close menu' : 'Open menu'}
            className="rounded-md p-2.5 text-graphite hover:bg-muted lg:hidden"
          >
            {menu ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {menu && (
        <div className="border-t border-border bg-background lg:hidden">
          <nav aria-label="Mobile" className="container-page flex flex-col py-3">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  'rounded-md px-2 py-3.5 text-lg font-medium',
                  isActive(n.href) ? 'text-forest' : 'text-graphite/80',
                )}
              >
                {n.label}
              </Link>
            ))}
            <Link
              href="/book"
              className="mt-3 rounded-md bg-primary px-4 py-3.5 text-center font-semibold text-primary-foreground"
            >
              {site.cta}
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
