import catalog from './catalog.json'

export type CatalogItem = {
  id: string
  slug: string
  name: string
  kind: 'product' | 'service'
  category: string
  images: string[]
  marketplaceUrl: string | null
  marketplacePrice: string | null
}

const all = catalog as CatalogItem[]

// Marketplace prices are scraped and stay unpublished until the owner approves them.
export const PRICES_APPROVED = false

// Listings that need the business to confirm they are currently offered.
const UNCONFIRMED_SERVICES = new Set(['Commercial Painting Services', 'Pest Control Services'])

export const products = all
  .filter((p) => p.kind === 'product')
  .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))

export const productCategories = Array.from(new Set(products.map((p) => p.category))).sort(
  (a, b) => (a === 'Other Supplies' ? 1 : b === 'Other Supplies' ? -1 : a.localeCompare(b)),
)

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug)
}

export function relatedProducts(p: CatalogItem, n = 4) {
  return products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, n)
}

export const featuredCategories = [
  'Floor Cleaners',
  'Cleaning Chemicals',
  'Dustbins & Waste Bins',
  'Bio Medical Waste Bins',
  'Cloths & Dusters',
  'Trolleys & Wringers',
]

export function categoryCover(cat: string) {
  return products.find((p) => p.category === cat)?.images[0] ?? ''
}

export type Service = {
  slug: string
  name: string
  short: string
  environments: string[]
  problems: string[]
  provide: string[]
  equipment: string[]
  catalogName: string
  images: string[]
}

const serviceMeta: Record<
  string,
  Omit<Service, 'slug' | 'images' | 'catalogName' | 'name'> & { name?: string }
> = {
  'Facade Cleaning Services': {
    short: 'Exterior glass, ACP and facade surfaces for commercial buildings and malls.',
    environments: ['Commercial buildings', 'Malls and retail', 'Offices and campuses'],
    problems: ['Weathered glass and ACP panels', 'Hard-to-reach exterior surfaces', 'Dust and water-mark build-up'],
    provide: ['Building height and facade area', 'Glass / ACP / other surface mix', 'Access points and any restrictions'],
    equipment: ['Glass cleaners', 'Squeegees and wipers'],
  },
  'Commercial Cleaning Services': {
    short: 'Routine and deep cleaning for offices, showrooms and shared commercial areas.',
    environments: ['Offices', 'Showrooms', 'Cinema halls and entertainment venues'],
    problems: ['High-traffic floors', 'Shared washrooms and common areas', 'Periodic deep-clean needs'],
    provide: ['Area in square feet', 'Floor and surface types', 'Preferred frequency and timing'],
    equipment: ['Floor cleaners', 'Scrubbing machines', 'Wet / dry vacuum cleaners'],
  },
  'Kitchen Hood Cleaning Services': {
    short: 'Cleaning for commercial kitchen hoods and extraction areas.',
    environments: ['Restaurants and hotels', 'Canteens', 'Food-service kitchens'],
    problems: ['Grease build-up on hoods', 'Hard-to-reach extraction surfaces'],
    provide: ['Number and size of hoods', 'Kitchen operating hours', 'Access and shutdown windows'],
    equipment: ['Cleaning chemicals', 'Cloths and brushes'],
  },
  'Commercial institution Cleaning Services': {
    short: 'Cleaning programmes for institutions such as schools, offices and public facilities.',
    environments: ['Institutions', 'Schools and colleges', 'Public facilities'],
    problems: ['Large floor areas', 'High footfall', 'Consistent hygiene routines'],
    provide: ['Built-up area', 'Number of washrooms and rooms', 'Cleaning schedule needs'],
    equipment: ['Floor cleaners', 'Toilet cleaners', 'Mop wringer trolleys'],
  },
  'Industrial Housekeeping Services': {
    short: 'Housekeeping support for industrial premises and large facilities.',
    environments: ['Industrial premises', 'Warehouses', 'Large facilities'],
    problems: ['Large floor areas', 'Waste handling', 'Daily upkeep'],
    provide: ['Premises area', 'Shift pattern', 'Waste and surface requirements'],
    equipment: ['Scrubbing machines', 'Industrial dustbins', 'Garbage bags'],
  },
  'Housekeeping Service': {
    short: 'Housekeeping support for offices, buildings and shared spaces.',
    environments: ['Offices', 'Residential complexes', 'Commercial buildings'],
    problems: ['Daily upkeep', 'Staffing gaps', 'Consistent standards'],
    provide: ['Premises type and size', 'Hours of coverage', 'Specific tasks required'],
    equipment: ['Mop trolleys', 'Cloths and dusters', 'Room fresheners'],
  },
  'Hospital Housekeeping Manpower Services': {
    short: 'Housekeeping manpower for hospital and healthcare environments.',
    environments: ['Hospitals', 'Clinics', 'Healthcare facilities'],
    problems: ['Strict hygiene routines', 'Segregated waste streams', 'Round-the-clock coverage'],
    provide: ['Facility size and departments', 'Coverage hours', 'Waste-segregation requirements'],
    equipment: ['Bio medical waste bins', 'Colour-coded garbage bags', 'Floor cleaners'],
  },
  'Facility Management Services': {
    short: 'Integrated facility support, scoped with your team after assessment.',
    environments: ['Commercial buildings', 'Campuses', 'Multi-site businesses'],
    problems: ['Multiple vendors to coordinate', 'Inconsistent upkeep'],
    provide: ['Sites and areas covered', 'Services currently outsourced', 'Reporting preferences'],
    equipment: ['Scope-dependent'],
  },
}

