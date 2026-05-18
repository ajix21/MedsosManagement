'use client'

import { useState, useRef } from 'react'
import Papa from 'papaparse'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Upload, FileText } from 'lucide-react'

interface Row { content: string; platform: string; scheduled_at: string; media_url?: string }

export default function BulkPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [jobName, setJobName] = useState('')
  const [jobId, setJobId] = useState<number | null>(null)
  const [progress, setProgress] = useState(0)
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function handleFile(file: File) {
    Papa.parse<Row>(file, {
      header: true, skipEmptyLines: true,
      complete: ({ data }) => { setRows(data); setJobName(file.name.replace('.csv', '')) },
      error: () => toast.error('Gagal membaca CSV'),
    })
  }

  async function handleSubmit() {
    if (!rows.length || !jobName) return
    setSubmitting(true)
    const accountId = localStorage.getItem('activeAccountId')
    const res = await fetch('/api/bulk', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: jobName, bufferAccountId: parseInt(accountId ?? '0'), rows }),
    })
    setSubmitting(false)
    if (!res.ok) { const e = await res.json(); toast.error('Gagal', { description: e.error }); return }
    const { jobId: id } = await res.json()
    setJobId(id); setTotal(rows.length); setStatus('processing'); pollProgress(id)
  }

  function pollProgress(id: number) {
    const interval = setInterval(async () => {
      const res = await fetch(`/api/bulk/${id}`)
      const job = await res.json()
      setProgress(job.processedPosts)
      setStatus(job.status)
      if (job.status === 'done' || job.status === 'failed') {
        clearInterval(interval)
        toast.success(job.status === 'done' ? 'Bulk selesai!' : 'Bulk selesai dengan beberapa error')
      }
    }, 2000)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">Bulk Upload</h1>
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="pt-6 space-y-4">
          <div className="space-y-2">
            <Label>Template CSV</Label>
            <p className="text-slate-400 text-sm">Kolom: <code className="bg-slate-800 px-1 rounded">content, platform, scheduled_at, media_url</code></p>
            <p className="text-slate-500 text-xs">Platform: facebook / x / instagram / tiktok · Tanggal: 2026-05-20T10:00:00</p>
          </div>
          <div className="border-2 border-dashed border-slate-700 rounded-lg p-8 text-center cursor-pointer hover:border-indigo-500 transition-colors"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}>
            <FileText className="h-8 w-8 mx-auto mb-2 text-slate-500" />
            <p className="text-slate-400">Upload file CSV</p>
            <input ref={fileRef} type="file" accept=".csv" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
          </div>
          {rows.length > 0 && (
            <div className="space-y-3">
              <p className="text-slate-300 text-sm font-medium">{rows.length} baris ditemukan — Preview 5 pertama:</p>
              <div className="overflow-auto max-h-48 rounded-lg border border-slate-800">
                <table className="w-full text-sm text-slate-300">
                  <thead className="bg-slate-800 text-slate-400">
                    <tr>{['Konten', 'Platform', 'Jadwal', 'Media URL'].map((h) => (
                      <th key={h} className="px-3 py-2 text-left">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 5).map((r, i) => (
                      <tr key={i} className="border-t border-slate-800">
                        <td className="px-3 py-2 max-w-xs truncate">{r.content}</td>
                        <td className="px-3 py-2"><Badge variant="outline" className="border-slate-600 text-slate-400 text-xs">{r.platform}</Badge></td>
                        <td className="px-3 py-2 text-slate-400 text-xs">{r.scheduled_at}</td>
                        <td className="px-3 py-2 text-slate-500 text-xs truncate max-w-24">{r.media_url || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-2">
                <Label>Nama Job</Label>
                <Input value={jobName} onChange={(e) => setJobName(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-slate-100 w-64" />
              </div>
              <Button onClick={handleSubmit} className="bg-indigo-600 hover:bg-indigo-700" disabled={submitting || !!jobId}>
                <Upload className="h-4 w-4 mr-2" /> {submitting ? 'Memulai...' : 'Mulai Bulk Upload'}
              </Button>
            </div>
          )}
          {jobId && (
            <div className="space-y-2 p-4 bg-slate-800 rounded-lg">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300">Progress</span>
                <span className="text-slate-400">{progress} / {total}</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div className="bg-indigo-500 h-2 rounded-full transition-all"
                  style={{ width: `${total ? (progress / total) * 100 : 0}%` }} />
              </div>
              <Badge className={status === 'done' ? 'bg-green-900 text-green-300' : status === 'failed' ? 'bg-red-900 text-red-300' : 'bg-blue-900 text-blue-300'}>
                {status}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
