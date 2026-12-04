import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ProductGallery } from '@/components/product-gallery'
import { AddToEnquiry, ProductCard } from '@/components/product-card'
import { EnquireButton } from '@/components/cta'
import { getProduct, products, relatedProducts } from '@/lib/data'

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getProduct((await params).slug)
  return p ? { title: p.name, description: `${p.name} from Putzen Cleantech. Request a quote.` } : {}
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = getProduct((await params).slug)
  if (!product) notFound()
  const related = relatedProducts(product)

  return (
    <div className="container-page py-10 md:py-14">
      <nav aria-label="Breadcrumb" className="mb-8 text-sm text-muted-foreground">
        <Link href="/products" className="hover:text-forest">Products</Link> /{' '}
        <Link href={`/products?category=${encodeURIComponent(product.category)}`} className="hover:text-forest">
          {product.category}
        </Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery images={product.images} name={product.name} />
        <div>
          <p className="eyebrow">{product.category}</p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight text-forest md:text-4xl">{product.name}</h1>

          <dl className="mt-8 divide-y divide-border rounded-lg border border-border bg-card text-sm">
            <Row k="Category" v={product.category} />
            <Row k="Pack / capacity" v={/\d/.test(product.name) ? product.name.match(/\d+\s?(kg|l|ml|liter|litre|mm|w|watt|hp)/i)?.[0] ?? 'Confirm on quotation' : 'Confirm on quotation'} />
            <Row k="Pricing" v="Provided on quotation" />
            <Row k="Specifications" v="Shared by our team on request" />
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <EnquireButton topic={product.name} />
            <AddToEnquiry item={product} className="py-3" />
          </div>
          {product.marketplaceUrl && (
            <p className="mt-6 text-sm text-muted-foreground">
              Also listed on{' '}
              <a className="font-medium text-emerald-deep underline" href={product.marketplaceUrl} target="_blank" rel="noreferrer">
                IndiaMART
              </a>
              .
            </p>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="text-2xl font-semibold text-forest">Related products</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  )
}
