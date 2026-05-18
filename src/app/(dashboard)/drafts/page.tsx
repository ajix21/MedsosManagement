'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Pencil, Trash2 } from 'lucide-react'
import type { Post } from '@/types'

export default function DraftsPage() {
  const [drafts, setDrafts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  async function load() {
    const accountId = localStorage.getItem('activeAccountId') ?? ''
    const res = await fetch(`/api/posts?status=draft&bufferAccountId=${accountId}`)
    const data = await res.json()
    setDrafts(data.posts)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleDelete(id: number) {
    if (!confirm('Hapus draft ini?')) return
    await fetch(`/api/posts/${id}`, { method: 'DELETE' })
    toast.success('Draft dihapus')
    load()
  }

  if (loading) return <div className="space-y-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-20 bg-slate-800" />)}</div>

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Draft</h1>
      {!drafts.length && <p className="text-slate-400 text-center py-12">Belum ada draft.</p>}
      <div className="space-y-3">
        {drafts.map((draft) => (
          <Card key={draft.id} className="bg-slate-900 border-slate-800">
            <CardContent className="py-4 flex items-start gap-4">
              <div className="flex-1 min-w-0">
                {draft.title && <p className="text-sm font-medium text-slate-300 mb-1">{draft.title}</p>}
                <p className="text-slate-200 text-sm line-clamp-2">{draft.content}</p>
                <p className="text-slate-500 text-xs mt-1">
                  Disimpan {new Date(draft.createdAt).toLocaleString('id-ID')}
                </p>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon"
                  onClick={() => router.push(`/composer?draftId=${draft.id}`)}
                  className="text-indigo-400 hover:text-indigo-300">
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(draft.id)}
                  className="text-red-400 hover:text-red-300">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
