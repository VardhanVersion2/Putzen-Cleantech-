import { products, services, type Service } from '@/lib/data'
import { site } from '@/lib/site'

export type Msg = { from: 'bot' | 'user'; text: string; action?: { label: string; href: string } }

export const quick = [
  'Floor cleaner chahiye',
  'Facade cleaning service',
  'SpaceScan se naap karna hai',
  'Consultation book karein',
]

const STOP = new Set([
  'find', 'me', 'a', 'an', 'the', 'i', 'need', 'want', 'to', 'for', 'show', 'looking', 'do', 'you', 'have', 'any',
  'get', 'buy', 'some', 'of', 'and', 'please', 'with', 'chahiye', 'chaiye', 'mujhe', 'hai', 'hain', 'ka', 'ki', 'ke',
  'ko', 'kya', 'aap', 'hain', 'dikhao', 'batao', 'karna', 'karni', 'krna', 'ek', 'koi', 'kuch', 'wala', 'wali',
  'clean', 'cleaner', 'cleaners', 'cleaning', 'saaf', 'safai', 'kar', 'karo', 'karein', 'kaise', 'kaun', 'kaunsi',
  'price', 'cost', 'rate', 'kitna', 'kitne', 'which', 'best', 'good', 'your', 'our', 'is', 'are', 'can', 'will',
])

// Devanagari words that STT (codemix) commonly returns. Mapping them to English
// before matching keeps the offline fallback useful even when the AI route is down.
const DEVANAGARI_HINTS: [RegExp, string][] = [
  [/सफाई|सफ़ाई|साफ|सफ़ा/g, ' cleaning '],
  [/गंदगी|गंदा|धूल|धूलि/g, ' dust dirt '],
  [/दाग|दाग़|धब्बा|धब्बे|स्टेन/g, ' stain '],
  [/फर्श|फ्लोर|जमीन/g, ' floor '],
  [/पोछा|मॉप|मोप/g, ' mop '],
  [/कपड़ा|कपड़े|कपड़ों|माइक्रोफाइबर/g, ' cloth microfiber '],
  [/डस्टबिन|कूड़ेदान|कूड़ा|कचरा|बिन/g, ' dustbin garbage '],
  [/थैली|बैग|कचरा थैली/g, ' bag '],
  [/ब्रश|ब्रशेस/g, ' brush '],
  [/टॉयलेट|शौचालय|बाथरूम|वॉशरूम/g, ' toilet bathroom washroom '],
  [/रसोई|किचन/g, ' kitchen '],
  [/दफ्तर|ऑफिस|कार्यालय/g, ' office '],
  [/दुकान|शोरूम/g, ' shop showroom '],
  [/अस्पताल|क्लिनिक|वार्ड/g, ' hospital clinic '],
  [/स्कूल|कॉलेज|विद्यालय/g, ' school college '],
  [/गोदाम|फैक्ट्री|कारखाना/g, ' warehouse factory '],
  [/कमरा|कमरे|रूम/g, ' room '],
  [/कीमत|दाम|रेट|मूल्य/g, ' price '],
  [/नाप|माप|स्कैन|मापना/g, ' measure scan '],
  [/बुक|अपॉइंटमेंट|मीटिंग/g, ' book appointment '],
  [/फोन|नंबर|संपर्क|बात/g, ' phone contact talk '],
  [/सर्विस|सेवा/g, ' service '],
  [/प्रोडक्ट|उत्पाद|सामान/g, ' product '],
  [/मार्बल|संगमरमर/g, ' marble '],
  [/टाइल|टाइल्स/g, ' tile '],
  [/कालीन|कारपेट/g, ' carpet '],
  [/लकड़ी|वुड/g, ' wood '],
  [/कांच|ग्लास/g, ' glass '],
  [/स्टील|स्टेनलेस/g, ' steel '],
  [/ग्रीस|तेल|चिकनाई/g, ' grease oil '],
  [/बदबू|गंध/g, ' smell '],
  [/हफ्ते|साप्ताहिक/g, ' weekly '],
  [/रोज|प्रतिदिन/g, ' daily '],
  [/महीने|मासिक/g, ' monthly '],
]

