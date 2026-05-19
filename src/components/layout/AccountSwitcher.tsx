'use client'
import { useEffect, useState } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

interface Account { id: number; name: string }

export function AccountSwitcher() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [selected, setSelected] = useState<string>('')

  useEffect(() => {
    fetch('/api/buffer-accounts')
      .then((r) => r.json())
      .then((data: Account[]) => {
        setAccounts(data)
        if (!data.length) return
        const saved = localStorage.getItem('activeAccountId')
        const activeId = saved ?? String(data[0].id)
        setSelected(activeId)
        // Simpan dan dispatch supaya semua halaman (Composer, Dashboard, dll) langsung load
        localStorage.setItem('activeAccountId', activeId)
        window.dispatchEvent(new CustomEvent('accountChanged', { detail: { accountId: activeId } }))
      })
      .catch(() => {})
  }, [])

  function handleChange(value: string) {
    setSelected(value)
    localStorage.setItem('activeAccountId', value)
    window.dispatchEvent(new CustomEvent('accountChanged', { detail: { accountId: value } }))
  }

  if (!accounts.length) return null

  return (
    <Select value={selected} onValueChange={handleChange}>
      <SelectTrigger className="w-44 bg-slate-800 border-slate-700 text-slate-100 text-sm h-8">
        <SelectValue placeholder="Pilih akun" />
      </SelectTrigger>
      <SelectContent className="bg-slate-800 border-slate-700 text-slate-100">
        {accounts.map((acc) => (
          <SelectItem key={acc.id} value={String(acc.id)} className="focus:bg-slate-700">
            <div className="flex items-center gap-2">
              <Avatar className="h-5 w-5">
                <AvatarFallback className="bg-indigo-600 text-white text-xs">
                  {acc.name[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="truncate max-w-28">{acc.name}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
