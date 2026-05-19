# Media URL Input — Design Spec
**Date:** 2026-05-19  
**Status:** Approved

## Problem
Buffer API harus mengambil gambar dari URL publik untuk memproses post. Upload lokal ke `localhost:3000/uploads/...` tidak bisa diakses dari server Buffer, sehingga post dengan media selalu gagal.

## Solution
Ganti komponen upload file dengan input URL langsung. User paste URL gambar/video dari internet; URL dikirim langsung ke Buffer API tanpa perantara.

---

## Architecture

### Komponen dihapus
- `src/app/api/media/upload/route.ts` — upload ke filesystem lokal
- `src/app/api/uploads/[...path]/route.ts` — serve file statis dari `uploads/`

### Komponen diubah

#### `src/components/composer/MediaUpload.tsx`
- Hapus seluruh logika `fetch('/api/media/upload')`
- State: `urls: string[]` (maks 4 item)
- UI:
  - Input field untuk paste URL (http/https)
  - Tombol "Tambah" untuk append ke list
  - Thumbnail preview inline untuk tipe image (ditampilkan via `<img src={url}>`)
  - Icon video untuk URL video
  - Tombol ✕ hapus per item
- Validasi: URL harus dimulai dengan `http://` atau `https://`
- Deteksi fileType: `video` jika URL mengandung `.mp4` atau `.mov`, selainnya `image`
- Output ke parent: `onChange(files)` dengan shape `{ url: string; fileType: 'image' | 'video' }[]`

#### `src/app/(dashboard)/composer/page.tsx`
- Tipe state `mediaFiles` diubah dari `unknown[]` ke `{ url: string; fileType: 'image' | 'video' }[]`
- Tidak ada perubahan lain

#### `src/app/api/posts/route.ts`
- Assets dibangun dari URL langsung (tanpa prefix `NEXTAUTH_URL`):
  ```ts
  assets: mediaFiles?.length
    ? mediaFiles.map(m => m.fileType === 'video'
        ? { video: { url: m.url } }
        : { image: { url: m.url } })
    : undefined
  ```

#### `src/app/api/bulk/route.ts`
- Sama seperti posts/route.ts: hapus prefix `NEXTAUTH_URL` jika ada

### Database
Tidak ada migrasi schema. Field `PostMedia.filePath` diisi dengan URL, `fileSize` diisi `0`.

---

## Data Flow

```
User paste URL → MediaUpload state → Composer state → POST /api/posts
→ createPost(apiKey, { assets: [{ image: { url } }] }) → Buffer API ✓
```

---

## Error Handling
- URL kosong atau tidak diawali `http`/`https`: ditolak di sisi client, tidak dikirim ke API
- URL tidak bisa diakses oleh Buffer: Buffer mengembalikan `MutationError` yang ditangkap route dan ditampilkan di toast
- Preview gambar gagal load: `<img onError>` hide preview, tampilkan placeholder

---

## Out of Scope
- Validasi apakah URL benar-benar mengarah ke gambar/video (cukup format URL)
- Upload file dari device (bisa ditambah di iterasi berikutnya dengan Cloudinary)
- Bulk post media URL (ditangani di iterasi terpisah)