const SERVICE_HINTS: [RegExp, string][] = [
  [/facade|glass|exterior|acp|building.*clean/, 'Facade Cleaning Services'],
  [/kitchen|hood|chimney|grease|restaurant/, 'Kitchen Hood Cleaning Services'],
  [/hospital|clinic|ward|medical|healthcare/, 'Hospital Housekeeping Manpower Services'],
  [/school|college|institution|campus/, 'Commercial institution Cleaning Services'],
  [/factory|industrial|warehouse|godown|plant/, 'Industrial Housekeeping Services'],
  [/facility|multi.?site|integrated/, 'Facility Management Services'],
  [/housekeep|daily upkeep|staff/, 'Housekeeping Service'],
  [/commercial|office|showroom|mall|retail/, 'Commercial Cleaning Services'],
]

function normalize(input: string) {
  let q = input.toLowerCase()
  for (const [re, en] of DEVANAGARI_HINTS) q = q.replace(re, en)
  return q
}

function tokens(q: string) {
  return q
    .replace(/[^a-z0-9\u0900-\u097F ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
}

function findService(q: string): Service | undefined {
  const direct = SERVICE_HINTS.find(([re]) => re.test(q))?.[1]
  if (direct) return services.find((s) => s.name === direct)

  // Fall back to the best word-overlap match instead of returning the first
  // service in the list (which used to hijack every unmatched question).
  const words = q
    .replace(/[^a-z ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3)

  let best: { service: Service; score: number } | null = null
  for (const s of services) {
    const name = s.name.toLowerCase()
    let score = 0
    for (const word of words) {
      const stem = word.replace(/s$/, '')
      if (stem.length > 3 && name.includes(stem)) score += stem.length
    }
    if (score > 0 && (!best || score > best.score)) best = { service: s, score }
  }
  return best?.service
}

function scoreProduct(hay: string, words: string[]) {
  let score = 0
  for (const word of words) {
    const stem = word.replace(/s$/, '')
    if (stem.length < 3) continue
    if (hay.includes(stem)) score += stem.length >= 5 ? 3 : 2
  }
  return score
}

function findProducts(words: string[]) {
  const ranked = products
    .map((p) => {
      const hay = `${p.name} ${p.category}`.toLowerCase()
      return { p, score: scoreProduct(hay, words) }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name))
  return ranked.slice(0, 3).map((x) => x.p)
}

const CATEGORY_HINTS: [RegExp, string][] = [
  [/garbage bag|trash bag|kooda|kachra.*bag|bag.*kachra/, 'Garbage Bags'],
  [/dustbin|waste bin|bin\b|kooda|kachra/, 'Dustbins & Waste Bins'],
  [/bio.?medical|hospital.*bin/, 'Bio Medical Waste Bins'],
  [/mop|wringer|trolley|bucket/, 'Trolleys & Wringers'],
  [/microfiber|cloth|duster|wiper/, 'Cloths & Dusters'],
  [/toilet cleaner|bathroom cleaner|glass cleaner|chemical|acid|phenyl/, 'Cleaning Chemicals'],
  [/floor cleaner|floor clean|phenyl|floor/, 'Floor Cleaners'],
  [/brush|broom/, 'Brushes'],
  [/freshener|room fresher|air freshener/, 'Room Fresheners'],
  [/vacuum|scrubber|machine|motor/, 'Machines & Spares'],
  [/soap|dispenser|tissue|dryer/, 'Hospitality & Dispensers'],
]

export function localAnswer(input: string): Msg {
  const q = normalize(input).trim()
  const words = tokens(q)

  if (/^(namaste|namaskar|hello|hi|hey|hii|salaam|good morning|good evening)\b/.test(q) && words.length <= 2)
    return { from: 'bot', text: 'Namaste! Main Putzen ka assistant hoon. Products, services, SpaceScan ya consultation, aap kya jaanna chahenge?' }

  if (/whatsapp|human|insaan|person|talk|contact|phone|call|number|email|baat karni|team se/.test(q))
    return {
      from: 'bot',
      text: `Aap seedha hamari team se baat kar sakte hain. Voice agent ka number ${site.agentPhone} hai, ya contact page par enquiry bhej dein.`,
      action: { label: `Call ${site.agentPhone}`, href: site.agentPhoneHref },
    }

  if (/consult|book|appointment|meeting|call back|baat kar|schedule|slot/.test(q))
    return { from: 'bot', text: 'Zaroor. Free 20 minute ki consultation hai. Main aapko booking page par le chalta hoon.', action: { label: 'Consultation book karein', href: '/book' } }

  if (/scan|floor ?plan|measure|naap|napna|map|camera|property|ghar ka|makaan/.test(q))
    return { from: 'bot', text: 'SpaceScan se aap rooms camera se capture karke approximate naap le sakte hain, aur Putzen ke liye cleaning report bana sakte hain.', action: { label: 'SpaceScan kholein', href: '/spacescan' } }

  if (/price|cost|rate|quotation|quote|kitna paisa|kimat|keemat|daam/.test(q))
    return { from: 'bot', text: 'Price area, surface aur frequency par depend karta hai, isliye final quotation team confirm karti hai. Aap enquiry bhej dein, quote mil jayega.', action: { label: 'Quote request karein', href: '/contact' } }

  if (/location|address|kahan|pata|timing|hours|open|khula|kab khulta/.test(q))
    return { from: 'bot', text: `Putzen Cleantech Lucknow, Uttar Pradesh se hai. Timing aur site visit ${site.agentPhone} par confirm kar lein.`, action: { label: 'Contact page', href: '/contact' } }

  if (/about|founder|kaun|company|pratik|malik|owner/.test(q))
    return { from: 'bot', text: `Putzen Cleantech Lucknow se hai aur ${site.founder.name}, ${site.founder.role}, ise lead karte hain.`, action: { label: 'Founder se milein', href: '/about#founder' } }

  const service = findService(q)
  if (service)
    return { from: 'bot', text: `Hamari listing mein ${service.name} hai. ${service.short}`, action: { label: `${service.name} dekhein`, href: `/services/${service.slug}` } }

  if (/service|facade|kitchen|hospital|housekeep|facility|manpower|institution|commercial|deep clean/.test(q))
    return { from: 'bot', text: 'Ye hamari services hain. Aap jo chahiye woh chun sakte hain, ya team ko apna requirement bata dein.', action: { label: 'Saari services', href: '/services' } }

  const category = CATEGORY_HINTS.find(([re]) => re.test(q))?.[1]
  if (category) {
    const hits = findProducts(words).filter((p) => p.category === category)
    const sample = (hits.length ? hits : products.filter((p) => p.category === category).slice(0, 3)).map((p) => p.name)
    return {
      from: 'bot',
      text: `${category} mein ${sample.slice(0, 2).join(' aur ')} jaise options hain. Price quotation par milta hai.`,
      action: { label: `${category} dekhein`, href: `/products?category=${encodeURIComponent(category)}` },
    }
  }

  if (/safai|cleaning|housekeep|saaf karna|clean karna|clean karwana|cleaning karwana/.test(q))
    return {
      from: 'bot',
      text: 'Putzen commercial, housekeeping, facade, kitchen hood aur hospital housekeeping jaisi cleaning services deta hai. Aap apni jagah ke hisaab se service chun sakte hain, ya team ko requirement bhej dein.',
      action: { label: 'Saari services dekhein', href: '/services' },
    }

  const hits = findProducts(words)
  if (hits.length)
    return {
      from: 'bot',
      text: `Mujhe ${hits.length} product${hits.length > 1 ? 's' : ''} mile, jaise ${hits.slice(0, 2).map((p) => p.name).join(' aur ')}. Price quotation par milta hai.`,
      action: { label: 'Results dekhein', href: `/products?q=${encodeURIComponent(words.join(' '))}` },
    }

  return {
    from: 'bot',
    text: 'Maaf kijiye, ye mere paas listed catalogue mein nahi mila, isliye main andaza nahi lagaunga. Aap hamari team se baat kar sakte hain.',
    action: { label: 'Team se baat karein', href: '/contact' },
  }
}
