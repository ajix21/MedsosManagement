'use client'

import { useState } from 'react'
import { X, ImageIcon, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export interface MediaFile {
  url: string
  fileType: 'image' | 'video'
}

interface Props { onChange: (files: MediaFile[]) => void }

function detectType(url: string): 'image' | 'video' {
  const lower = url.toLowerCase()
  if (lower.includes('.mp4') || lower.includes('.mov') || lower.includes('.webm')) return 'video'
  return 'image'
}

export function MediaUpload({ onChange }: Props) {
  const [urls, setUrls] = useState<MediaFile[]>([])
  const [input, setInput] = useState('')
  const [error, setError] = useState('')

  function add() {
    const trimmed = input.trim()
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      setError('URL harus diawali dengan http:// atau https://')
      return
    }
    if (urls.length >= 4) { setError('Maksimal 4 media per post'); return }
    const next = [...urls, { url: trimmed, fileType: detectType(trimmed) }]
    setUrls(next)
    onChange(next)
    setInput('')
    setError('')
  }

  function remove(idx: number) {
    const next = urls.filter((_, i) => i !== idx)
    setUrls(next)
    onChange(next)
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter') { e.preventDefault(); add() }
  }

  function handleBlur() {
    if (input.trim().startsWith('http')) add()
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-slate-300">
        Media URL <span className="text-slate-500">(maks 4 · tekan Enter atau klik + untuk menambahkan)</span>
      </p>
      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => { setInput(e.target.value); setError('') }}
          onKeyDown={handleKey}
          onBlur={handleBlur}
          placeholder="https://example.com/image.jpg"
          className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 flex-1"
        />
        <Button
          type="button"
          onClick={add}
          disabled={!input.trim() || urls.length >= 4}
          className="bg-indigo-600 hover:bg-indigo-700 px-3"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      {error && <p className="text-red-400 text-xs">{error}</p>}
      {urls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {urls.map((f, idx) => (
            <div key={idx} className="relative group">
              {f.fileType === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={f.url}
                  alt=""
                  className="w-20 h-20 object-cover rounded-lg border border-slate-700"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                />
              ) : (
                <div className="w-20 h-20 bg-slate-800 rounded-lg border border-slate-700 flex items-center justify-center">
                  <ImageIcon className="h-6 w-6 text-slate-400" />
                </div>
              )}
              <button
                type="button"
                onClick={() => remove(idx)}
                className="absolute -top-1 -right-1 bg-red-600 rounded-full p-0.5 hidden group-hover:flex"
              >
                <X className="h-3 w-3 text-white" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
