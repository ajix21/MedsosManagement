'use client'

import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function ProfilePage() {
  const { data: session, update } = useSession()
  const [name, setName] = useState(session?.user?.name ?? '')
  const [email, setEmail] = useState(session?.user?.email ?? '')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true)
    const body: Record<string, string> = { name, email }
    if (password) body.password = password
    const res = await fetch(`/api/users/${session?.user?.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    setLoading(false)
    if (!res.ok) { const err = await res.json(); toast.error('Gagal', { description: err.error }); return }
    await update({ name, email })
    toast.success('Profil diperbarui'); setPassword('')
  }

  return (
    <div className="max-w-md space-y-6">
      <h1 className="text-2xl font-bold">Profil Saya</h1>
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader><CardTitle className="text-lg">Informasi Akun</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2"><Label>Nama</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required className="bg-slate-800 border-slate-700 text-slate-100" /></div>
            <div className="space-y-2"><Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="bg-slate-800 border-slate-700 text-slate-100" /></div>
            <div className="space-y-2">
              <Label>Password Baru <span className="text-slate-500">(kosongkan jika tidak ingin ganti)</span></Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-slate-800 border-slate-700 text-slate-100" /></div>
            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700" disabled={loading}>
              {loading ? 'Menyimpan...' : 'Simpan Perubahan'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