export const services: Service[] = all
  .filter((p) => p.kind === 'service' && !UNCONFIRMED_SERVICES.has(p.name) && serviceMeta[p.name])
  .map((p) => {
    const m = serviceMeta[p.name]
    return {
      slug: p.slug,
      name: p.name.replace('institution', 'Institution'),
      catalogName: p.name,
      images: p.images,
      short: m.short,
      environments: m.environments,
      problems: m.problems,
      provide: m.provide,
      equipment: m.equipment,
    }
  })

export function getService(slug: string) {
  return services.find((s) => s.slug === slug)
}

export const problemCards = [
  { title: 'High-traffic commercial spaces', body: 'Offices, showrooms and entertainment venues need floors and washrooms that stay presentable.', href: '/services/commercial', match: 'Commercial Cleaning Services', productCat: 'Floor Cleaners' },
  { title: 'Glass and exterior surfaces', body: 'Facades, ACP panels and glass need the right access and the right products.', match: 'Facade Cleaning Services', productCat: 'Cleaning Chemicals' },
  { title: 'Kitchens and food-service areas', body: 'Hoods and extraction areas call for scheduled, planned cleaning.', match: 'Kitchen Hood Cleaning Services', productCat: 'Cleaning Chemicals' },
  { title: 'Institutional hygiene', body: 'Large, busy premises benefit from a consistent routine and the right supplies.', match: 'Commercial institution Cleaning Services', productCat: 'Cloths & Dusters' },
  { title: 'Housekeeping and maintenance', body: 'Daily upkeep support and the equipment that goes with it.', match: 'Housekeeping Service', productCat: 'Trolleys & Wringers' },
  { title: 'Waste-management requirements', body: 'Dustbins, bio medical bins and garbage bags for different waste streams.', match: 'Hospital Housekeeping Manpower Services', productCat: 'Bio Medical Waste Bins' },
]

export function serviceHref(catalogName: string) {
  const s = services.find((x) => x.catalogName === catalogName)
  return s ? `/services/${s.slug}` : '/services'
}

export const rating = {
  value: 4.5,
  total: 12,
  bars: [
    { stars: 5, pct: 75 },
    { stars: 4, pct: 17 },
    { stars: 3, pct: 0 },
    { stars: 2, pct: 8 },
    { stars: 1, pct: 0 },
  ],
  satisfaction: 100,
}

export const reviews = [
  { name: 'DEVENDRA Kumar', location: 'New Delhi, Delhi', date: '01-September-26', product: 'Microfiber Cloths' },
  { name: 'Subodh', location: 'Lucknow, Uttar Pradesh', date: '12-November-26', product: 'Biodegradable Garbage Bags' },
  { name: 'Mukesh', location: 'Lucknow, Uttar Pradesh', date: '20-October-26', product: 'Industrial Dustbin' },
  { name: 'Rkhan', location: 'Lucknow, Uttar Pradesh', date: '07-July-26', product: '100L Blue Plastic Waste Bin' },
  { name: 'Shraddha Mishra', location: 'Gorakhpur, Uttar Pradesh', date: '12-August-26', product: 'Grey Cotton Cloth Duster' },
  { name: 'Santosh Singh', location: 'Lucknow, Uttar Pradesh', date: '08-August-26', product: 'Microfiber Cloths' },
  { name: 'Nirmal Kumar Srivastava', location: 'Lucknow, Uttar Pradesh', date: '28-September-24', product: 'Industrial Housekeeping Services' },
  { name: 'Ravindra Jaiswal', location: 'Ayodhya, Uttar Pradesh', date: '29-May-25', product: 'Nilkamal Dustbins' },
]
