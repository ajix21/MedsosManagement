'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CalendarClock, Send, FileText, Layers } from 'lucide-react'
import { PLATFORM_LABELS, PLATFORM_COLORS, type Platform } from '@/types'

interface PostChannel { id: number; channel?: { platform: string } }
interface Post { id: number; content: string; scheduledAt?: string; postChannels?: PostChannel[] }

interface DashboardData {
  scheduled: number; sentToday: number; drafts: number; accounts: number; recentPosts: Post[]
}

const STATS = [
  { key: 'scheduled', label: 'Terjadwal', icon: CalendarClock, color: 'text-blue-400' },
  { key: 'sentToday', label: 'Terkirim Hari Ini', icon: Send, color: 'text-green-400' },
  { key: 'drafts', label: 'Draft', icon: FileText, color: 'text-yellow-400' },
  { key: 'accounts', label: 'Akun Buffer Aktif', icon: Layers, color: 'text-indigo-400' },
] as const

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)

  useEffect(() => {
    const accountId = localStorage.getItem('activeAccountId') ?? ''
    fetch(`/api/dashboard?bufferAccountId=${accountId}`)
      .then((r) => r.json()).then(setData)

    function onAccountChange(e: Event) {
      const { accountId } = (e as CustomEvent).detail
      fetch(`/api/dashboard?bufferAccountId=${accountId}`)
        .then((r) => r.json()).then(setData)
    }
    window.addEventListener('accountChanged', onAccountChange)
    return () => window.removeEventListener('accountChanged', onAccountChange)
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STATS.map(({ key, label, icon: Icon, color }) => (
          <Card key={key} className="bg-slate-900 border-slate-800">
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">{label}</span>
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
              {data
                ? <p className="text-3xl font-bold text-slate-100">{data[key as keyof DashboardData] as number}</p>
                : <Skeleton className="h-9 w-16 bg-slate-800" />}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-200">Post Terjadwal Berikutnya</h2>
        {!data
          ? [1,2,3].map((i) => <Skeleton key={i} className="h-16 bg-slate-800" />)
          : !data.recentPosts.length
            ? <p className="text-slate-400 text-sm py-4">Tidak ada post terjadwal.</p>
            : data.recentPosts.map((post) => (
                <Card key={post.id} className="bg-slate-900 border-slate-800">
                  <CardContent className="py-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                        {post.postChannels?.map((pc) => (
                          <span key={pc.id}
                            style={{ background: PLATFORM_COLORS[pc.channel?.platform as Platform] }}
                            className="text-white text-xs px-1.5 py-0.5 rounded-full">
                            {PLATFORM_LABELS[pc.channel?.platform as Platform]}
                          </span>
                        ))}
                      </div>
                      <p className="text-slate-300 text-sm line-clamp-1">{post.content}</p>
                    </div>
                    {post.scheduledAt && (
                      <span className="text-slate-500 text-xs flex-shrink-0">
                        {new Date(post.scheduledAt).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </CardContent>
                </Card>
              ))}
      </div>
    </div>
  )
}
