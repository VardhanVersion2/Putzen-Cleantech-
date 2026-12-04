import { localAnswer, type Msg } from './local-answer'
import { products, services } from '@/lib/data'

export type Mode = 'sales' | 'space' | 'summary'
export type Turn = { role: 'user' | 'assistant'; content: string }
export type AgentReply = { text: string; action?: Msg['action']; ai: boolean }

const REQUEST_TIMEOUT = 14000

// Asks the AI route first; if it is unreachable the built-in catalogue matcher
// answers, so the agent always responds even on a slow or offline connection.
export async function askAgent(mode: Mode, turns: Turn[]): Promise<AgentReply> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)
  try {
    const res = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, messages: turns }),
      signal: controller.signal,
    })
    if (res.ok) {
      const data = await res.json()
      if (typeof data.text === 'string' && data.text.trim()) {
        return { text: data.text.trim(), ai: true }
      }
    }
  } catch {
    // Fall through to the deterministic answer below.
  } finally {
    clearTimeout(timer)
  }

  if (mode === 'space') return { text: spaceFallback(turns), ai: false }
  if (mode === 'summary') return { text: summaryFallback(turns), ai: false }

  const last = turns[turns.length - 1]?.content ?? ''
  const local = localAnswer(last)
  return { text: local.text, action: local.action, ai: false }
}

/* -------------------------------------------------------------------------- */
/* SpaceScan consultant fallback                                              */
/* -------------------------------------------------------------------------- */

type SpaceFacts = {
  place: string
  problem: string
  rooms: string
  surface: string
  frequency: string
  size: string
}

const DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
}

// Browser speech recognition (hi-IN) and Sarvam codemix return Hindi words in
// Devanagari, while the matcher below works on English tokens. Mapping them
// before matching is what stops the consultant from asking the same question
// again and again after a perfectly clear voice answer.
const SPEECH_HINTS: [RegExp, string][] = [
  [/घर|घरों|मकान|फ्लैट|अपार्टमेंट|कोठी|बंगला/g, ' home house flat apartment '],
  [/ऑफिस|ओफिस|दफ्तर|दफ़्तर|कार्यालय/g, ' office daftar '],
  [/दुकान|दुकानें|शोरूम|स्टोर|किराना/g, ' shop dukaan store '],
  [/अस्पताल|अस्पतालों|क्लिनिक|वार्ड|दवाखाना/g, ' hospital clinic '],
  [/स्कूल|स्कूलों|कॉलेज|विद्यालय|कैंपस/g, ' school college '],
  [/गोदाम|गोदामों|फैक्ट्री|फ़ैक्ट्री|कारखाना|प्लांट/g, ' warehouse factory plant '],
  [/होटल|रेस्टोरेंट|रेस्टोरेन्ट|कैफे|कैफ़े|ढाबा|भोजनालय/g, ' hotel restaurant cafe dhaba '],
  [/रसोई|किचन|किचेन/g, ' kitchen '],
  [/बाथरूम|वॉशरूम|वाशरूम|शौचालय|टॉयलेट|टॉयलेट्स|स्नानघर/g, ' bathroom washroom toilet '],
  [/बेडरूम|शयनकक्ष|कमरा|कमरे|कमरों|रूम/g, ' room kamra kamre '],
  [/लॉबी|हॉल|गलियारा|बालकनी|छत|टेरेस|फ्लोर|फर्श|फ़र्श|जमीन/g, ' lobby hall balcony terrace floor '],
  [/दाग|दाग़|धब्बा|धब्बे|स्टेन/g, ' stain '],
  [/धूल|धूलि|मिट्टी|गंदगी|गंदा|गंदे/g, ' dust dirt '],
  [/बदबू|बदबूदार|गंध|स्मेल/g, ' smell '],
  [/ग्रीस|ग्रीज़|तेल|चिकनाई|चिमनी|हुड/g, ' grease oil chikna '],
  [/कूड़ा|कूड़े|कचरा|कचरे|डस्टबिन|बिन|रद्दी/g, ' garbage waste kachra dustbin '],
  [/नाली|नालियां|सिंक|बेसिन/g, ' drain sink '],
  [/सफाई|सफ़ाई|साफ|सफ़ा|क्लीनिंग/g, ' cleaning '],
  [/पॉलिश|पोलिश|चमक|चमकाना/g, ' polish shine '],
  [/स्केल|चूना|सफेद दाग|हार्ड वाटर/g, ' hard water scale '],
  [/टाइल|टाइल्स|विट्रिफाइड/g, ' tile '],
  [/मार्बल|संगमरमर|ग्रेनाइट/g, ' marble granite '],
  [/सीमेंट|कंक्रीट|कच्चा/g, ' cement concrete '],
  [/कालीन|कारपेट|रग/g, ' carpet rug '],
  [/लकड़ी|लकड़ी का|वुड|वुडन|लैमिनेट/g, ' wood laminate '],
  [/कांच|ग्लास|खिड़की|खिड़कियां|फसाड/g, ' glass window facade '],
  [/स्टील|स्टेनलेस|धातु/g, ' steel metal stainless '],
  [/रोज|रोज़|प्रतिदिन|हर दिन/g, ' daily '],
  [/हफ्ते|हफ़्ते|हफ्ता|सप्ताह|साप्ताहिक/g, ' weekly '],
  [/महीने|महीना|मासिक|हर महीने/g, ' monthly '],
  [/एक बार|वन टाइम|सिर्फ एक बार/g, ' one time '],
  [/वर्ग फीट|वर्गफीट|स्क्वायर फीट/g, ' square feet '],
  [/वर्ग मीटर|वर्गमीटर|स्क्वायर मीटर/g, ' square meter '],
  [/फीट|फुट/g, ' feet '],
  [/मीटर|मीटर्स/g, ' meter '],
  [/एक/g, ' 1 '],
  [/दो/g, ' 2 '],
  [/तीन/g, ' 3 '],
  [/चार/g, ' 4 '],
  [/पांच|पाँच/g, ' 5 '],
  [/छह|छः/g, ' 6 '],
  [/सात/g, ' 7 '],
  [/आठ/g, ' 8 '],
  [/नौ/g, ' 9 '],
  [/दस/g, ' 10 '],
]

