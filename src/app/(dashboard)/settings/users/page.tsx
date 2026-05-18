'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Trash2 } from 'lucide-react'

interface User { id: number; name: string; email: string; role: string; createdAt: string }

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [name, setName] = useState(''); const [email, setEmail] = useState('')
  const [password, setPassword] = useState(''); const [role, setRole] = useState('member')
  const [open, setOpen] = useState(false); const [loading, setLoading] = useState(false)

  async function load() {
    const res = await fetch('/api/users')
    if (res.ok) setUsers(await res.json())
  }

  useEffect(() => { load() }, [])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault(); setLoading(true)
    const res = await fetch('/api/users', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role }),
    })
    setLoading(false)
    if (!res.ok) { const err = await res.json(); toast.error('Gagal', { description: err.error }); return }
    toast.success('User ditambahkan')
    setName(''); setEmail(''); setPassword(''); setRole('member'); setOpen(false); load()
  }

  async function handleDelete(id: number, userName: string) {
    if (!confirm(`Hapus user "${userName}"?`)) return
    const res = await fetch(`/api/users/${id}`, { method: 'DELETE' })
    if (!res.ok) { const err = await res.json(); toast.error('Gagal', { description: err.error }); return }
    toast.success('User dihapus'); load()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Kelola User</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600 hover:bg-indigo-700"><Plus className="h-4 w-4 mr-2" /> Tambah User</Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800 text-slate-100">
            <DialogHeader><DialogTitle>Tambah User Baru</DialogTitle></DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2"><Label>Nama</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required className="bg-slate-800 border-slate-700 text-slate-100" /></div>
              <div className="space-y-2"><Label>Email</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="bg-slate-800 border-slate-700 text-slate-100" /></div>
              <div className="space-y-2"><Label>Password</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="bg-slate-800 border-slate-700 text-slate-100" /></div>
              <div className="space-y-2"><Label>Role</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 text-slate-100">
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select></div>
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={loading}>
                {loading ? 'Menyimpan...' : 'Simpan'}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="space-y-3">
        {users.map((u) => (
          <Card key={u.id} className="bg-slate-900 border-slate-800">
            <CardContent className="flex items-center gap-4 py-4">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{u.name}</span>
                  <Badge variant={u.role === 'admin' ? 'default' : 'secondary'} className="text-xs">{u.role}</Badge>
                </div>
                <span className="text-slate-400 text-sm">{u.email}</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(u.id, u.name)}
                className="text-red-400 hover:text-red-300"><Trash2 className="h-4 w-4" /></Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
