import { Suspense } from 'react'
import type { Metadata } from 'next'
import { ProductsBrowser } from '@/components/products-browser'
import { productCategories, products } from '@/lib/data'

export const metadata: Metadata = {
  title: 'Products',
  description: 'Browse Putzen Cleantech floor cleaners, chemicals, dustbins, cloths, brushes, trolleys and more. Request a quote for multiple items at once.',
}

export default function ProductsPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow mb-3">Products</p>
      <h1 className="max-w-3xl text-4xl font-semibold leading-[1.08] text-forest md:text-5xl">
        Everything You Need to Maintain a Cleaner Environment.
      </h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        {products.length} listed products across {productCategories.length} categories. Prices are provided on quotation.
        Services are listed separately on the{' '}
        <a href="/services" className="font-medium text-emerald-deep underline">
          services page
        </a>
        .
      </p>
      <div className="mt-10">
        <Suspense fallback={<div className="h-96" />}>
          <ProductsBrowser products={products} categories={productCategories} />
        </Suspense>
      </div>
    </div>
  )
}
