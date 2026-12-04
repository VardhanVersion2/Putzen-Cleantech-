'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useEnquiry } from './enquiry-context'
import { site } from '@/lib/site'
import { cn } from '@/lib/utils'

import { btn } from '@/lib/ui'

export function BookButton({ className, label = site.cta }: { className?: string; label?: string }) {
  return (
    <Link href="/book" className={cn(btn.primary, className)}>
      {label}
      <ArrowRight className="size-4" />
    </Link>
  )
}

export function EnquireButton({
  topic,
  label = 'Request a Quote',
  className,
  variant = 'primary',
}: {
  topic?: string
  label?: string
  className?: string
  variant?: keyof typeof btn
}) {
  const { openWith } = useEnquiry()
  return (
    <button onClick={() => openWith(topic)} className={cn(btn[variant], className)}>
      {label}
    </button>
  )
}

export function SectionHead({
  eyebrow,
  title,
  body,
  className,
}: {
  eyebrow?: string
  title: string
  body?: string
  className?: string
}) {
  return (
    <div className={cn('max-w-2xl', className)}>
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 className="text-3xl font-semibold leading-[1.1] text-forest md:text-4xl">{title}</h2>
      {body && <p className="mt-4 text-base leading-relaxed text-muted-foreground md:text-lg">{body}</p>}
    </div>
  )
}
