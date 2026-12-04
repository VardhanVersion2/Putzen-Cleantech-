'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, Check, RefreshCw, RotateCcw, Undo2 } from 'lucide-react'

type Pt = { x: number; y: number }
type Step = 'ref' | 'length' | 'width'
type Size = { w: number; h: number }

const references = [
  { label: 'Standard door height — 2.1 m', m: 2.1 },
  { label: 'Standard door width — 0.9 m', m: 0.9 },
  { label: 'Floor tile (600 mm) — 0.6 m', m: 0.6 },
  { label: 'A4 paper, long side — 0.297 m', m: 0.297 },
  { label: 'A4 paper, short side — 0.21 m', m: 0.21 },
  { label: 'Custom length', m: 0 },
]

const steps: Step[] = ['ref', 'length', 'width']
const stepText: Record<Step, string> = {
  ref: 'Step 1: reference object ke dono sire tap ya drag karein',
  length: 'Step 2: room ki lambai (length) ke dono sire tap ya drag karein',
  width: 'Step 3: room ki chaudai (width) ke dono sire tap ya drag karein',
}
const stepLabel: Record<Step, string> = { ref: 'Reference', length: 'Length', width: 'Width' }
const colors: Record<Step, string> = { ref: '#f5a524', length: '#1763e6', width: '#12b981' }

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const nextStep = (s: Step): Step => (s === 'ref' ? 'length' : s === 'length' ? 'width' : 'width')

