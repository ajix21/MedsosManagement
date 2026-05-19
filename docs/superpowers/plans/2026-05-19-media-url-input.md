# Media URL Input Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ganti komponen upload file lokal dengan input URL publik agar media bisa diakses oleh Buffer API.

**Architecture:** `MediaUpload` diganti menjadi URL input list. URL dikirim langsung ke Buffer API tanpa prefix localhost. Route upload lokal dihapus.

**Tech Stack:** Next.js 14, React, TypeScript, Buffer GraphQL API

---

### Task 1: Update MediaUpload — ganti file upload dengan URL input

**Files:**
- Modify: `src/components/composer/MediaUpload.tsx`

- [ ] **Step 1: Tulis ulang komponen MediaUpload**

Ganti seluruh isi file dengan kode berikut:

```tsx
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

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-slate-300">
        Media URL <span className="text-slate-500">(maks 4, URL publik)</span>
      </p>
      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => { setInput(e.target.value); setError('') }}
          onKeyDown={handleKey}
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
```

- [ ] **Step 2: Commit**

```bash
git add src/components/composer/MediaUpload.tsx
git commit -m "feat: replace file upload with URL input in MediaUpload"
```

---

### Task 2: Update Composer page — perbaiki tipe mediaFiles

**Files:**
- Modify: `src/app/(dashboard)/composer/page.tsx`

- [ ] **Step 1: Update import dan tipe state**

Ubah baris import MediaUpload dan tipe state:

```tsx
// Baris import — tambahkan tipe MediaFile
import { MediaUpload, type MediaFile } from '@/components/composer/MediaUpload'
```

Ubah tipe state `mediaFiles`:
```tsx
// Ganti:
const [mediaFiles, setMediaFiles] = useState<unknown[]>([])
// Menjadi:
const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([])
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\(dashboard\)/composer/page.tsx
git commit -m "feat: update composer mediaFiles type to MediaFile[]"
```

---

### Task 3: Update posts route — hapus prefix NEXTAUTH_URL

**Files:**
- Modify: `src/app/api/posts/route.ts`

- [ ] **Step 1: Ganti assetList agar pakai URL langsung**

Cari dan ganti blok `assetList`:

```ts
// Ganti SELURUH blok ini:
const assetList = mediaFiles?.length
  ? mediaFiles.map((m: { url: string; fileType: string }) =>
      m.fileType === 'video'
        ? { video: { url: `${process.env.NEXTAUTH_URL}${m.url}` } }
        : { image: { url: `${process.env.NEXTAUTH_URL}${m.url}` } }
    )
  : undefined

// Menjadi:
const assetList = mediaFiles?.length
  ? mediaFiles.map((m: { url: string; fileType: string }) =>
      m.fileType === 'video'
        ? { video: { url: m.url } }
        : { image: { url: m.url } }
    )
  : undefined
```

- [ ] **Step 2: Perbaiki penyimpanan media ke database**

Cari dan ganti blok `media:` di dalam `prisma.post.create`:

```ts
// Ganti:
media: mediaFiles?.length
  ? { create: mediaFiles.map((m: { filePath: string; fileType: string; fileSize: number; url: string }) => ({
      filePath: m.filePath, fileType: m.fileType as 'image' | 'video',
      fileSize: m.fileSize, url: m.url,
    })) }
  : undefined,

// Menjadi:
media: mediaFiles?.length
  ? { create: mediaFiles.map((m: { url: string; fileType: string }) => ({
      filePath: m.url, fileType: m.fileType as 'image' | 'video',
      fileSize: 0, url: m.url,
    })) }
  : undefined,
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/posts/route.ts
git commit -m "fix: use direct URL for media assets, remove localhost prefix"
```

---

### Task 4: Fix bulk route — result types, assets, Instagram metadata

**Files:**
- Modify: `src/app/api/bulk/route.ts`

- [ ] **Step 1: Tulis ulang fungsi processRows**