// Roman Hinglish numbers only in front of a room/area noun, so "do you have"
// is never rewritten while "do kamre" becomes "2 kamre".
const ROOM_NUMBER = /\b(ek|do|teen|tin|char|chaar|panch|paanch|chhe|chhah|che|saat|sat|aath|ath|nau|das)\s+(rooms?|kamre?|kamra|bedrooms?|washrooms?|toilets?|bathrooms?|kitchens?|floors?)\b/g
const WORD_TO_DIGIT: Record<string, string> = {
  ek: '1', do: '2', teen: '3', tin: '3', char: '4', chaar: '4',
  panch: '5', paanch: '5', chhe: '6', chhah: '6', che: '6',
  saat: '7', sat: '7', aath: '8', ath: '8', nau: '9', das: '10',
}

function normalize(input: string) {
  let text = input.toLowerCase().replace(/[०-९]/g, (d) => DIGITS[d] ?? d)
  for (const [re, en] of SPEECH_HINTS) text = text.replace(re, en)
  text = text.replace(ROOM_NUMBER, (_m, n: string, noun: string) => `${WORD_TO_DIGIT[n] ?? n} ${noun}`)
  return text.replace(/\s+/g, ' ').trim()
}

const placeRules: [RegExp, string][] = [
  [/hospital|clinic|ward|nursing|healthcare|aspatal|asptal|haspatal|dawak?hana/, 'hospital'],
  [/school|college|classroom|institute|campus|skool|vidyalaya/, 'school'],
  [/restaurant|restorent|hotel|cafe|canteen|dhaba|food|bhojanalaya/, 'restaurant'],
  [/warehouse|godown|gudam|godam|factory|industrial|plant|karkhana/, 'warehouse'],
  [/showroom|shop|dukaan|dukan|store|retail|boutique|kirana/, 'shop'],
  [/office|ofis|aafis|daftar|corporate|co-?working|coworking/, 'office'],
  [/ghar|home|flat|house|apartment|residential|makaan|makan|kothi|villa|bangla|duplex/, 'home'],
]

const surfaceRules: [RegExp, string][] = [
  [/marble|granite|sangmarmar|sangemarmar/, 'marble or granite'],
  [/tile|tiles|vitrified/, 'tile'],
  [/cement|concrete|rough|siment/, 'cement'],
  [/carpet|rug|kaleen/, 'carpet'],
  [/wood|laminate|parquet|lakdi|lakhdi/, 'wood'],
  [/glass|window|facade|kanch/, 'glass'],
  [/steel|metal|stainless/, 'stainless steel'],
]

