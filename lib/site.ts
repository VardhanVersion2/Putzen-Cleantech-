const digits = (v?: string) => (v ? v.replace(/[^\d]/g, '') : '')

const phone = process.env.NEXT_PUBLIC_PUTZEN_PHONE || '+91 94539 09079'
const whatsapp = digits(process.env.NEXT_PUBLIC_PUTZEN_WHATSAPP || phone)
const email = process.env.NEXT_PUBLIC_PUTZEN_EMAIL || 'putzencleantech@gmail.com'

export const site = {
  name: 'PUTZEN CLEANTECH',
  short: 'Putzen',
  tagline: 'Clean Spaces. Smarter Solutions.',
  secondary:
    'Professional cleaning products and services, thoughtfully tailored to your space.',
  city: 'Lucknow, Uttar Pradesh, India',
  founder: { name: 'Pratik Maurya', role: 'CEO' },
  cta: 'Book Free 20-Minute Consultation',
  marketplaceUrl: 'https://www.indiamart.com/putzencleantech/',
  reviewsUrl: 'https://www.indiamart.com/putzencleantech/testimonial.html',
  agentPhone: '+91 94539 09079',
  agentPhoneHref: 'tel:+919453909079',
  phone,
  phoneHref: phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '',
  whatsapp,
  whatsappHref: whatsapp ? `https://wa.me/${whatsapp}` : '',
  email,
  socials: {
    instagram: process.env.NEXT_PUBLIC_PUTZEN_INSTAGRAM || 'https://www.instagram.com/putzencleantech/',
    linkedin: process.env.NEXT_PUBLIC_PUTZEN_LINKEDIN || '',
    facebook: process.env.NEXT_PUBLIC_PUTZEN_FACEBOOK || '',
    youtube: process.env.NEXT_PUBLIC_PUTZEN_YOUTUBE || '',
  },
}

export const nav = [
  { href: '/', label: 'Home' },
  { href: '/products', label: 'Products' },
  { href: '/services', label: 'Services' },
  { href: '/spacescan', label: 'SpaceScan' },
  { href: '/about', label: 'About' },
]
