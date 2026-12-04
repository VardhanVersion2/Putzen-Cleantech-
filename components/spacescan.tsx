'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Copy, FileDown, Mail, MessageCircle, Plus, ScanLine, Trash2, Upload, Ruler } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CameraMeasure } from './camera-measure'
import { SpaceConsultant } from './space-consultant'
import { askAgent, type Turn } from '@/lib/agent-client'
import { site } from '@/lib/site'

type Room = {
  id: string
  name: string
  floor: number
  length: string
  width: string
  surface: string
  usage: string
  occupancy: string
  frequency: string
  notes: string
  photo?: string
}

const surfaces = ['Vitrified tile', 'Marble / granite', 'Cement / concrete', 'Glass', 'Carpet', 'Wood / laminate', 'Stainless steel', 'Other']
const usages = ['Office', 'Lobby / reception', 'Washroom', 'Kitchen / pantry', 'Ward / clinic', 'Classroom', 'Storage / warehouse', 'Showroom / retail', 'Other']
const frequencies = ['Daily', 'Weekly', 'Fortnightly', 'Monthly', 'One-time', 'Not sure']
const KEY = 'putzen-spacescan-v1'

// crypto.randomUUID is unavailable in some older mobile webviews and in
// non-secure contexts, so keep a plain fallback.
const uid = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `room-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

const newRoom = (floor = 0, n = 1): Room => ({
  id: uid(),
  name: `Room ${n}`,
  floor,
  length: '',
  width: '',
  surface: 'Vitrified tile',
  usage: 'Office',
  occupancy: '',
  frequency: 'Daily',
  notes: '',
})

const presets: { name: string; surface: string; usage: string; frequency: string }[] = [
  { name: 'Washroom', surface: 'Vitrified tile', usage: 'Washroom', frequency: 'Daily' },
  { name: 'Kitchen / pantry', surface: 'Vitrified tile', usage: 'Kitchen / pantry', frequency: 'Daily' },
  { name: 'Lobby / reception', surface: 'Marble / granite', usage: 'Lobby / reception', frequency: 'Daily' },
  { name: 'Office area', surface: 'Vitrified tile', usage: 'Office', frequency: 'Daily' },
  { name: 'Ward / clinic', surface: 'Vitrified tile', usage: 'Ward / clinic', frequency: 'Daily' },
  { name: 'Warehouse', surface: 'Cement / concrete', usage: 'Storage / warehouse', frequency: 'Weekly' },
]

const area = (r: Room) => (parseFloat(r.length) || 0) * (parseFloat(r.width) || 0)
const floorLabel = (f: number) => (f === 0 ? 'Ground floor' : `Floor ${f}`)

export function SpaceScan() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [mode, setMode] = useState<'manual' | 'plan' | 'scan'>('manual')
  const [floor, setFloor] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [planUrl, setPlanUrl] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [resumed, setResumed] = useState(false)
  const [chat, setChat] = useState<Turn[]>([])
  const [customer, setCustomer] = useState({ name: '', phone: '', email: '' })
  const [statement, setStatement] = useState('')
  const [demands, setDemands] = useState('')
  const [consent, setConsent] = useState(false)
  const [status, setStatus] = useState('')
  const [sending, setSending] = useState(false)
  const summaryCache = useRef<{ key: string; text: string } | null>(null)

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
      if (saved?.rooms?.length) {
        setRooms(saved.rooms)
        setResumed(true)
        setSelected(saved.rooms[0].id)
      }
      if (saved?.chat?.length) setChat(saved.chat)
      if (saved?.customer) setCustomer(saved.customer)
      if (saved?.statement) setStatement(saved.statement)
      if (saved?.demands) setDemands(saved.demands)
    } catch {}
    setReady(true)
  }, [])

  // Debounced so typing in a room field does not hit storage on every keystroke.
  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ rooms, chat, customer, statement, demands }))
      } catch {
        // Storage can be full or blocked in private mode; the app still works.
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [rooms, chat, customer, statement, demands, ready])

  const floors = useMemo(() => Array.from(new Set([0, ...rooms.map((r) => r.floor)])).sort((a, b) => a - b), [rooms])
  const floorRooms = rooms.filter((r) => r.floor === floor)
  const total = rooms.reduce((s, r) => s + area(r), 0)
  const active = rooms.find((r) => r.id === selected)

  function add(seed: Partial<Room> = {}) {
    const r = { ...newRoom(floor, rooms.length + 1), ...seed }
    setRooms((p) => [...p, r])
    setSelected(r.id)
    setStatus('')
  }
  const update = (id: string, patch: Partial<Room>) => setRooms((p) => p.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const remove = (id: string) => {
    setRooms((p) => p.filter((r) => r.id !== id))
    setSelected(null)
  }
  function duplicate(room: Room) {
    const copy = { ...room, id: uid(), name: `${room.name} copy` }
    setRooms((p) => [...p, copy])
    setSelected(copy.id)
  }
  function selectFloor(f: number) {
    setFloor(f)
    setSelected(null)
  }

  const problems = chat.filter((t) => t.role === 'user').map((t) => t.content)

  const roomLines = () =>
    rooms.map((r) => `- ${r.name} (${floorLabel(r.floor)}): ${r.length || '?'} x ${r.width || '?'} m = ${area(r).toFixed(1)} m2, ${r.surface}, ${r.usage}, ${r.frequency}${r.notes ? `, notes: ${r.notes}` : ''}`)

  const summaryText = (ai = '') =>
    [
      'Putzen SpaceScan report (customer-provided details)',
      `Customer: ${customer.name || 'not given'} | Phone: ${customer.phone || 'not given'} | Email/Gmail: ${customer.email || 'not given'}`,
      `Rooms: ${rooms.length} | Floors: ${floors.length} | Total area: ${total.toFixed(1)} m2`,
      'Statement & demands:',
      `Statement: ${statement || 'Not provided.'}`,
      `Demands / requirements: ${demands || 'Not provided.'}`,
      ...(problems.length ? ['Customer problem:', ...problems.map((p) => `- ${p}`)] : []),
      ...(ai ? ['AI summary:', ai] : []),
      ...roomLines(),
    ].join('\n')

  async function aiSummary() {
    if (!problems.length) return ''
    const transcript = chat.map((t) => `${t.role === 'user' ? 'Customer' : 'Consultant'}: ${t.content}`).join('\n')
    const key = JSON.stringify({ transcript, rooms: roomLines() })
    if (summaryCache.current?.key === key) return summaryCache.current.text
    const rep = await askAgent('summary', [
      { role: 'user', content: `${transcript}\n\nRooms entered:\n${roomLines().join('\n')}` },
    ])
    // The deterministic fallback is also useful in the report, so use it too.
    const text = rep.text.trim()
    if (text) summaryCache.current = { key, text }
    return text
  }

  async function buildDoc(ai: string) {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ unit: 'mm', format: 'a4' })
    let y = 22
    const line = (t: string, size = 10, bold = false, gap = 5.5) => {
      doc.setFontSize(size)
      doc.setFont('helvetica', bold ? 'bold' : 'normal')
      doc.splitTextToSize(t, 175).forEach((l: string) => {
        if (y > 278) {
          doc.addPage()
          y = 20
        }
        doc.text(l, 18, y)
        y += gap
      })
    }
    doc.setFillColor(10, 42, 102)
    doc.rect(0, 0, 210, 14, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(13)
    doc.setFont('helvetica', 'bold')
    doc.text('PUTZEN CLEANTECH  |  Cleaning Report', 18, 9.5)
    doc.setTextColor(18, 32, 58)
    line(`Generated ${new Date().toLocaleDateString('en-IN')}`, 9)
    y += 2
    line('Customer', 12, true)
    line(`Name: ${customer.name || 'not given'}    Phone: ${customer.phone || 'not given'}    Email/Gmail: ${customer.email || 'not given'}`)
    y += 2
    line('Summary', 12, true)
    line(`Rooms: ${rooms.length}   Floors: ${floors.length}   Total area: ${total.toFixed(1)} m2`)
    y += 2
    line('A. Customer statement & demands', 12, true)
    line('Statement:', 10, true)
    line(statement || 'Not provided.', 10)
    line('Demands / requirements:', 10, true)
    line(demands || 'Not provided.', 10)
    line('Other concerns from conversation:', 10, true)
    if (problems.length) problems.forEach((p) => line(`- ${p}`, 10))
    else line('Not described.', 10)
    y += 2
    if (ai) {
      line('B. AI summary (generated from the conversation, reviewed by the Putzen team)', 12, true)
      line(ai.replace(/[*#]/g, ''), 10)
      y += 2
    }
    line('C. Rooms and surfaces (customer-provided / camera-assisted)', 12, true)
    rooms.forEach((r) => {
      line(`${r.name} - ${floorLabel(r.floor)}`, 10, true, 5)
      line(`${r.length || '?'} m x ${r.width || '?'} m = ${area(r).toFixed(1)} m2 | Surface: ${r.surface} | Use: ${r.usage} | Occupancy: ${r.occupancy || 'not given'} | Frequency: ${r.frequency}`, 9, false, 5)
      if (r.notes) line(`Notes: ${r.notes}`, 9, false, 5)
      if (r.photo) {
        if (y > 205) { doc.addPage(); y = 20 }
        line('Room photo (measurement reference)', 9, true, 5)
        try { doc.addImage(r.photo, 18, y, 110, 72); y += 76 } catch { line('Photo could not be embedded.', 9) }
      }
      y += 2
    })
    if (planUrl) {
      if (y > 205) { doc.addPage(); y = 20 }
      line('Floor plan image (reference only)', 10, true)
      try { doc.addImage(planUrl, 18, y, 150, 95); y += 99 } catch { line('Floor plan could not be embedded.', 9) }
    }
    line('D. Conversation record', 12, true)
    chat.forEach((t) => line(`${t.role === 'user' ? 'Customer' : 'Consultant'}: ${t.content}`, 9, false, 4.8))
    y += 3
    line('Next steps and notes', 12, true)
    line('Measurements are approximate and entered or tapped by the customer; they are unverified. Putzen will confirm scope, schedule and quotation after consultation. This report is not a certification or a quotation.', 9)
    line(`Contact: ${site.agentPhone}  |  ${site.marketplaceUrl}`, 9)
    return doc
  }

  async function pdf() {
    setBusy(true)
    setStatus('')
    try {
      const doc = await buildDoc(await aiSummary())
      doc.save('putzen-cleaning-report.pdf')
    } catch {
      setStatus('Report banane mein dikkat aayi. Dobara try karein ya details WhatsApp par bhejein.')
    } finally {
      setBusy(false)
    }
  }

  async function sendToPutzen() {
    setStatus('')
    if (!customer.name.trim() || customer.phone.replace(/\D/g, '').length < 10) {
      setStatus('Kripya apna naam aur sahi phone number bharein.')
      return
    }
    if (!consent) {
      setStatus('Bhejne ke liye consent tick karein.')
      return
    }
    setSending(true)
    try {
      const ai = await aiSummary()
      const doc = await buildDoc(ai)
      const text = summaryText(ai)
      const file = new File([doc.output('blob')], 'putzen-spacescan-report.pdf', { type: 'application/pdf' })
      if (file.size > 4 * 1024 * 1024) {
        setStatus('PDF 4 MB se badi hai. Floor plan ki chhoti image use karke dobara try karein.')
        return
      }
      const form = new FormData()
      form.set('lead', JSON.stringify({ type: 'spacescan', name: customer.name, phone: customer.phone, email: customer.email, consent: true, topic: 'SpaceScan report', message: text.slice(0, 1900), report: text }))
      form.set('pdf', file)
      const res = await fetch('/api/enquiry', {
        method: 'POST',
        body: form,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Report delivery failed.')
      const ref = data.reference ? ` Reference: ${data.reference}.` : ''
      const shareText = `Putzen SpaceScan report - ${customer.name}, ${customer.phone}. Total ${total.toFixed(1)} m2, ${rooms.length} rooms.`
      let autoSent = false
      try {
        const fd = new FormData()
        fd.set('file', file)
        fd.set('summary', text)
        fd.set('reference', data.reference ?? '')
        const wa = await fetch('/api/whatsapp', { method: 'POST', body: fd })
        autoSent = wa.ok && (await wa.json()).sent === true
      } catch {}
      if (data.emailSent) {
        doc.save('putzen-spacescan-report.pdf')
        setStatus(`PDF aur poori report team ke email ${data.emailTo} par bhej di gayi hai.${autoSent ? ` WhatsApp par bhi bhej di gayi (${site.agentPhone}).` : ''}${ref}`)
      } else if (autoSent) {
        setStatus(`Report PDF Putzen ke WhatsApp (${site.agentPhone}) par bhej di gayi hai.${ref}`)
      } else if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'Putzen cleaning report', text: `${shareText} Send to ${site.agentPhone}` })
          setStatus(`Share menu mein WhatsApp chunkar ${site.agentPhone} ko bhejein.${ref}`)
        } catch {
          setStatus(`Share cancel hua. PDF aur details Putzen team ko submit ho chuki hain.${ref}`)
        }
      } else {
        doc.save('putzen-cleaning-report.pdf')
        window.open(`https://wa.me/${site.agentPhone.replace(/\D/g, '')}?text=${encodeURIComponent(text.slice(0, 1500))}`, '_blank', 'noopener')
        setStatus(`PDF download ho gayi. WhatsApp khula hai: details bheji jayengi, PDF ko attach karke send karein (WhatsApp link se file automatically attach nahi hoti).${ref}`)
      }
      if (data.emailConfigured && !data.emailSent) setStatus((s) => `${s} Email deliver nahi ho saki; email settings check karke report manually bhejein.`)
      else if (!data.delivered && !autoSent && res.ok) setStatus((s) => `${s} Email/webhook setup nahi hai, isliye report manually bhejein.`)
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Bhejne mein dikkat aayi. PDF download karke email ya WhatsApp par bhejein.')
    } finally {
      setSending(false)
    }
  }

  const maxDim = Math.max(1, ...floorRooms.map((r) => Math.max(parseFloat(r.length) || 0, parseFloat(r.width) || 0)))
  const incomplete = rooms.filter((r) => !(parseFloat(r.length) > 0 && parseFloat(r.width) > 0))
  const measuredRooms = rooms.length - incomplete.length
  const progress = rooms.length ? Math.round((measuredRooms / rooms.length) * 100) : 0

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {resumed && (
          <p className="rounded-md bg-secondary px-4 py-3 text-sm text-forest">
            Welcome back. We restored your unfinished assessment from this device.{' '}
            <button
              className="font-semibold underline"
              onClick={() => {
                setRooms([])
                setChat([])
                setStatement('')
                setDemands('')
                setCustomer({ name: '', phone: '', email: '' })
                setResumed(false)
                summaryCache.current = null
                try {
                  localStorage.removeItem(KEY)
                } catch {}
              }}
            >
              Start over
            </button>
          </p>
        )}

        <div role="tablist" aria-label="Capture method" className="grid gap-3 sm:grid-cols-3">
          {([
            ['scan', ScanLine, 'Scan a Room', 'Camera se measure karein'],
            ['plan', Upload, 'Upload a Floor Plan', 'Attach a plan for reference'],
            ['manual', Ruler, 'Measure Manually', 'Works on any device'],
          ] as const).map(([k, Icon, t, d]) => (
            <button
              key={k}
              role="tab"
              aria-selected={mode === k}
              onClick={() => setMode(k)}
              className={cn(
                'rounded-lg border p-4 text-left transition-colors',
                mode === k ? 'border-forest bg-forest text-white' : 'border-border bg-card hover:border-emerald-deep',
              )}
            >
              <Icon className="mb-2 size-5" aria-hidden />
              <span className="block font-semibold">{t}</span>
              <span className={cn('text-xs', mode === k ? 'text-white/70' : 'text-muted-foreground')}>{d}</span>
            </button>
          ))}
        </div>

        {mode === 'scan' && (
          <CameraMeasure
            roomName={active?.name ?? 'Naya room'}
            onApply={({ length, width, photo }) => {
              if (active) update(active.id, { length: String(length), width: String(width), photo })
              else {
                const r = newRoom(floor, rooms.length + 1)
                r.length = String(length)
                r.width = String(width)
                r.photo = photo
                setRooms((p) => [...p, r])
                setSelected(r.id)
              }
            }}
          />
        )}

        {mode === 'plan' && (
          <div className="rounded-lg border border-border bg-card p-5">
            <label htmlFor="plan-upload" className="font-semibold">Floor plan image</label>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload a plan to keep it beside your measurements. Automatic AI extraction is not active yet, so enter each room&apos;s
              dimensions in the list. The plan is included in the PDF you generate or submit.
            </p>
            <input
              id="plan-upload"
              type="file"
              accept="image/*"
              className="mt-3 block text-sm"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) {
                  const reader = new FileReader()
                  reader.onload = () => setPlanUrl(String(reader.result))
                  reader.readAsDataURL(f)
                }
              }}
            />
            {planUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={planUrl} alt="Uploaded floor plan for reference" className="mt-4 max-h-80 w-full rounded-md border border-border object-contain" />
            )}
          </div>
        )}

        <SpaceConsultant chat={chat} setChat={setChat} />

        {/* Floors */}
        <div className="flex flex-wrap items-center gap-2">
          {floors.map((f) => (
            <button
              key={f}
              onClick={() => selectFloor(f)}
              aria-pressed={floor === f}
              className={cn('rounded-full px-4 py-1.5 text-sm font-medium', floor === f ? 'bg-primary text-primary-foreground' : 'bg-card ring-1 ring-border hover:bg-muted')}
            >
              {floorLabel(f)}
            </button>
          ))}
          <button
            onClick={() => {
              const n = Math.max(...floors) + 1
              selectFloor(n)
            }}
            className="rounded-full px-4 py-1.5 text-sm font-medium text-emerald-deep ring-1 ring-dashed ring-emerald-deep/50"
          >
            + Add floor
          </button>
        </div>

        {/* Quick add */}
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Quick add a room</h2>
            <span className="text-xs text-muted-foreground">Naam aur type pehle se bhare honge</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() =>
                  add({
                    name: preset.name,
                    surface: preset.surface,
                    usage: preset.usage,
                    frequency: preset.frequency,
                  })
                }
                className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:border-emerald-deep hover:bg-secondary"
              >
                <Plus className="size-3.5" /> {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Plan */}
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">{floorLabel(floor)} plan</h2>
            <button onClick={() => add()} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-emerald-deep">
              <Plus className="size-4" /> Add room
            </button>
          </div>
          {floorRooms.length === 0 ? (
            <div className="grid h-48 place-items-center rounded-md border border-dashed border-border text-center text-sm text-muted-foreground">
              <p>No rooms on this floor yet.<br />Add a room to start building your plan.</p>
            </div>
          ) : (
            <div className="flex min-h-48 flex-wrap items-end gap-2 rounded-md bg-muted/60 p-3">
              {floorRooms.map((r) => {
                const l = parseFloat(r.length) || 0
                const w = parseFloat(r.width) || 0
                const wPct = l ? Math.max(18, (l / maxDim) * 100) : 22
                return (
                  <button
                    key={r.id}
                    onClick={() => setSelected(r.id)}
                    style={{ width: `calc(${Math.min(wPct, 100)}% - 0.5rem)`, minWidth: 96, height: Math.max(72, (w / maxDim) * 200 || 72) }}
                    className={cn(
                      'flex flex-col justify-between rounded border-2 bg-card p-2 text-left text-xs transition-colors',
                      selected === r.id ? 'border-emerald-deep bg-secondary' : 'border-forest/20 hover:border-emerald-deep',
                    )}
                  >
                    <span className="font-semibold">{r.name}</span>
                    <span className="text-muted-foreground">
                      {l && w ? `${l} × ${w} m · ${(l * w).toFixed(1)} m²` : 'Add dimensions'}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Editor */}
        {active && (
          <div className="rounded-lg border border-border bg-card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Edit room</h2>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => duplicate(active)}
                  className="inline-flex items-center gap-1 text-sm font-medium text-emerald-deep hover:underline"
                >
                  <Copy className="size-4" /> Duplicate
                </button>
                <button onClick={() => remove(active.id)} className="inline-flex items-center gap-1 text-sm text-destructive hover:underline">
                  <Trash2 className="size-4" /> Delete
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Room name" value={active.name} onChange={(v) => update(active.id, { name: v })} />
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="rm-floor">Floor</label>
                <select id="rm-floor" value={active.floor} onChange={(e) => update(active.id, { floor: Number(e.target.value) })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  {floors.map((f) => <option key={f} value={f}>{floorLabel(f)}</option>)}
                </select>
              </div>
              <Input label="Length (m)" type="number" value={active.length} onChange={(v) => update(active.id, { length: v })} />
              <Input label="Width (m)" type="number" value={active.width} onChange={(v) => update(active.id, { width: v })} />
              <Select label="Surface type" value={active.surface} options={surfaces} onChange={(v) => update(active.id, { surface: v })} />
              <Select label="Usage" value={active.usage} options={usages} onChange={(v) => update(active.id, { usage: v })} />
              <Input label="Typical occupancy (people)" type="number" value={active.occupancy} onChange={(v) => update(active.id, { occupancy: v })} />
              <Select label="Cleaning frequency" value={active.frequency} options={frequencies} onChange={(v) => update(active.id, { frequency: v })} />
            </div>
            <div className="mt-4">
              <label htmlFor="rm-notes" className="mb-1 block text-sm font-medium">Notes</label>
              <textarea id="rm-notes" rows={3} value={active.notes} onChange={(e) => update(active.id, { notes: e.target.value })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="Stains, access limits, special requirements…" />
            </div>
          </div>
        )}
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="text-lg font-semibold text-forest">Assessment summary</h2>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
            {[['Rooms', rooms.length], ['Floors', rooms.length ? floors.length : 0], ['Total m²', total.toFixed(1)]].map(([k, v]) => (
              <div key={k} className="rounded-md bg-muted p-3">
                <dd className="font-heading text-xl font-semibold">{v}</dd>
                <dt className="text-xs text-muted-foreground">{k}</dt>
              </div>
            ))}
          </dl>
          {rooms.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-medium">
                <span>Room measurements</span>
                <span className="text-muted-foreground">
                  {measuredRooms}/{rooms.length}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="h-full rounded-full bg-emerald-deep transition-all" style={{ width: `${progress}%` }} />
              </div>
              {incomplete.length > 0 ? (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {incomplete.length} room{incomplete.length > 1 ? 's' : ''} mein length aur width add karein.
                </p>
              ) : (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-emerald-deep">
                  <CheckCircle2 className="size-3.5" /> All rooms measured.
                </p>
              )}
            </div>
          )}
          {rooms.length > 0 && (
            <ul className="mt-4 max-h-48 divide-y divide-border overflow-y-auto text-sm">
              {rooms.map((r) => {
                const measured = parseFloat(r.length) > 0 && parseFloat(r.width) > 0
                return (
                  <li key={r.id} className="flex justify-between gap-2 py-2">
                    <span className="truncate">
                      {r.name}
                      {!measured && <span className="ml-1 text-xs text-amber-600">· naap baaki</span>}
                    </span>
                    <span className="shrink-0 text-muted-foreground">{measured ? `${area(r).toFixed(1)} m²` : '—'}</span>
                  </li>
                )
              })}
            </ul>
          )}
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            All figures are entered or captured by you and are approximate. Our team confirms details before any quotation.
          </p>
          <div className="mt-4 grid gap-3">
            <div>
              <label htmlFor="cust-statement" className="mb-1 block text-sm font-medium">Statement / current problem</label>
              <textarea id="cust-statement" rows={2} value={statement} onChange={(e) => setStatement(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="Aapko kis safai ki zaroorat hai?" />
            </div>
            <div>
              <label htmlFor="cust-demands" className="mb-1 block text-sm font-medium">Demands / requirements</label>
              <textarea id="cust-demands" rows={2} value={demands} onChange={(e) => setDemands(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="Frequency, timing, budget, special requests…" />
            </div>
            <div>
              <label htmlFor="cust-name" className="mb-1 block text-sm font-medium">Aapka naam</label>
              <input id="cust-name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} autoComplete="name" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="cust-phone" className="mb-1 block text-sm font-medium">Phone number</label>
              <input id="cust-phone" type="tel" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} autoComplete="tel" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="cust-email" className="mb-1 block text-sm font-medium">Email / Gmail (optional)</label>
              <input id="cust-email" type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} autoComplete="email" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <label className="flex items-start gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
              Main Putzen ko apni report aur details bhejne ki ijazat deta/deti hoon.
            </label>
          </div>
          <button
            disabled={(!rooms.length && !problems.length) || busy}
            onClick={pdf}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-emerald-deep disabled:opacity-50"
          >
            <FileDown className="size-4" /> {busy ? 'Preparing PDF…' : 'Generate My Cleaning Report'}
          </button>
          <button
            disabled={(!rooms.length && !problems.length) || sending}
            onClick={sendToPutzen}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-[#1763e6] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0a2a66] disabled:opacity-50"
          >
            <MessageCircle className="size-4" /> {sending ? 'Taiyaar ho raha hai…' : `PDF Putzen (${site.agentPhone}) ko bhejein`}
          </button>
          {status && <p role="status" className="mt-3 rounded-md bg-muted p-3 text-xs leading-relaxed text-foreground">{status}</p>}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <a
              aria-disabled={!rooms.length && !statement && !demands}
              href={rooms.length || statement || demands ? `mailto:${encodeURIComponent(customer.email)}?subject=${encodeURIComponent('Putzen cleaning report')}&body=${encodeURIComponent(summaryText())}` : undefined}
              className={cn('flex items-center justify-center gap-1.5 rounded-md border border-input px-3 py-2 text-sm font-medium', !rooms.length && !statement && !demands && 'pointer-events-none opacity-50')}
            >
              <Mail className="size-4" /> Email
            </a>
            <a
              aria-disabled={!rooms.length}
              target="_blank"
              rel="noreferrer"
              href={rooms.length ? `https://wa.me/?text=${encodeURIComponent(summaryText())}` : undefined}
              className={cn('flex items-center justify-center gap-1.5 rounded-md border border-input px-3 py-2 text-sm font-medium', !rooms.length && 'pointer-events-none opacity-50')}
            >
              <MessageCircle className="size-4" /> WhatsApp
            </a>
          </div>
          <Link href="/book" className="mt-4 block text-center text-sm font-semibold text-emerald-deep underline underline-offset-4">
            Discuss this with our team
          </Link>
        </div>
      </aside>
    </div>
  )
}

function Input({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  const id = `f-${label.replace(/\W+/g, '-')}`
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={id} type={type} inputMode={type === 'number' ? 'decimal' : undefined} min={type === 'number' ? 0 : undefined} value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
    </div>
  )
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  const id = `f-${label.replace(/\W+/g, '-')}`
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  )
}
