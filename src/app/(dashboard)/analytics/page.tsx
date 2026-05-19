'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { RefreshCw } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { PLATFORM_COLORS, PLATFORM_LABELS, type Platform } from '@/types'

interface Summary { channel: { id: number; name: string; platform: string }; totals: Record<string, number> }
interface AnalyticsRow { date: string; likes: number; impressions: number; reach: number; comments: number; channel: { platform: string } }

export default function AnalyticsPage() {
  const [data, setData] = useState<{ analytics: AnalyticsRow[]; summary: Summary[]; topPosts: unknown[] } | null>(null)
  const [days, setDays] = useState('30')
  const [syncing, setSyncing] = useState(false)

  async function load() {
    const accountId = localStorage.getItem('activeAccountId') ?? ''
    const res = await fetch(`/api/analytics?bufferAccountId=${accountId}&days=${days}`)
    setData(await res.json())
  }

  useEffect(() => { load() }, [days])

  async function handleSync() {
    setSyncing(true)
    const res = await fetch('/api/buffer/sync', { method: 'POST' })
    setSyncing(false)
    if (res.ok) { toast.success('Sync selesai'); load() }
    else toast.error('Sync gagal')
  }

  const chartData = data?.analytics.reduce<Record<string, Record<string, number>>>((acc, row) => {
    const date = new Date(row.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    acc[date] = acc[date] ?? {}
    acc[date][`${row.channel.platform}_likes`] = (acc[date][`${row.channel.platform}_likes`] ?? 0) + row.likes
    acc[date][`${row.channel.platform}_impressions`] = (acc[date][`${row.channel.platform}_impressions`] ?? 0) + row.impressions
    return acc
  }, {})

  const chartRows = Object.entries(chartData ?? {}).map(([date, vals]) => ({ date, ...vals }))
  const platforms = Array.from(new Set(data?.summary.map((s) => s.channel.platform) ?? [])) as Platform[]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Analitik</h1>
        <div className="flex items-center gap-3">
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-32 bg-slate-800 border-slate-700 text-slate-100 h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700 text-slate-100">
              <SelectItem value="7">7 hari</SelectItem>
              <SelectItem value="30">30 hari</SelectItem>
              <SelectItem value="90">90 hari</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" onClick={handleSync} disabled={syncing}
            className="border-slate-700 text-slate-300 h-8">
            <RefreshCw className={`h-3 w-3 mr-1 ${syncing ? 'animate-spin' : ''}`} />
            Sync
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {data?.summary.map((s) => (
          <Card key={s.channel.id} className="bg-slate-900 border-slate-800">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full" style={{ background: PLATFORM_COLORS[s.channel.platform as Platform] }} />
                <span className="text-slate-400 text-xs">{PLATFORM_LABELS[s.channel.platform as Platform]}</span>
              </div>
              <div className="space-y-1">
                {[['Likes', 'likes'], ['Reach', 'reach'], ['Impresi', 'impressions']].map(([label, key]) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-slate-500 text-xs">{label}</span>
                    <span className="text-slate-200 text-xs font-medium">{s.totals[key].toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {chartRows.length > 0 && (
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader><CardTitle className="text-base">Likes per Hari</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={chartRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', color: '#f1f5f9' }} />
                <Legend />
                {platforms.map((p) => (
                  <Line key={p} type="monotone" dataKey={`${p}_likes`} name={PLATFORM_LABELS[p]}
                    stroke={PLATFORM_COLORS[p]} strokeWidth={2} dot={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {!data?.analytics.length && (
        <p className="text-slate-400 text-center py-12">
          Belum ada data analitik. Klik Sync untuk mengambil data dari Buffer.
        </p>
      )}
    </div>
  )
}
