'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { PLATFORM_LABELS, PLATFORM_COLORS, type Post, type Platform } from '@/types'

export default function HistoryPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [platform, setPlatform] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  async function load() {
    setLoading(true)
    const accountId = localStorage.getItem('activeAccountId') ?? ''
    const params = new URLSearchParams({ status: 'sent', bufferAccountId: accountId, page: String(page) })
    const res = await fetch(`/api/posts?${params}`)
    const data = await res.json()
    setPosts(data.posts)
    setTotalPages(data.pages)
    setLoading(false)
  }

  useEffect(() => { load() }, [page])

  const filtered = posts.filter((p) => {
    const channels = p.postChannels?.map((pc) => pc.channel?.platform) ?? []
    if (platform !== 'all' && !channels.includes(platform as Platform)) return false
    if (from && p.scheduledAt && new Date(p.scheduledAt) < new Date(from)) return false
    if (to && p.scheduledAt && new Date(p.scheduledAt) > new Date(to)) return false
    return true
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Riwayat Post</h1>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="space-y-1">
          <Label className="text-slate-400 text-xs">Platform</Label>
          <Select value={platform} onValueChange={setPlatform}>
            <SelectTrigger className="w-36 bg-slate-800 border-slate-700 text-slate-100 h-8"><SelectValue /></SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700 text-slate-100">
              <SelectItem value="all">Semua</SelectItem>
              {(['facebook', 'x', 'instagram', 'tiktok'] as Platform[]).map((p) => (
                <SelectItem key={p} value={p}>{PLATFORM_LABELS[p]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-slate-400 text-xs">Dari</Label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
            className="bg-slate-800 border-slate-700 text-slate-100 h-8 w-36" />
        </div>
        <div className="space-y-1">
          <Label className="text-slate-400 text-xs">Sampai</Label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)}
            className="bg-slate-800 border-slate-700 text-slate-100 h-8 w-36" />
        </div>
      </div>
      {loading
        ? <div className="space-y-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-20 bg-slate-800" />)}</div>
        : <div className="space-y-3">
            {!filtered.length && <p className="text-slate-400 text-center py-12">Tidak ada riwayat post.</p>}
            {filtered.map((post) => (
              <Card key={post.id} className="bg-slate-900 border-slate-800">
                <CardContent className="py-4">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    {post.postChannels?.map((pc) => (
                      <span key={pc.id} style={{ background: PLATFORM_COLORS[pc.channel?.platform as Platform] }}
                        className="text-white text-xs px-2 py-0.5 rounded-full">
                        {PLATFORM_LABELS[pc.channel?.platform as Platform]}
                      </span>
                    ))}
                    <Badge className="bg-green-900 text-green-300 text-xs">Terkirim</Badge>
                  </div>
                  <p className="text-slate-200 text-sm line-clamp-2">{post.content}</p>
                  {post.scheduledAt && (
                    <p className="text-slate-500 text-xs mt-1">{new Date(post.scheduledAt).toLocaleString('id-ID')}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
      }
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
            className="px-3 py-1 rounded bg-slate-800 text-slate-300 disabled:opacity-40">Prev</button>
          <span className="text-slate-400 text-sm py-1">{page} / {totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)}
            className="px-3 py-1 rounded bg-slate-800 text-slate-300 disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  )
}
