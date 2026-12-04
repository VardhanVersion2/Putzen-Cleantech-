import type { Metadata } from 'next'
import { SpaceScan } from '@/components/spacescan'

export const metadata: Metadata = {
  title: 'SpaceScan',
  description: 'Map your rooms and floors, record surfaces and cleaning frequency, and generate a cleaning report with Putzen SpaceScan.',
}

export default function SpaceScanPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow mb-3">Putzen SpaceScan AI</p>
      <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] text-forest md:text-6xl">
        Your Space. Mapped. Understood. Planned.
      </h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-graphite/80">
        Create a digital profile of your property and explore cleaning requirements with Putzen Space Intelligence. Your
        progress autosaves on this device so you can return later.
      </p>
      <div className="mt-10">
        <SpaceScan />
      </div>
    </div>
  )
}
