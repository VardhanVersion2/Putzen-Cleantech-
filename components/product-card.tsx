'use client'

import Link from 'next/link'
import { Check, Plus } from 'lucide-react'
import type { CatalogItem } from '@/lib/data'
import { useEnquiry } from './enquiry-context'

export function AddToEnquiry({ item, className = '' }: { item: CatalogItem; className?: string }) {
  const { add, has, remove } = useEnquiry()
  const on = has(item.id)
  return (
    <button
      onClick={() =>
        on
          ? remove(item.id)
          : add({ id: item.id, name: item.name, image: item.images[0], type: item.kind })
      }
      aria-pressed={on}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
        on
          ? 'border-emerald-deep bg-secondary text-forest'
          : 'border-input bg-card text-graphite hover:border-emerald-deep hover:text-forest'
      } ${className}`}
    >
      {on ? <Check className="size-4" /> : <Plus className="size-4" />}
      {on ? 'In enquiry list' : 'Add to Enquiry List'}
    </button>
  )
}

export function ProductCard({ product }: { product: CatalogItem }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-md">
      <Link href={`/products/${product.slug}`} className="block overflow-hidden bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{product.category}</p>
          <h3 className="mt-1 text-base font-semibold leading-snug">
            <Link href={`/products/${product.slug}`} className="hover:text-emerald-deep">
              {product.name}
            </Link>
          </h3>
        </div>
        <AddToEnquiry item={product} className="mt-auto" />
      </div>
    </article>
  )
}