Ganti seluruh fungsi `processRows`:

```ts
async function processRows(
  jobId: number,
  account: { id: number; apiKey: string },
  rows: BulkRow[],
  userId: number
) {
  const apiKey = decrypt(account.apiKey)
  let processed = 0

  for (const row of rows) {
    try {
      const channel = await prisma.channel.findFirst({
        where: { bufferAccountId: account.id, platform: row.platform as 'facebook' | 'x' | 'instagram' | 'tiktok' },
      })
      if (!channel) throw new Error(`Channel ${row.platform} tidak ditemukan`)

      const post = await prisma.post.create({
        data: {
          bufferAccountId: account.id, content: row.content,
          status: 'scheduled', scheduledAt: new Date(row.scheduled_at),
          bulkJobId: jobId, createdBy: userId,
        },
      })

      const result = await createPost(apiKey, {
        channelId: channel.bufferChannelId,
        text: row.content,
        schedulingType: 'automatic',
        mode: 'customScheduled',
        dueAt: new Date(row.scheduled_at).toISOString(),
        assets: row.media_url ? [{ image: { url: row.media_url } }] : undefined,
        ...(channel.platform === 'instagram' && {
          metadata: { instagram: { type: 'post' as const, shouldShareToFeed: true } },
        }),
      })

      if (!result || result.__typename !== 'PostActionSuccess') {
        const msg = (result as { message?: string })?.message ?? 'Unknown error'
        throw new Error(msg)
      }

      await prisma.postChannel.create({
        data: { postId: post.id, channelId: channel.id, bufferPostId: result.post.id, status: 'scheduled' },
      })

      processed++
      await prisma.bulkJob.update({ where: { id: jobId }, data: { processedPosts: processed } })
      await new Promise((r) => setTimeout(r, 1000))
    } catch (err) {
      if (err instanceof RateLimitError) {
        await new Promise((r) => setTimeout(r, err.retryAfter * 1000))
      }
      console.error('Bulk row gagal:', err)
    }
  }

  await prisma.bulkJob.update({
    where: { id: jobId },
    data: { status: processed === rows.length ? 'done' : 'failed' },
  })
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/bulk/route.ts
git commit -m "fix: update bulk route to use correct Buffer API result types and Instagram metadata"
```

---

### Task 5: Hapus route upload lokal yang tidak dipakai

**Files:**
- Delete: `src/app/api/media/upload/route.ts`
- Delete: `src/app/api/uploads/[...path]/route.ts`

- [ ] **Step 1: Hapus kedua file**

```bash
git rm src/app/api/media/upload/route.ts
git rm "src/app/api/uploads/[...path]/route.ts"
```

- [ ] **Step 2: Commit**

```bash
git commit -m "chore: remove unused local media upload routes"
```

---

### Task 6: Verifikasi end-to-end

- [ ] **Step 1: Jalankan dev server**

```bash
npm run dev
```

- [ ] **Step 2: Buka Composer, tambahkan URL gambar publik**

Gunakan URL: `https://pbs.twimg.com/media/GRvS_WXagAArjsq?format=jpg&name=small`

Pastikan:
- Thumbnail preview muncul
- Tidak ada error di console

- [ ] **Step 3: Submit post ke channel Instagram**

Pilih channel, isi teks, klik "Post Sekarang".

Pastikan:
- Toast sukses muncul
- Post masuk ke antrian Buffer (cek di Buffer dashboard)
- Tidak ada error di terminal Next.js

- [ ] **Step 4: Test edge cases**

  a. URL tidak valid (tanpa http) → harus muncul pesan error di bawah input  
  b. Lebih dari 4 URL → harus ditolak dengan pesan "Maksimal 4 media per post"  
  c. Post tanpa media → harus tetap berhasil

- [ ] **Step 5: Final commit jika ada perubahan kecil**

```bash
git add -A
git commit -m "feat: complete media URL input implementation"
```
