'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, MessageCircle, Mic, MicOff, Phone, Send, X } from 'lucide-react'
import { site } from '@/lib/site'
import { quick, localAnswer, type Msg } from '@/lib/local-answer'
import { askAgent, type Turn } from '@/lib/agent-client'
import { useVoice } from '@/lib/use-voice'
import { VoiceBars } from './voice-bars'

export function Concierge() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const openRef = useRef(open)
  openRef.current = open
  const [text, setText] = useState('')
  const [thinking, setThinking] = useState(false)
  const [voiceMode, setVoiceMode] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: 'bot', text: 'Namaste! Main Putzen ka assistant hoon. Mic dabakar Hinglish mein bolein, ya type karein.' },
  ])
  const end = useRef<HTMLDivElement>(null)
  const voiceModeRef = useRef(false)
  voiceModeRef.current = voiceMode
  const msgsRef = useRef(msgs)
  msgsRef.current = msgs
  const sendRef = useRef<(v: string, spoken?: boolean) => void>(() => {})

  const voice = useVoice((t) => sendRef.current(t, true))
  const { listening, speaking, supported, error, level, setError, listen, speak, stop } = voice
  const thinkingRef = useRef(false)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [msgs, open, thinking])

  // Permission and service errors arrive asynchronously, so leave voice mode
  // instead of leaving the button stuck on "Baat band karein".
  useEffect(() => {
    if (error && voiceMode) {
      setVoiceMode(false)
      voiceModeRef.current = false
    }
  }, [error, voiceMode])

  sendRef.current = async (value: string) => {
    const v = value.trim()
    if (!v || thinkingRef.current) return
    thinkingRef.current = true
    setText('')
    const history: Turn[] = [
      ...msgsRef.current.slice(1).map((m) => ({ role: m.from === 'user' ? ('user' as const) : ('assistant' as const), content: m.text })),
      { role: 'user', content: v },
    ]
    setMsgs((m) => [...m, { from: 'user', text: v }])
    setThinking(true)
    try {
      const reply = await askAgent('sales', history)
      if (!openRef.current) return
      // The link action always comes from the catalogue matcher so buttons stay accurate.
      const action = reply.action ?? localAnswer(v).action
      setMsgs((m) => [...m, { from: 'bot', text: reply.text, action }])
      speak(reply.text, () => {
        if (voiceModeRef.current && !listen()) {
          setVoiceMode(false)
          voiceModeRef.current = false
        }
      })
    } finally {
      thinkingRef.current = false
      setThinking(false)
    }
  }

  function toggleVoice() {
    if (voiceMode || listening || speaking) {
      setVoiceMode(false)
      voiceModeRef.current = false
      stop()
    } else {
      setError('')
      setVoiceMode(true)
      voiceModeRef.current = true
      if (!listen()) setVoiceMode(false)
    }
  }

  function go(href: string) {
    if (href.startsWith('http') || href.startsWith('tel:')) window.open(href, href.startsWith('tel:') ? '_self' : '_blank', 'noopener')
    else {
      router.push(href)
      setOpen(false)
    }
  }

  const active = listening || speaking

  return (
    <div className="fixed bottom-5 right-5 z-[60]">
      {open ? (
        <section
          aria-label="Putzen voice assistant"
          className={`fade-up flex h-[min(560px,calc(100dvh-6rem))] w-[min(390px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-xl border bg-card shadow-2xl transition-shadow ${active ? 'border-[#3b8bff] shadow-[0_0_40px_6px_rgba(59,139,255,0.45)]' : 'border-border'}`}
        >
          <header className="gloss relative flex items-center justify-between px-4 py-3 text-primary-foreground">
            <div className="relative z-10 flex items-center gap-2.5">
              <VoiceBars active={active} level={level} />
              <div>
                <p className="text-sm font-semibold">Putzen Voice Assistant</p>
                <p className="text-xs text-white/75">{listening ? 'Sun raha hoon…' : speaking ? 'Bol raha hoon…' : thinking ? 'Soch raha hoon…' : 'Hinglish mein baat karein'}</p>
              </div>
            </div>
            <button
              onClick={() => {
                setOpen(false)
                openRef.current = false
                setVoiceMode(false)
                voiceModeRef.current = false
                stop()
              }}
              aria-label="Close assistant"
              className="relative z-10 rounded p-1.5 hover:bg-white/10"
            >
              <X className="size-4" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.from === 'user' ? 'flex justify-end' : 'flex'}>
                <div className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${m.from === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                  {m.text}
                  {m.action && (
                    <button onClick={() => go(m.action!.href)} className="mt-2 block rounded-md bg-card px-3 py-1.5 text-xs font-semibold text-forest ring-1 ring-border hover:bg-secondary">
                      {m.action.label} →
                    </button>
                  )}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex">
                <div className="flex items-center gap-2 rounded-lg bg-muted px-3.5 py-2.5 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Soch raha hoon…
                </div>
              </div>
            )}
            {msgs.length === 1 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {quick.map((q) => (
                  <button key={q} onClick={() => sendRef.current(q)} className="rounded-full border border-border px-3 py-1.5 text-xs hover:bg-secondary">
                    {q}
                  </button>
                ))}
              </div>
            )}
            <div ref={end} />
          </div>

          <div className="border-t border-border p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <button
                onClick={toggleVoice}
                disabled={!supported}
                aria-pressed={voiceMode}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${voiceMode || active ? 'agent-glow bg-[#1763e6] text-white' : 'bg-secondary text-forest hover:bg-secondary/70'} disabled:opacity-50`}
              >
                {voiceMode ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                {voiceMode ? 'Baat band karein' : 'Voice par baat karein'}
              </button>
              <a href={site.agentPhoneHref} className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-deep hover:underline">
                <Phone className="size-3.5" /> {site.agentPhone}
              </a>
            </div>
            {!supported && <p className="mb-2 text-xs text-muted-foreground">Is browser mein voice support nahi hai. Chrome ya Edge try karein, ya type karein.</p>}
            {error && (
              <p role="alert" className="mb-2 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendRef.current(text)
              }}
              className="flex gap-2"
            >
              <label htmlFor="concierge-input" className="sr-only">Message</label>
              <input id="concierge-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Product ya service ke baare mein poochein…" className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm" />
              <button aria-label="Send" disabled={thinking} className="rounded-md bg-primary px-3 text-primary-foreground hover:bg-emerald-deep disabled:opacity-60">
                <Send className="size-4" />
              </button>
            </form>
          </div>
        </section>
      ) : (
        <button
          onClick={() => {
            setOpen(true)
            setError('')
          }}
          aria-label="Open Putzen voice assistant"
          className="fade-up flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition-colors hover:bg-emerald-deep"
        >
          <MessageCircle className="size-5" />
          <span className="hidden sm:inline">Ask Putzen</span>
        </button>
      )}
    </div>
  )
}

