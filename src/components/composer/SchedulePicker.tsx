'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

interface Props {
  action: 'draft' | 'schedule' | 'now'
  scheduledAt: string
  onActionChange: (a: 'draft' | 'schedule' | 'now') => void
  onScheduledAtChange: (v: string) => void
}

export function SchedulePicker({ action, scheduledAt, onActionChange, onScheduledAtChange }: Props) {
  const minDate = new Date(Date.now() + 5 * 60 * 1000).toISOString().slice(0, 16)
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {(['now', 'schedule', 'draft'] as const).map((a) => (
          <Button key={a} type="button" variant={action === a ? 'default' : 'outline'} size="sm"
            onClick={() => onActionChange(a)}
            className={action === a ? 'bg-indigo-600 hover:bg-indigo-700' : 'border-slate-700 text-slate-300'}>
            {{ now: 'Post Sekarang', schedule: 'Jadwalkan', draft: 'Simpan Draft' }[a]}
          </Button>
        ))}
      </div>
      {action === 'schedule' && (
        <div className="space-y-1">
          <Label className="text-slate-300 text-sm">Waktu Posting</Label>
          <Input type="datetime-local" value={scheduledAt} min={minDate}
            onChange={(e) => onScheduledAtChange(e.target.value)}
            className="bg-slate-800 border-slate-700 text-slate-100 w-60" required />
        </div>
      )}
    </div>
  )
}
