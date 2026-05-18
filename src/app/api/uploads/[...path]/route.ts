import { NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { join } from 'path'

const MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
  gif: 'image/gif', webp: 'image/webp', mp4: 'video/mp4', mov: 'video/quicktime',
}

export async function GET(_: Request, { params }: { params: { path: string[] } }) {
  const filePath = join(process.cwd(), 'uploads', ...params.path)
  try {
    const file = await readFile(filePath)
    const ext = filePath.split('.').pop()?.toLowerCase() ?? ''
    const mimeType = MIME_TYPES[ext] ?? 'application/octet-stream'
    return new NextResponse(file, { headers: { 'Content-Type': mimeType } })
  } catch {
    return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 404 })
  }
}
