import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Utensils, LayoutDashboard, Activity, Pill, User, Zap } from 'lucide-react'

const nav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/log', label: 'Log', icon: Utensils },
  { href: '/insights', label: 'Insights', icon: Zap },
  { href: '/gi', label: 'GI Log', icon: Activity },
  { href: '/supplements', label: 'Supplements', icon: Pill },
  { href: '/profile', label: 'Profile', icon: User },
]

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-white border-r border-stone-200 px-3 py-6 shrink-0">
        <div className="px-3 mb-8">
          <span className="text-xl font-bold text-stone-900">morsel</span>
        </div>
        <nav className="flex flex-col gap-1 flex-1">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors"
            >
              <Icon size={16} />
              {label}
            </Link>
          ))}
        </nav>
        <form action="/api/auth/signout" method="post">
          <button className="w-full text-left px-3 py-2 text-sm text-stone-400 hover:text-stone-600">
            Sign out
          </button>
        </form>
      </aside>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-stone-200 flex justify-around py-2 z-50">
        {nav.slice(0, 5).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex flex-col items-center gap-0.5 text-stone-500 hover:text-green-600 px-2">
            <Icon size={20} />
            <span className="text-[10px]">{label}</span>
          </Link>
        ))}
      </nav>

      <main className="flex-1 overflow-auto pb-20 md:pb-0">
        <div className="max-w-3xl mx-auto px-4 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}
