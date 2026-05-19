'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Trash2, Clock, RefreshCw } from 'lucide-react'
import { PLATFORM_LABELS, PLATFORM_COLORS, type Post, type Platform } from '@/types'

const STATUS_COLOR: Record<string, string> = {
  scheduled: 'bg-blue-900 text-blue-300',
  sent: 'bg-green-900 text-green-300',
  failed: 'bg-red-900 text-red-300',
}

const STATUS_LABEL: Record<string, string> = {
  scheduled: 'Antrian',
  sent: 'Terkirim',
  failed: 'Gagal',
}

type FilterStatus = 'scheduled' | 'sent' | 'failed' | 'all'

export default function QueuePage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [filter, setFilter] = useState<FilterStatus>('scheduled')

  async function load(status: FilterStatus = filter) {
    setLoading(true)
    const accountId = localStorage.getItem('activeAccountId') ?? ''
    const params = new URLSearchParams({ bufferAccountId: accountId })
    if (status !== 'all') params.set('status', status)
    const res = await fetch(`/api/posts?${params}`)
    const data = await res.json()
    setPosts(data.posts ?? [])
    setLoading(false)
  }

  async function syncStatus() {
    setSyncing(true)
    const res = await fetch('/api/posts/sync-status', { method: 'POST' })
    const data = await res.json()
    setSyncing(false)
    if (data.updated > 0) {
      toast.success(`${data.updated} post diperbarui`)
      load()
    } else {
      toast.info('Semua status sudah terkini')
    }
  }

  useEffect(() => { load() }, [])

  function changeFilter(f: FilterStatus) {
    setFilter(f)
    load(f)
  }

  async function handleDelete(id: number) {
    if (!confirm('Hapus post ini dari antrian?')) return
    await fetch(`/api/posts/${id}`, { method: 'DELETE' })
    toast.success('Post dihapus dari antrian')
    load()
  }

  function groupByDate(posts: Post[]) {
    return posts.reduce<Record<string, Post[]>>((acc, p) => {
      const date = p.scheduledAt
        ? new Date(p.scheduledAt).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        : 'Tanpa Jadwal'
      acc[date] = [...(acc[date] ?? []), p]
      return acc
    }, {})
  }

  const grouped = groupByDate(posts)
  const filterOptions: { key: FilterStatus; label: string }[] = [
    { key: 'scheduled', label: 'Antrian' },
    { key: 'sent', label: 'Terkirim' },
    { key: 'failed', label: 'Gagal' },
    { key: 'all', label: 'Semua' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Post</h1>
        <Button variant="outline" size="sm" onClick={syncStatus} disabled={syncing}
          className="border-slate-700 text-slate-300 hover:bg-slate-800 gap-2">
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Sinkronisasi...' : 'Sync Status'}
        </Button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-slate-800/50 p-1 rounded-lg w-fit">
        {filterOptions.map(({ key, label }) => (
          <button key={key} onClick={() => changeFilter(key)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              filter === key
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {loading
        ? <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 bg-slate-800" />)}</div>
        : <>
            {!posts.length && (
              <p className="text-slate-400 text-center py-12">
                {filter === 'scheduled' ? 'Tidak ada post dalam antrian.' :
                 filter === 'sent' ? 'Belum ada post yang terkirim.' :
                 filter === 'failed' ? 'Tidak ada post yang gagal.' : 'Tidak ada post.'}
              </p>
            )}
            {Object.entries(grouped).map(([date, datePosts]) => (
              <div key={date} className="space-y-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-500" />
                  <h2 className="text-sm font-medium text-slate-400">{date}</h2>
                </div>
                {datePosts.map((post) => (
                  <Card key={post.id} className="bg-slate-900 border-slate-800">
                    <CardContent className="py-4 flex items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          {post.postChannels?.map((pc) => (
                            <span key={pc.id}
                              style={{ background: PLATFORM_COLORS[pc.channel?.platform as Platform] }}
                              className="text-white text-xs px-2 py-0.5 rounded-full">
                              {PLATFORM_LABELS[pc.channel?.platform as Platform]}
                            </span>
                          ))}
                          <Badge className={`text-xs ${STATUS_COLOR[post.status]}`}>
                            {STATUS_LABEL[post.status] ?? post.status}
                          </Badge>
                        </div>
                        <p className="text-slate-200 text-sm line-clamp-2">{post.content}</p>
                        {post.scheduledAt && (
                          <p className="text-slate-500 text-xs mt-1">
                            {new Date(post.scheduledAt).toLocaleString('id-ID')}
                          </p>
                        )}
                      </div>
                      {post.status === 'scheduled' && (
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(post.id)}
                          className="text-red-400 hover:text-red-300 flex-shrink-0">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ))}
          </>
      }
    </div>
  )
}
