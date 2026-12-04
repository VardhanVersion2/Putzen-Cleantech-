import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { EnquiryProvider } from '@/components/enquiry-context'
import { Concierge } from '@/components/concierge'
import { LoadingScreen } from '@/components/loading-screen'
import { WelcomeEnquiry } from '@/components/welcome-enquiry'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
})

export const metadata: Metadata = {
  title: {
    default: 'Putzen Cleantech — Clean Spaces. Smarter Solutions.',
    template: '%s | Putzen Cleantech',
  },
  description:
    'Professional cleaning products and services in Lucknow. Browse the catalogue, explore services, plan your space with SpaceScan and book a free 20-minute consultation.',
}

export const viewport: Viewport = {
  themeColor: '#0a2a66',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} bg-background`}>
      <body>
        <LoadingScreen />
        <EnquiryProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
          <WelcomeEnquiry />
          <Concierge />
        </EnquiryProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
