'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { PostEditor } from '@/components/composer/PostEditor'
import { PlatformSelector } from '@/components/composer/PlatformSelector'
import { MediaUpload, type MediaFile } from '@/components/composer/MediaUpload'
import { SchedulePicker } from '@/components/composer/SchedulePicker'
import type { Channel } from '@/types'

export default function ComposerPage() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [channels, setChannels] = useState<Channel[]>([])
  const [selectedChannels, setSelectedChannels] = useState<number[]>([])
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([])
  const [action, setAction] = useState<'draft' | 'schedule' | 'now'>('now')
  const [scheduledAt, setScheduledAt] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const accountId = localStorage.getItem('activeAccountId')
    if (accountId) {
      fetch(`/api/channels?bufferAccountId=${accountId}`).then((r) => r.json()).then(setChannels)
    }
    function onAccountChange(e: Event) {
      const { accountId } = (e as CustomEvent).detail
      fetch(`/api/channels?bufferAccountId=${accountId}`).then((r) => r.json()).then(setChannels)
    }
    window.addEventListener('accountChanged', onAccountChange)
    return () => window.removeEventListener('accountChanged', onAccountChange)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) { toast.error('Konten tidak boleh kosong'); return }
    if (action !== 'draft' && !selectedChannels.length) { toast.error('Pilih minimal 1 channel'); return }
    if (action === 'schedule' && !scheduledAt) { toast.error('Pilih waktu jadwal'); return }

    setSubmitting(true)
    const accountId = localStorage.getItem('activeAccountId')
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bufferAccountId: parseInt(accountId ?? '0'),
        title, content,
        channelIds: selectedChannels,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
        mediaFiles, action,
      }),
    })
    setSubmitting(false)
    let data: { error?: string; errors?: string[] } = {}
    try { data = await res.json() } catch { /* non-JSON body (e.g. 500 HTML) */ }

    if (res.status === 207) {
      toast.error('Sebagian gagal', { description: data.errors?.join(', ') ?? 'Error tidak diketahui' })
    } else if (!res.ok) {
      toast.error('Gagal', { description: data.error ?? `HTTP ${res.status}` }); return
    } else {
      toast.success(action === 'draft' ? 'Draft disimpan' : action === 'now' ? 'Post dikirim!' : 'Post dijadwalkan!')
    }
    router.push(action === 'draft' ? '/drafts' : '/queue')
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Buat Post</h1>
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="pt-6 space-y-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Judul (opsional)</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="Label internal untuk post ini"
              className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500" />
          </div>
          <PostEditor value={content} onChange={setContent}
            selectedPlatforms={channels.filter((c) => selectedChannels.includes(c.id)).map((c) => c.platform)} />
          <Separator className="bg-slate-800" />
          <PlatformSelector channels={channels} selected={selectedChannels} onChange={setSelectedChannels} charCount={content.length} />
          <Separator className="bg-slate-800" />
          <MediaUpload onChange={setMediaFiles} />
          <Separator className="bg-slate-800" />
          <SchedulePicker action={action} scheduledAt={scheduledAt} onActionChange={setAction} onScheduledAtChange={setScheduledAt} />
        </CardContent>
      </Card>
      <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700" disabled={submitting}>
        {submitting ? 'Memproses...' : { now: 'Post Sekarang', schedule: 'Jadwalkan', draft: 'Simpan Draft' }[action]}
      </Button>
    </form>
  )
}
