# Putzen Cleantech

Marketing site, catalogue and SpaceScan planning tool for Putzen Cleantech (Lucknow).
Built with Next.js 16 (App Router), Tailwind CSS and the Vercel AI SDK.

## Run locally

```bash
npm install --legacy-peer-deps
cp .env.example .env.local   # optional, but needed for AI + premium voice
npm run dev
```

Open <http://localhost:3000>.

The site works without any keys:

- The assistant answers from a built-in catalogue matcher (`lib/local-answer.ts`).
- Voice input uses the browser's SpeechRecognition API.
- Voice output uses the browser's speech synthesis.

## Better voice and AI (optional)

Add these to `.env.local` and restart the dev server:

| Variable | What it enables |
| --- | --- |
| `SARVAM_API_KEY` | Natural Hinglish text-to-speech (Bulbul v4 Flash) and server speech-to-text (Saaras v4 codemix). |
| `AI_GATEWAY_API_KEY` | Real AI replies from `/api/agent`. On Vercel, OIDC can authenticate instead. |
| `AGENT_MODEL` | Override the default gateway model. |

Voice pipeline:

1. The browser records/recognises speech where possible (fastest).
2. If browser recognition is unavailable or blocked, audio goes to `/api/stt`.
3. Replies go to `/api/tts`; Roman Hinglish is transliterated to Devanagari first so the Hindi speaker pronounces it naturally.
4. If Sarvam is not configured or fails, the browser voice is used as a fallback.

## Lead email and SpaceScan PDF

To email new enquiries and the SpaceScan PDF to the team, configure these on Vercel (or in `.env.local`):

| Variable | Value |
| --- | --- |
| `RESEND_API_KEY` | API key from Resend. |
| `RESEND_FROM_EMAIL` | Sender address on a domain verified in Resend, e.g. `Putzen Cleantech <reports@example.com>`. |
| `LEAD_NOTIFICATION_EMAIL` | Team inbox that should receive leads. Defaults to `putzencleantech@gmail.com` (or `NEXT_PUBLIC_PUTZEN_EMAIL` if set). |

Bookings, the welcome popup, product/service enquiries, and SpaceScan all use `/api/enquiry`. When configured, the email includes the booking fields, selected items, requirements/report, and SpaceScan PDF. SpaceScan PDFs must be under 4 MB. The customer's email is included and set as Reply-To when valid. The app does not save enquiries itself. `ENQUIRY_WEBHOOK_URL` can additionally forward lead JSON to a CRM or automation service.

Lead notifications can also go to the Putzen WhatsApp number through Meta WhatsApp Cloud API. Set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and `WHATSAPP_TO=919453909079`. For notifications outside WhatsApp's customer-service window, configure an approved template with one body placeholder using `WHATSAPP_LEAD_TEMPLATE_NAME` (and optionally `WHATSAPP_LEAD_TEMPLATE_LANG`). The public Call and WhatsApp links default to `+91 94539 09079`.

## Useful commands

```bash
npm run build        # production build
npx tsc --noEmit     # type check (the build skips types)
```

## Main pieces

- `components/concierge.tsx` — floating voice/text assistant.
- `components/spacescan.tsx` — room/floor planner, autosave and PDF report.
- `components/camera-measure.tsx` — photo-based approximate room measuring.
- `components/space-consultant.tsx` — SpaceScan conversation.
- `lib/use-voice.ts` — speech recognition + speech playback with fallbacks.
- `app/api/{agent,tts,stt}/route.ts` — server routes for AI, speech and transcription.
