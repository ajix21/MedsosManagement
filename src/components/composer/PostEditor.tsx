'use client'

import { useState, useEffect } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { PLATFORM_CHAR_LIMITS, type Platform } from '@/types'

interface Props { value: string; onChange: (v: string) => void; selectedPlatforms: string[] }

export function PostEditor({ value, onChange, selectedPlatforms }: Props) {
  const [activeLimit, setActiveLimit] = useState(63206)

  useEffect(() => {
    if (!selectedPlatforms.length) { setActiveLimit(63206); return }
    const limits = selectedPlatforms.map((p) => PLATFORM_CHAR_LIMITS[p as Platform] ?? 63206)
    setActiveLimit(Math.min(...limits))
  }, [selectedPlatforms])

  const remaining = activeLimit - value.length
  const isOverLimit = remaining < 0

  return (
    <div className="space-y-1">
      <Textarea value={value} onChange={(e) => onChange(e.target.value)}
        placeholder="Tulis konten postingan..."
        className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 min-h-36 resize-none" />
      <div className="flex justify-end">
        <span className={`text-xs ${isOverLimit ? 'text-red-400' : remaining < 20 ? 'text-yellow-400' : 'text-slate-500'}`}>
          {remaining} karakter tersisa
        </span>
      </div>
    </div>
  )
}
