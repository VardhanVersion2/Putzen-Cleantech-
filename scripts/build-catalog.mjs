import fs from 'node:fs'

const raw = fs.readFileSync(new URL('../data/gallery.csv', import.meta.url), 'utf8')

function parseCsv(text) {
  const rows = []
  let row = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.slice(1).filter((r) => r[0])
}

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const rules = [
  ['service', /service/i],
  ['Bio Medical Waste Bins', /bio medical/i],
  ['Garbage Bags', /garbage bag|bio garbage/i],
  ['Dustbins & Waste Bins', /dustbin|waste bin/i],
  ['Floor Cleaners', /floor cleaner/i],
  ['Cleaning Chemicals', /taski|tasky|glass cleaner|toilet cleaner|chemical|phenyl|disinfect|sanit/i],
  ['Cloths & Dusters', /cloth|duster|mop(?! wringer)/i],
  ['Brushes', /brush/i],
  ['Trolleys & Wringers', /wringer|trolley|que manager|queue manager/i],
  ['Room Fresheners', /fresher|freshener/i],
  ['Machines & Spares', /machine|vacuum|vaccum|motor|scrubb/i],
  ['Hospitality & Dispensers', /soap|dispenser|toiletr/i],
]

const products = new Map()
for (const [img, name, href, price] of parseCsv(raw)) {
  const n = name.trim()
  const key = (href.match(/-(\d{10,})\.html/) || [])[1] || slugify(n)
  if (!products.has(key)) {
    let category = 'Other Supplies'
    for (const [cat, re] of rules) if (re.test(n)) { category = cat; break }
    const isService = category === 'service'
    products.set(key, {
      id: key,
      slug: slugify(n) + '-' + key.slice(-4),
      name: n,
      kind: isService ? 'service' : 'product',
      category: isService ? 'Services' : category,
      images: [],
      marketplaceUrl: href || null,
      marketplacePrice: price || null,
    })
  }
  const p = products.get(key)
  if (!p.images.includes(img)) p.images.push(img)
  if (!p.marketplaceUrl && href) p.marketplaceUrl = href
}

const list = [...products.values()]
fs.mkdirSync(new URL('../lib/', import.meta.url), { recursive: true })
fs.writeFileSync(new URL('../lib/catalog.json', import.meta.url), JSON.stringify(list, null, 1))
const cats = {}
for (const p of list) cats[p.category] = (cats[p.category] || 0) + 1
console.log(list.length, 'records', cats)
console.log(list.filter((p) => p.category === 'Other Supplies').map((p) => p.name))
