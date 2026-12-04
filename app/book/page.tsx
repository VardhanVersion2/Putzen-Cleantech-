import type { Metadata } from 'next'
import { BookingForm } from '@/components/booking-form'

export const metadata: Metadata = {
  title: 'Book a Free Consultation',
  description: 'Book a free 20-minute consultation with the Putzen Cleantech team.',
}

export default function BookPage() {
  return (
    <div className="container-page grid gap-12 py-12 md:py-16 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <p className="eyebrow mb-3">Consultation</p>
        <h1 className="text-4xl font-semibold leading-[1.05] text-forest md:text-5xl">Book a free 20-minute consultation.</h1>
        <p className="mt-5 text-lg leading-relaxed text-graphite/80">
          Tell us what you manage and what you need. We will talk through your space and suggest sensible next steps. No
          account needed.
        </p>
        <ul className="mt-8 space-y-3 text-sm text-graphite/80">
          <li>Free of charge, 20 minutes</li>
          <li>Pick the time that suits you; we confirm the final slot</li>
          <li>Optional: share a SpaceScan report beforehand</li>
        </ul>
      </div>
      <div className="lg:col-span-3">
        <BookingForm />
      </div>
    </div>
  )
}
