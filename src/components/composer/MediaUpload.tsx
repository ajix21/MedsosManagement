'use client'

import { useState, useRef } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Upload, X, FileVideo } from 'lucide-react'

interface MediaFile { filename: string; filePath: string; fileType: 'image' | 'video'; fileSize: number; url: string }
interface Props { onChange: (files: MediaFile[]) => void }

export function MediaUpload({ onChange }: Props) {
  const [files, setFiles] = useState<MediaFile[]>([])
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFiles(fileList: FileList | null) {
    if (!fileList) return
    if (files.length + fileList.length > 4) {
      toast.error('Maksimal 4 file per post')
      return
    }
    setUploading(true)
    const form = new FormData()
    Array.from(fileList).forEach((f) => form.append('files', f))
    const res = await fetch('/api/media/upload', { method: 'POST', body: form })
    setUploading(false)
    if (!res.ok) {
      const err = await res.json()
      toast.error('Upload gagal', { description: err.error })
      return
    }
    const uploaded: MediaFile[] = await res.json()
    const next = [...files, ...uploaded]
    setFiles(next)
    onChange(next)
  }

  function remove(filename: string) {
    const next = files.filter((f) => f.filename !== filename)
    setFiles(next)
    onChange(next)
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-slate-300">Media <span className="text-slate-500">(maks 4 file)</span></p>
      <div className="border-2 border-dashed border-slate-700 rounded-lg p-4 text-center cursor-pointer hover:border-indigo-500 transition-colors"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files) }}>
        <Upload className="h-6 w-6 mx-auto mb-2 text-slate-500" />
        <p className="text-slate-400 text-sm">Drag &amp; drop atau klik untuk upload</p>
        <p className="text-slate-600 text-xs mt-1">Gambar (JPG/PNG/GIF/WEBP) maks 15MB · Video (MP4/MOV) maks 100MB</p>
        <input ref={inputRef} type="file" multiple
          accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime"
          className="hidden" onChange={(e) => handleFiles(e.target.files)} />
      </div>
      {uploading && <p className="text-indigo-400 text-sm">Mengupload...</p>}
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((f) => (
            <div key={f.filename} className="relative group">
              {f.fileType === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.url} alt="" className="w-20 h-20 object-cover rounded-lg border border-slate-700" />
              ) : (
                <div className="w-20 h-20 bg-slate-800 rounded-lg border border-slate-700 flex flex-col items-center justify-center gap-1">
                  <FileVideo className="h-6 w-6 text-slate-400" />
                  <span className="text-xs text-slate-500">Video</span>
                </div>
              )}
              <button onClick={() => remove(f.filename)}
                className="absolute -top-1 -right-1 bg-red-600 rounded-full p-0.5 hidden group-hover:flex">
                <X className="h-3 w-3 text-white" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