const problemRules: [RegExp, string][] = [
  [/grease|oil|chikna|chikanai|hood|chimney/, 'grease on kitchen surfaces'],
  [/hard water|hardwater|scale|scaling|chuna|white mark/, 'hard-water marks'],
  [/smell|odor|odour|badbu|badboo|gandh|stink/, 'washroom smell'],
  [/dust|dhool|mitti|sand|dirt|gandagi/, 'dust'],
  [/stain|daag|dhabba|spot|mark/, 'stains'],
  [/garbage|waste|kooda|kuda|kachra|bin|trash|raddi/, 'waste handling'],
  [/washroom|toilet|bathroom|latrine|shauchalay/, 'washroom cleaning'],
  [/floor|farsh|polish|chamak|shine/, 'floor cleaning'],
  [/glass|window|facade|kanch/, 'glass and facade cleaning'],
  [/drain|sink|basin|nali/, 'drain and sink cleaning'],
  // General request ("ghar ki safai karni hai") should still move the
  // conversation forward instead of asking what the problem is again.
  [/safai|cleaning|saaf|clean/, 'general cleaning'],
]

function detect(text: string, rules: [RegExp, string][]) {
  return rules.find(([re]) => re.test(text))?.[1] ?? ''
}

function spaceFacts(turns: Turn[]): SpaceFacts {
  const text = turns
    .filter((t) => t.role === 'user')
    .map((t) => normalize(t.content))
    .join(' ')
  const roomMatch =
    text.match(/\b(\d+)\s*(bhk|rooms?|kamre?|kamra|bedrooms?|washrooms?|toilets?|bathrooms?|kitchens?|floors?|halls?)\b/) ??
    text.match(/\b(\d+)\s*बी\s*एच\s*के\b/)
  return {
    place: detect(text, placeRules),
    problem: detect(text, problemRules),
    rooms:
      roomMatch?.[1]
        ? `${roomMatch[1]} ${roomMatch[2] ?? 'BHK'}`
        : /bedroom|kitchen|bathroom|washroom|toilet|lobby|hall|balcony|terrace|floor|room|kamra|kamre/.test(text)
          ? 'mentioned'
          : '',
    surface: detect(text, surfaceRules),
    frequency: /daily|roz|every ?day|each day|har din/.test(text)
      ? 'daily'
      : /weekly|hafte|hafte|week|saptah/.test(text)
        ? 'weekly'
        : /monthly|mahine|mahina|month|masik/.test(text)
          ? 'monthly'
          : /one ?time|once|ek baar|single|one off/.test(text)
            ? 'one-time'
            : '',
    size: /\d+\s*((sq\.?\s*)?(ft|feet|foot)|(sq\.?\s*)?(m|meter|metre)s?|sqft|sqm|square|m2|m²)/.test(text)
      ? 'mentioned'
      : '',
  }
}

function recommendation(facts: SpaceFacts) {
  const name = (query: string) => products.find((p) => p.name.toLowerCase().includes(query))?.name
  const items: string[] = []

  if (/grease/.test(facts.problem)) {
    items.push(name('Ecoworld Liquid Dishwash') ?? 'a degreasing cleaner')
    const hood = services.find((s) => s.name === 'Kitchen Hood Cleaning Services')
    if (hood) items.push(hood.name)
  } else if (/washroom|smell/.test(facts.problem)) {
    items.push(name('Stan Fresh Liquid Toilet Cleaner') ?? 'a toilet cleaner')
    if (!items.some((i) => /bathroom/i.test(i))) items.push(name('Tasky Bathroom Cleaner') ?? 'a bathroom cleaner')
  } else if (/hard-water/.test(facts.problem)) {
    items.push(name('Toilet Cleaner') ?? 'a hard-water cleaner')
  } else if (/glass|facade/.test(facts.problem)) {
    items.push(name('Glass Cleaner') ?? 'a glass cleaner')
    const facade = services.find((s) => s.name === 'Facade Cleaning Services')
    if (facade) items.push(facade.name)
  } else if (/dust|stain/.test(facts.problem)) {
    items.push(name('Microfiber Cloths') ?? 'microfiber cloths')
    items.push(name('Multipurpose Liquid Floor Cleaner') ?? 'a floor cleaner')
  } else if (/waste/.test(facts.problem)) {
    items.push(name('Biodegradable Garbage Bags') ?? 'garbage bags')
    items.push(name('Plastic Waste Bin') ?? 'waste bins')
  }

  if (facts.place === 'hospital') {
    const svc = services.find((s) => s.name === 'Hospital Housekeeping Manpower Services')
    if (svc) items.push(svc.name)
    items.push(name('Bio Medical Dustbin') ?? 'bio-medical bins')
  } else if (facts.place === 'office' || facts.place === 'shop') {
    const svc = services.find((s) => s.name === 'Commercial Cleaning Services')
    if (svc) items.push(svc.name)
  } else if (facts.surface === 'marble or granite' || facts.surface === 'tile') {
    items.push(name('Perfumed Liquid Floor Cleaner') ?? 'a floor cleaner')
  }

  if (!items.length) {
    const svc = services.find((s) => s.name === 'Housekeeping Service')
    items.push(svc?.name ?? 'Housekeeping Service')
    items.push(name('Microfiber Cloths') ?? 'microfiber cloths')
  }

  return Array.from(new Set(items)).slice(0, 3).join(', ')
}

