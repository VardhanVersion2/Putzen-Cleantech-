'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { EnquiryDrawer } from './enquiry-drawer'

export type EnquiryItem = { id: string; name: string; image?: string; type: 'product' | 'service' }

type Ctx = {
  items: EnquiryItem[]
  add: (item: EnquiryItem) => void
  remove: (id: string) => void
  clear: () => void
  has: (id: string) => boolean
  open: boolean
  setOpen: (v: boolean) => void
  topic: string
  openWith: (topic?: string, item?: EnquiryItem) => void
}

const EnquiryCtx = createContext<Ctx | null>(null)

export function EnquiryProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<EnquiryItem[]>([])
  const [open, setOpen] = useState(false)
  const [topic, setTopic] = useState('')

  const add = useCallback((item: EnquiryItem) => {
    setItems((prev) => (prev.some((p) => p.id === item.id) ? prev : [...prev, item]))
  }, [])
  const remove = useCallback((id: string) => setItems((prev) => prev.filter((p) => p.id !== id)), [])
  const clear = useCallback(() => setItems([]), [])
  const openWith = useCallback(
    (t?: string, item?: EnquiryItem) => {
      if (item) add(item)
      setTopic(t ?? '')
      setOpen(true)
    },
    [add],
  )

  const value = useMemo<Ctx>(
    () => ({ items, add, remove, clear, has: (id) => items.some((i) => i.id === id), open, setOpen, topic, openWith }),
    [items, add, remove, clear, open, topic, openWith],
  )

  return (
    <EnquiryCtx.Provider value={value}>
      {children}
      <EnquiryDrawer />
    </EnquiryCtx.Provider>
  )
}

export function useEnquiry() {
  const ctx = useContext(EnquiryCtx)
  if (!ctx) throw new Error('useEnquiry must be used within EnquiryProvider')
  return ctx
}
