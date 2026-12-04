import { cn } from './utils'

const base =
  'inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-semibold transition-colors'

export const btn = {
  primary: cn(base, 'bg-primary text-primary-foreground hover:bg-emerald-deep'),
  secondary: cn(base, 'border border-forest/30 bg-transparent text-forest hover:bg-secondary'),
  light: cn(base, 'bg-white text-forest hover:bg-secondary'),
  outlineLight: cn(base, 'border border-white/40 text-white hover:bg-white/10'),
}