type SpaceStage = {
  key: keyof SpaceFacts
  question: (facts: SpaceFacts) => string
  rephrase: string
  marker: RegExp
}

// Each question is asked at most twice. If the answer still does not contain
// the fact (noisy mic, unrelated reply) that stage is skipped instead of being
// repeated forever, which is what made the voice consultant sound stuck.
const spaceStages: SpaceStage[] = [
  {
    key: 'place',
    question: () =>
      'Namaste! Main SpaceScan consultant hoon. Pehle batayein ye kaunsi jagah hai: ghar, office, dukaan, hospital, school ya warehouse?',
    rephrase: 'Space ka type bata dijiye — jaise ghar, flat, office, dukaan ya hospital?',
    marker: /kaunsi jagah|space ka type/i,
  },
  {
    key: 'problem',
    question: (facts) =>
      `${facts.place || 'Space'} ke liye theek hai. Sabse badi dikkat kya hai: daag, dust, grease, washroom smell, hard water ya waste?`,
    rephrase: 'Aapko sabse zyada kya clean karwana hai — floor, kitchen, washroom, glass ya poora space?',
    marker: /sabse badi dikkat|dikkat kya hai|problem kya hai/i,
  },
  {
    key: 'rooms',
    question: () =>
      'Kaunse rooms ya areas sabse zyada attention maang rahe hain? Jaise kitchen, washroom, lobby ya bedrooms.',
    rephrase: 'Kitchen, washroom, bedroom ya lobby — koi ek ya zyada area bata dijiye.',
    marker: /kaunse rooms|rooms ya areas|kaunse area/i,
  },
  {
    key: 'surface',
    question: () => 'Floor aur main surfaces kaunse hain: tile, marble, cement, carpet, wood ya glass?',
    rephrase: 'Zameen tile, marble, cement, carpet ya wood — kya hai?',
    marker: /surfaces kaunse|floor aur main surfaces|surface kya/i,
  },
  {
    key: 'frequency',
    question: () => 'Cleaning kitni baar karwani hai: daily, weekly, monthly ya ek baar?',
    rephrase: 'Roz, hafte mein, mahine mein ya sirf ek baar?',
    marker: /kitni baar|frequency/i,
  },
]

function askedCount(turns: Turn[], marker: RegExp) {
  return turns.filter((t) => t.role === 'assistant' && marker.test(t.content)).length
}

function spaceFallback(turns: Turn[]): string {
  const facts = spaceFacts(turns)
  const userTurns = turns.filter((t) => t.role === 'user').length

  if (!userTurns) {
    return 'Namaste! Main SpaceScan consultant hoon. Batayein aapko kis jagah ke liye cleaning chahiye?'
  }

  for (const stage of spaceStages) {
    if (facts[stage.key]) continue
    const asked = askedCount(turns, stage.marker)
    if (asked === 0) return stage.question(facts)
    if (asked === 1) return stage.rephrase
    // Two unanswered attempts are enough; move on so the chat never loops.
  }

  const rec = recommendation(facts)
  const sizeLine = facts.size ? '' : ' Exact area camera measure tool se add kar sakte hain.'
  return `Shukriya! Aapke ${facts.place || 'space'} ke liye main ${rec} suggest karunga.${sizeLine} Ab report generate karke Putzen team ko bhej dein, wo scope aur quotation confirm karegi.`
}

/* -------------------------------------------------------------------------- */
/* Internal summary fallback                                                  */
/* -------------------------------------------------------------------------- */

function summaryFallback(turns: Turn[]): string {
  const content = turns.map((t) => t.content).join('\n')
  const facts = spaceFacts(turns)
  const lines: string[] = []
  const customerLines = content
    .split('\n')
    .filter((line) => /^customer\s*:/i.test(line))
    .map((line) => line.replace(/^customer\s*:\s*/i, '').trim())
    .filter(Boolean)

  lines.push(`Customer problem: ${customerLines.slice(0, 3).join(' ') || 'Not described.'}`)
  lines.push(`Space type: ${facts.place || 'Not specified.'}`)
  lines.push(`Rooms and surfaces: ${[facts.rooms, facts.surface].filter(Boolean).join(', ') || 'See room list.'}`)
  lines.push(`Frequency: ${facts.frequency || 'Not specified.'}`)
  lines.push(`Suggested products/services: ${facts.problem ? recommendation(facts) : 'To be discussed with the customer.'}`)
  lines.push('Open questions: Confirm exact area, access and preferred visit time.')
  return lines.join('\n')
}
