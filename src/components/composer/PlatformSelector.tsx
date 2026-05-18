'use client'

import { type Channel, type Platform, PLATFORM_COLORS, PLATFORM_LABELS } from '@/types'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'

interface Props {
  channels: Channel[]
  selected: number[]
  onChange: (ids: number[]) => void
  charCount: number
}

export function PlatformSelector({ channels, selected, onChange }: Props) {
  function toggle(id: number) {
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id])
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-slate-300">Target Platform</p>
      <div className="flex flex-wrap gap-2">
        {channels.map((ch) => {
          const isSelected = selected.includes(ch.id)
          const color = PLATFORM_COLORS[ch.platform as Platform]
          return (
            <button key={ch.id} type="button" onClick={() => toggle(ch.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${
                isSelected ? 'border-indigo-500 bg-indigo-950' : 'border-slate-700 bg-slate-800'
              }`}>
              <Avatar className="h-5 w-5">
                <AvatarImage src={ch.avatarUrl ?? ''} />
                <AvatarFallback style={{ background: color }} className="text-white text-xs">
                  {ch.platform[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm text-slate-200">{ch.name}</span>
              <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                {PLATFORM_LABELS[ch.platform as Platform]}
              </Badge>
            </button>
          )
        })}
        {!channels.length && (
          <p className="text-slate-500 text-sm">Belum ada channel. Sync channel di Settings → Akun Buffer.</p>
        )}
      </div>
    </div>
  )
}
