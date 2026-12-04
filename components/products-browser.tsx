'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search, ShoppingBasket } from 'lucide-react'
import type { CatalogItem } from '@/lib/data'
import { ProductCard } from './product-card'
import { useEnquiry } from './enquiry-context'
import { cn } from '@/lib/utils'

export function ProductsBrowser({ products, categories }: { products: CatalogItem[]; categories: string[] }) {
  const params = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [cat, setCat] = useState(params.get('category') ?? 'All')
  const input = useRef<HTMLInputElement>(null)
  const { items, setOpen } = useEnquiry()

  useEffect(() => {
    setQ(params.get('q') ?? '')
    setCat(params.get('category') ?? 'All')
    if (params.get('focus') === 'search') input.current?.focus()
  }, [params])

  const counts = useMemo(() => {
    const m: Record<string, number> = {}
    for (const p of products) m[p.category] = (m[p.category] || 0) + 1
    return m
  }, [products])

  const filtered = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
    return products.filter(
      (p) =>
        (cat === 'All' || p.category === cat) &&
        terms.every((t) => `${p.name} ${p.category}`.toLowerCase().includes(t.replace(/s$/, ''))),
    )
  }, [products, q, cat])

  return (
    <div>
      <div className="relative">
        <label htmlFor="product-search" className="sr-only">
          Search products
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          id="product-search"
          ref={input}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search floor cleaner, dustbin, brush…"
          className="w-full rounded-lg border border-input bg-card py-4 pl-12 pr-4 text-base shadow-sm focus-visible:outline-2"
        />
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Categories" className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0">
          {['All', ...categories].map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              aria-pressed={cat === c}
              className={cn(
                'flex shrink-0 items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors',
                cat === c ? 'bg-primary font-semibold text-primary-foreground' : 'hover:bg-muted',
              )}
            >
              <span>{c}</span>
              <span className={cn('text-xs', cat === c ? 'text-white/70' : 'text-muted-foreground')}>
                {c === 'All' ? products.length : counts[c]}
              </span>
            </button>
          ))}
        </nav>

        <div>
          <p className="mb-4 text-sm text-muted-foreground" aria-live="polite">
            {filtered.length} product{filtered.length === 1 ? '' : 's'}
          </p>
          {filtered.length ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
              <p className="font-semibold">Nothing matches &ldquo;{q}&rdquo;.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Try a simpler word, or tell us what you need and we&apos;ll help source it.
              </p>
              <button
                onClick={() => {
                  setQ('')
                  setCat('All')
                }}
                className="mt-4 text-sm font-semibold text-emerald-deep underline"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>

      {items.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2">
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-xl hover:bg-emerald-deep"
          >
            <ShoppingBasket className="size-4" />
            Request a Quote ({items.length})
          </button>
        </div>
      )}
    </div>
  )
}