export function CameraMeasure({
  roomName,
  onApply,
}: {
  roomName: string
  onApply: (v: { length: number; width: number; photo: string }) => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const drag = useRef<{ step: Step; index: number } | null>(null)
  const advanceAfter = useRef<Step | null>(null)

  const [on, setOn] = useState(false)
  const [error, setError] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [imageSize, setImageSize] = useState<Size>({ w: 4, h: 3 })
  const [step, setStep] = useState<Step>('ref')
  const [pts, setPts] = useState<Record<Step, Pt[]>>({ ref: [], length: [], width: [] })
  const [refIdx, setRefIdx] = useState(0)
  const [custom, setCustom] = useState('1')
  const [applied, setApplied] = useState(false)

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    setOn(false)
  }, [])

  useEffect(() => stop, [stop])

  async function start() {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Is device par camera access available nahi hai. Neeche se photo upload karein.')
      return
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      })
      stream.current = s
      setOn(true)
      requestAnimationFrame(() => {
        if (video.current) {
          video.current.srcObject = s
          void video.current.play()
        }
      })
    } catch {
      setError('Camera permission nahi mili. Browser settings mein camera allow karein, ya neeche se photo upload karein.')
    }
  }

  function capture() {
    const v = video.current
    if (!v || !v.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    c.getContext('2d')?.drawImage(v, 0, 0)
    usePhoto(c.toDataURL('image/jpeg', 0.85), { w: v.videoWidth, h: v.videoHeight })
    stop()
  }

  function usePhoto(src: string, size?: Size) {
    setPhoto(src)
    if (size) setImageSize(size)
    resetMeasure()
  }

  function resetMeasure() {
    setPts({ ref: [], length: [], width: [] })
    setStep('ref')
    setApplied(false)
  }

  function clearStep(which: Step) {
    setPts((prev) => ({ ...prev, [which]: [] }))
    setStep(which)
    setApplied(false)
  }

  function undo() {
    for (const which of ['width', 'length', 'ref'] as Step[]) {
      if (pts[which].length) {
        setPts((prev) => ({ ...prev, [which]: prev[which].slice(0, -1) }))
        setStep(which)
        setApplied(false)
        return
      }
    }
  }

  function pointFrom(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    return {
      x: clamp((e.clientX - r.left) / r.width),
      y: clamp((e.clientY - r.top) / r.height),
    }
  }

  const aspect = imageSize.h / imageSize.w
  const dist = (a: Pt[]) => (a.length === 2 ? Math.hypot(a[0].x - a[1].x, (a[0].y - a[1].y) * aspect) : 0)

  function nearest(which: Step, p: Pt) {
    let bestIndex = -1
    let bestDistance = Infinity
    pts[which].forEach((q, index) => {
      const distance = Math.hypot(q.x - p.x, (q.y - p.y) * aspect)
      if (distance < bestDistance) {
        bestDistance = distance
        bestIndex = index
      }
    })
    return bestDistance < 0.07 ? bestIndex : -1
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!photo) return
    const p = pointFrom(e)
    const hit = nearest(step, p)
    advanceAfter.current = null

    if (hit >= 0) {
      drag.current = { step, index: hit }
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId)
      } catch {}
      return
    }
    if (pts[step].length >= 2) return

    const index = pts[step].length
    setPts((prev) => ({ ...prev, [step]: [...prev[step], p] }))
    drag.current = { step, index }
    setApplied(false)
    if (index === 1) advanceAfter.current = step
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {}
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return
    const { step: which, index } = drag.current
    const p = pointFrom(e)
    setApplied(false)
    setPts((prev) => {
      const arr = [...prev[which]]
      arr[index] = p
      return { ...prev, [which]: arr }
    })
  }

  function onPointerUp() {
    drag.current = null
    if (advanceAfter.current) {
      const which = advanceAfter.current
      advanceAfter.current = null
      setStep(nextStep(which))
    }
  }

  const refMeters = references[refIdx].m || parseFloat(custom) || 0
  const refPx = dist(pts.ref)
  const scale = refPx > 0 && refMeters > 0 ? refMeters / refPx : 0
  const length = scale ? dist(pts.length) * scale : 0
  const width = scale ? dist(pts.width) * scale : 0
  const area = length > 0 && width > 0 ? length * width : 0
  const done = pts.ref.length === 2 && pts.length.length === 2 && pts.width.length === 2
  const measurable = done && length > 0.05 && width > 0.05 && length < 200 && width < 200

  const fmt = (v: number) => (v > 0 ? `${v.toFixed(2)} m` : '—')

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <h2 className="text-base font-semibold">Scan a room, camera se</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Ek photo lein, kisi known object (jaise darwaza) ka naap daalein, phir room ki lambai aur chaudai mark karein. Ye
        approximate naap hai — photo ka angle aur distance accuracy badalte hain; final naap Putzen team site par confirm karti
        hai. Photo report PDF mein shamil hogi jab aap use banayenge ya team ko bhejenge.
      </p>

      {!photo && (
        <div className="mt-4">
          {on ? (
            <div className="relative overflow-hidden rounded-lg bg-black">
              <video ref={video} playsInline muted className="aspect-[4/3] w-full object-cover" />
              <div aria-hidden className="pointer-events-none absolute inset-6 rounded-lg border-2 border-dashed border-white/60" />
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={capture}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-forest shadow-lg"
                >
                  <Camera className="size-4" /> Photo lein
                </button>
                <button
                  type="button"
                  onClick={stop}
                  className="inline-flex items-center gap-2 rounded-full bg-black/60 px-4 py-2.5 text-sm text-white"
                >
                  <CameraOff className="size-4" /> Band
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={start}
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-emerald-deep"
              >
                <Camera className="size-4" /> Camera kholein
              </button>
              <label className="cursor-pointer text-sm font-medium text-emerald-deep underline underline-offset-4">
                ya photo upload karein
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (!f) return
                    const fr = new FileReader()
                    fr.onload = () => usePhoto(String(fr.result))
                    fr.readAsDataURL(f)
                  }}
                />
              </label>
            </div>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      )}

      {photo && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ref-obj" className="mb-1 block text-sm font-medium">
                Reference object
              </label>
              <select
                id="ref-obj"
                value={refIdx}
                onChange={(e) => {
                  setRefIdx(Number(e.target.value))
                  setApplied(false)
                }}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {references.map((r, i) => (
                  <option key={r.label} value={i}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            {references[refIdx].m === 0 && (
              <div>
                <label htmlFor="ref-custom" className="mb-1 block text-sm font-medium">
                  Reference length (meters)
                </label>
                <input
                  id="ref-custom"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={custom}
                  onChange={(e) => {
                    setCustom(e.target.value)
                    setApplied(false)
                  }}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {steps.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s)}
                aria-pressed={step === s}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition-colors ${
                  step === s ? 'text-white ring-transparent' : 'bg-card text-foreground ring-border hover:bg-muted'
                }`}
                style={step === s ? { background: colors[s] } : undefined}
              >
                <span className="size-2 rounded-full" style={{ background: step === s ? '#fff' : colors[s] }} />
                {stepLabel[s]} ({pts[s].length}/2)
              </button>
            ))}
          </div>

          <p className="text-sm font-medium text-forest" aria-live="polite">
            {measurable ? 'Measurement ready — check karke apply karein.' : stepText[step]}
          </p>

          <div className="flex justify-center">
            <div
              ref={frame}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="relative w-full touch-none select-none overflow-hidden rounded-lg bg-black"
              role="img"
              aria-label="Captured room photo. Tap ya drag karke measurement points rakhein."
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo}
                alt=""
                draggable={false}
                onLoad={(e) => {
                  const el = e.currentTarget
                  if (el.naturalWidth && el.naturalHeight) setImageSize({ w: el.naturalWidth, h: el.naturalHeight })
                }}
                className="block h-auto w-full select-none"
              />
              <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                {steps.map((k) =>
                  pts[k].length === 2 ? (
                    <line
                      key={k}
                      x1={pts[k][0].x * 100}
                      y1={pts[k][0].y * 100}
                      x2={pts[k][1].x * 100}
                      y2={pts[k][1].y * 100}
                      stroke={colors[k]}
                      strokeWidth="0.8"
                      strokeDasharray={k === 'ref' ? '2 1.5' : undefined}
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : null,
                )}
              </svg>
              {steps.flatMap((k) =>
                pts[k].map((p, i) => (
                  <span
                    key={k + i}
                    className="pointer-events-none absolute flex size-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold text-white shadow"
                    style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, background: colors[k] }}
                  >
                    {i + 1}
                  </span>
                )),
              )}
              {(['length', 'width'] as Step[]).map((k) => {
                if (pts[k].length !== 2) return null
                const meters = k === 'length' ? length : width
                return (
                  <span
                    key={`${k}-label`}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-white"
                    style={{
                      left: `${((pts[k][0].x + pts[k][1].x) / 2) * 100}%`,
                      top: `${((pts[k][0].y + pts[k][1].y) / 2) * 100}%`,
                    }}
                  >
                    {meters > 0 ? `${meters.toFixed(2)} m` : '—'}
                  </span>
                )
              })}
            </div>
          </div>

          <dl className="grid grid-cols-4 gap-2 text-center sm:gap-3">
            {[
              ['Reference', fmt(refMeters), colors.ref],
              ['Length', fmt(length), colors.length],
              ['Width', fmt(width), colors.width],
              ['Area', area > 0 ? `${area.toFixed(1)} m²` : '—', '#0a2a66'],
            ].map(([k, v, c]) => (
              <div key={k} className="rounded-md bg-muted p-2.5">
                <dd className="font-heading text-base font-semibold" style={{ color: c }}>
                  {v}
                </dd>
                <dt className="text-[11px] text-muted-foreground">{k}</dt>
              </div>
            ))}
          </dl>

          {done && !measurable && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
              Naap bahut chhota ya bahut bada lag raha hai. Reference object ka naap check karein, ya points dobara lagayein.
            </p>
          )}

          <ul className="list-inside list-disc space-y-1 rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
            <li>Phone ko seedha rakhein; zyada tilt ya upar-neeche angle se naap badal jata hai.</li>
            <li>Reference object aur room ki line ek hi distance/plane par honi chahiye.</li>
            <li>Kisi bhi point ko drag karke adjust karein, ya undo se hataayein.</li>
          </ul>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!measurable}
              onClick={() => {
                onApply({ length: Number(length.toFixed(2)), width: Number(width.toFixed(2)), photo: photo ?? '' })
                setApplied(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-emerald-deep disabled:opacity-50"
            >
              {applied ? <Check className="size-4" /> : null}
              {applied ? 'Applied' : `${roomName} mein apply karein`}
            </button>
            <button
              type="button"
              onClick={() => {
                setPts((prev) => ({ ...prev, length: prev.width, width: prev.length }))
                setApplied(false)
              }}
              disabled={pts.length.length !== 2 || pts.width.length !== 2}
              className="inline-flex items-center gap-1.5 rounded-md border border-input px-4 py-2.5 text-sm font-medium disabled:opacity-50"
            >
              <RefreshCw className="size-4" /> Swap L / W
            </button>
            <button
              type="button"
              onClick={undo}
              disabled={!pts.ref.length && !pts.length.length && !pts.width.length}
              className="inline-flex items-center gap-1.5 rounded-md border border-input px-4 py-2.5 text-sm font-medium disabled:opacity-50"
            >
              <Undo2 className="size-4" /> Undo
            </button>
            <button
              type="button"
              onClick={() => clearStep(step)}
              disabled={!pts[step].length}
              className="inline-flex items-center gap-1.5 rounded-md border border-input px-4 py-2.5 text-sm font-medium disabled:opacity-50"
            >
              <RotateCcw className="size-4" /> Clear step
            </button>
            <button
              type="button"
              onClick={resetMeasure}
              className="rounded-md border border-input px-4 py-2.5 text-sm font-medium"
            >
              Reset all
            </button>
            <button
              type="button"
              onClick={() => {
                setPhoto(null)
                resetMeasure()
              }}
              className="rounded-md border border-input px-4 py-2.5 text-sm font-medium"
            >
              Nayi photo
            </button>
          </div>
          {applied && (
            <p className="text-sm text-emerald-deep">
              Naap room list mein save ho gaya. Neeche edit karke surface aur frequency add karein.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
