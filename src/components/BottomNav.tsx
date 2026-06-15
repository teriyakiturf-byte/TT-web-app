'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'

const NAV_ITEMS = [
  { href: '/plan',     icon: '⚡', label: 'Dashboard',
    match: ['/plan', '/dashboard'] },
  { href: '/calendar', icon: '📅', label: 'Calendar',
    match: ['/calendar'] },
  { href: '/products', icon: '🛒', label: 'Products',
    match: ['/products'] },
  { href: '/faq',      icon: '❓', label: 'FAQ',
    match: ['/faq'] },
]

const PUBLIC_ROUTES = ['/', '/signin', '/signup', '/measure']

export default function BottomNav() {
  const pathname = usePathname()
  const { data: session } = useSession()

  if (!session) return null
  if (PUBLIC_ROUTES.some(r => pathname === r)) return null

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50
      flex justify-around items-stretch
      bg-[rgba(9,22,15,0.96)] border-t
      border-[var(--border-dark)]
      pb-[env(safe-area-inset-bottom)] pt-[10px] px-2
      md:hidden">
      {NAV_ITEMS.map(item => {
        const active = item.match.includes(pathname)
        return (
          <Link key={item.href} href={item.href}
            className={`flex flex-col items-center gap-1
              px-3 py-0 text-[9px] font-montserrat font-bold
              uppercase tracking-[0.04em] transition-colors
              ${active ? 'text-lime' : 'text-[#4a6b57]'}`}>
            <div className={`w-[30px] h-[30px] rounded-[10px]
              flex items-center justify-center text-[15px]
              transition-all
              ${active
                ? 'bg-lime shadow-[0_0_14px_rgba(82,183,136,0.4)]'
                : 'bg-white/4'}`}>
              {item.icon}
            </div>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
