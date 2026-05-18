'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { LayoutDashboard, PenSquare, Clock, FileText, Upload, History, BarChart2, Settings } from 'lucide-react'

const NAV = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/composer', icon: PenSquare, label: 'Buat Post' },
  { href: '/queue', icon: Clock, label: 'Antrian' },
  { href: '/drafts', icon: FileText, label: 'Draft' },
  { href: '/bulk', icon: Upload, label: 'Bulk Upload' },
  { href: '/history', icon: History, label: 'Riwayat' },
  { href: '/analytics', icon: BarChart2, label: 'Analitik' },
]

export function Sidebar() {
  const pathname = usePathname()
  return (
    <aside className="w-14 min-h-screen bg-slate-900 border-r border-slate-800 flex flex-col items-center py-4 gap-1">
      <div className="mb-4">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-sm">B</span>
        </div>
      </div>
      {NAV.map(({ href, icon: Icon, label }) => (
        <Link
          key={href}
          href={href}
          title={label}
          className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center transition-colors',
            pathname === href
              ? 'bg-indigo-600 text-white'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
          )}
        >
          <Icon className="h-5 w-5" />
        </Link>
      ))}
      <div className="mt-auto">
        <Link
          href="/settings/accounts"
          title="Settings"
          className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center transition-colors',
            pathname.startsWith('/settings')
              ? 'bg-indigo-600 text-white'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
          )}
        >
          <Settings className="h-5 w-5" />
        </Link>
      </div>
    </aside>
  )
}
