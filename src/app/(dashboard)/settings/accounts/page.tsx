'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Plus, Trash2, RefreshCw } from 'lucide-react'

interface Account { id: number; name: string; apiKey: string; isActive: boolean; organizationId: string | null }

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [name, setName] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)

  async function load() {
    const res = await fetch('/api/buffer-accounts')
    setAccounts(await res.json())
  }

  useEffect(() => { load() }, [])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const res = await fetch('/api/buffer-accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, apiKey }),
    })
    setLoading(false)
    if (!res.ok) {
      const err = await res.json()
      toast.error('Gagal', { description: err.error })
      return
    }
    toast.success(`Akun "${name}" ditambahkan`)
    setName(''); setApiKey(''); setOpen(false)
    load()
  }

  async function handleDelete(id: number, accountName: string) {
    if (!confirm(`Hapus akun "${accountName}"?`)) return
    await fetch(`/api/buffer-accounts/${id}`, { method: 'DELETE' })
    toast.success('Akun dihapus')
    load()
  }

  async function handleSync(id: number) {
    const res = await fetch('/api/channels/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bufferAccountId: id }),
    })
    const data = await res.json()
    if (res.ok) {
      toast.success('Sync selesai', { description: `${data.synced} channel disinkronkan` })
    } else {
      toast.error('Sync gagal', { description: data.error })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Akun Buffer</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600 hover:bg-indigo-700">
              <Plus className="h-4 w-4 mr-2" /> Tambah Akun
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800 text-slate-100">
            <DialogHeader>
              <DialogTitle>Tambah Akun Buffer</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <Label>Nama Akun</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Akun Utama"
                  className="bg-slate-800 border-slate-700 text-slate-100" required />
              </div>
              <div className="space-y-2">
                <Label>Buffer API Key</Label>
                <Input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="buffer_pub_..."
                  className="bg-slate-800 border-slate-700 text-slate-100" required />
              </div>
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={loading}>
                {loading ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {accounts.length === 0 && (
          <p className="text-slate-400 text-center py-8">Belum ada akun Buffer. Tambahkan akun pertama Anda.</p>
        )}
        {accounts.map((acc) => (
          <Card key={acc.id} className="bg-slate-900 border-slate-800">
            <CardContent className="flex items-center gap-4 py-4">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-100">{acc.name}</span>
                  <Badge variant={acc.isActive ? 'default' : 'secondary'} className="text-xs">
                    {acc.isActive ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                </div>
                <span className="text-slate-400 text-sm font-mono">{acc.apiKey}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleSync(acc.id)}
                className="text-slate-400 hover:text-slate-100">
                <RefreshCw className="h-4 w-4 mr-1" /> Sync
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(acc.id, acc.name)}
                className="text-red-400 hover:text-red-300">
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
