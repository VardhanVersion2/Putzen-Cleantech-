'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, Mic, MicOff, Send, Sparkles } from 'lucide-react'
import { askAgent, type Turn } from '@/lib/agent-client'
import { useVoice } from '@/lib/use-voice'
import { VoiceBars } from './voice-bars'

const opener: Turn = {
  role: 'assistant',
  content: 'Namaste! Main aapka SpaceScan consultant hoon. Apni dikkat batayein: kaunsi jagah hai, kya gandagi ya problem hai? Aap bol bhi sakte hain.',
}

export function SpaceConsultant({ chat, setChat }: { chat: Turn[]; setChat: (t: Turn[]) => void }) {
  const [text, setText] = useState('')
  const [thinking, setThinking] = useState(false)
  const [voiceMode, setVoiceMode] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const chatRef = useRef(chat)
  chatRef.current = chat
  const modeRef = useRef(false)
  modeRef.current = voiceMode
  const sendRef = useRef<(v: string, spoken?: boolean) => void>(() => {})

  const voice = useVoice((t) => sendRef.current(t, true))
  const { listening, speaking, supported, error, level, setError, listen, speak, stop } = voice
  const thinkingRef = useRef(false)
  const turns = chat.length ? chat : [opener]

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' })
  }, [chat, thinking])

  // Permission and service errors arrive asynchronously, so leave voice mode
  // instead of leaving the button stuck on "Baat band karein".
  useEffect(() => {
    if (error && voiceMode) {
      setVoiceMode(false)
      modeRef.current = false
    }
  }, [error, voiceMode])

  sendRef.current = async (value: string, spoken = false) => {
    const v = value.trim()
    if (!v || thinkingRef.current) return
    thinkingRef.current = true
    setText('')
    const base = chatRef.current.length ? chatRef.current : [opener]
    const next: Turn[] = [...base, { role: 'user', content: v }]
    setChat(next)
    setThinking(true)
    try {
      const reply = await askAgent('space', next.slice(1))
      setChat([...next, { role: 'assistant', content: reply.text }])
      if (spoken || modeRef.current) {
        speak(reply.text, () => {
          if (modeRef.current && !listen()) {
            setVoiceMode(false)
            modeRef.current = false
          }
        })
      }
    } finally {
      thinkingRef.current = false
      setThinking(false)
    }
  }

  function toggle() {
    if (voiceMode || listening || speaking) {
      setVoiceMode(false)
      modeRef.current = false
      stop()
    } else {
      setError('')
      setVoiceMode(true)
      modeRef.current = true
      if (!listen()) setVoiceMode(false)
    }
  }

  const active = listening || speaking

  return (
    <section
      aria-label="AI space consultant"
      className={`rounded-lg border bg-card p-5 transition-shadow ${active ? 'border-[#3b8bff] shadow-[0_0_34px_4px_rgba(59,139,255,0.4)]' : 'border-border'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-emerald-deep" aria-hidden />
          <h2 className="text-base font-semibold">AI Space Consultant</h2>
          <VoiceBars active={active} level={level} className="text-emerald-deep" />
        </div>
        <button
          onClick={toggle}
          disabled={!supported}
          aria-pressed={voiceMode}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${voiceMode || active ? 'agent-glow bg-[#1763e6] text-white' : 'bg-secondary text-forest hover:bg-secondary/70'} disabled:opacity-50`}
        >
          {voiceMode ? <MicOff className="size-4" /> : <Mic className="size-4" />}
          {voiceMode ? 'Baat band karein' : 'Bol kar batayein'}
        </button>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Apni dikkat, kamron aur surface ke baare mein batayein. Ye baatcheet aapke cleaning report mein judegi.
      </p>
      {!supported && (
        <p className="mt-2 text-xs text-muted-foreground">
          Is browser mein voice available nahi hai. Chrome ya Edge try karein, ya neeche type karein.
        </p>
      )}

      <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto rounded-md bg-muted/50 p-3" aria-live="polite">
        {turns.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
            <p className={`max-w-[88%] rounded-lg px-3.5 py-2 text-sm leading-relaxed ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-card ring-1 ring-border'}`}>{m.content}</p>
          </div>
        ))}
        {thinking && (
          <p className="inline-flex items-center gap-2 rounded-lg bg-card px-3.5 py-2 text-sm text-muted-foreground ring-1 ring-border">
            <Loader2 className="size-4 animate-spin" /> Soch raha hoon…
          </p>
        )}
        <div ref={end} />
      </div>

      {error && <p role="alert" className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          sendRef.current(text)
        }}
        className="mt-3 flex gap-2"
      >
        <label htmlFor="consult-input" className="sr-only">Apni dikkat likhein</label>
        <input
          id="consult-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Jaise: office ke washroom aur floor mein daag hain…"
          className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
        <button aria-label="Send" disabled={thinking} className="rounded-md bg-primary px-3 text-primary-foreground hover:bg-emerald-deep disabled:opacity-60">
          <Send className="size-4" />
        </button>
      </form>
    </section>
  )
}
