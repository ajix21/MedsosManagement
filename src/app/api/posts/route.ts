import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { decrypt } from '@/lib/encrypt'
import { createPost } from '@/lib/buffer-client'

export async function GET(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const bufferAccountId = searchParams.get('bufferAccountId')
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = 20

  const where = {
    ...(status ? { status: status as 'draft' | 'scheduled' | 'sent' | 'failed' } : {}),
    ...(bufferAccountId ? { bufferAccountId: parseInt(bufferAccountId) } : {}),
  }

  const [posts, total] = await Promise.all([
    prisma.post.findMany({
      where,
      include: { postChannels: { include: { channel: true } }, media: true },
      orderBy: { scheduledAt: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.post.count({ where }),
  ])

  return NextResponse.json({ posts, total, page, pages: Math.ceil(total / limit) })
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { bufferAccountId, title, content, channelIds, scheduledAt, mediaFiles, action } = body

  if (!content) return NextResponse.json({ error: 'Konten wajib diisi' }, { status: 400 })
  if (!channelIds?.length && action !== 'draft')
    return NextResponse.json({ error: 'Pilih minimal 1 channel' }, { status: 400 })

  const account = await prisma.bufferAccount.findUnique({ where: { id: bufferAccountId } })
  if (!account) return NextResponse.json({ error: 'Akun Buffer tidak ditemukan' }, { status: 404 })

  const post = await prisma.post.create({
    data: {
      bufferAccountId,
      title,
      content,
      status: action === 'draft' ? 'draft' : 'scheduled',
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      createdBy: parseInt(session.user.id),
      media: mediaFiles?.length
        ? { create: mediaFiles.map((m: { filePath: string; fileType: string; fileSize: number; url: string }) => ({
            filePath: m.filePath, fileType: m.fileType as 'image' | 'video',
            fileSize: m.fileSize, url: m.url,
          })) }
        : undefined,
    },
  })

  if (action === 'draft') return NextResponse.json(post, { status: 201 })

  const apiKey = decrypt(account.apiKey)
  const channels = await prisma.channel.findMany({ where: { id: { in: channelIds } } })
  const errors: string[] = []

  for (const channel of channels) {
    try {
      const result = await createPost(apiKey, {
        channelId: channel.bufferChannelId,
        text: content,
        dueAt: action === 'schedule' ? scheduledAt : undefined,
        mediaUrls: mediaFiles?.map((m: { url: string }) => `${process.env.NEXTAUTH_URL}${m.url}`),
      })

      if (result.__typename === 'UserError') {
        errors.push(`${channel.name}: ${result.message}`)
        await prisma.postChannel.create({
          data: { postId: post.id, channelId: channel.id, status: 'failed' },
        })
      } else {
        await prisma.postChannel.create({
          data: { postId: post.id, channelId: channel.id, bufferPostId: result.post.id, status: 'scheduled' },
        })
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      errors.push(`${channel.name}: ${message}`)
    }
  }

  if (errors.length) {
    await prisma.post.update({ where: { id: post.id }, data: { status: 'failed' } })
    return NextResponse.json({ post, errors }, { status: 207 })
  }

  return NextResponse.json(post, { status: 201 })
}
