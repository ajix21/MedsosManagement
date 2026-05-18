import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { randomUUID } from 'crypto'

const UPLOAD_DIR = join(process.cwd(), 'uploads')
const MAX_IMAGE_SIZE = 15 * 1024 * 1024
const MAX_VIDEO_SIZE = 100 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime']

export async function POST(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const files = formData.getAll('files') as File[]

  if (!files.length) return NextResponse.json({ error: 'Tidak ada file' }, { status: 400 })
  if (files.length > 4) return NextResponse.json({ error: 'Maksimal 4 file per post' }, { status: 400 })

  await mkdir(UPLOAD_DIR, { recursive: true })
  const results = []

  for (const file of files) {
    const isImage = ALLOWED_IMAGE_TYPES.includes(file.type)
    const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type)
    if (!isImage && !isVideo)
      return NextResponse.json({ error: `Tipe file tidak didukung: ${file.type}` }, { status: 400 })

    const maxSize = isImage ? MAX_IMAGE_SIZE : MAX_VIDEO_SIZE
    if (file.size > maxSize) {
      const limitMB = isImage ? 15 : 100
      return NextResponse.json({ error: `File "${file.name}" melebihi batas ${limitMB}MB` }, { status: 400 })
    }

    const ext = file.name.split('.').pop()
    const filename = `${randomUUID()}.${ext}`
    const filePath = join(UPLOAD_DIR, filename)
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(filePath, buffer)

    results.push({
      filename,
      filePath: `uploads/${filename}`,
      fileType: isImage ? 'image' : 'video',
      fileSize: file.size,
      url: `/uploads/${filename}`,
    })
  }

  return NextResponse.json(results, { status: 201 })
}
