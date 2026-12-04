import Link from 'next/link'

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center" aria-label="Putzen Cleantech home">
      <span className={light ? 'rounded-md bg-white px-2 py-1' : ''}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/logo.png"
          alt="Putzen Cleantech, Easy Cleaning"
          width={160}
          height={56}
          className="h-10 w-auto md:h-12"
        />
      </span>
    </Link>
  )
}
