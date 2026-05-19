import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { decrypt } from '@/lib/encrypt'
import { createPost, RateLimitError } from '@/lib/buffer-client'

interface BulkRow { content: string; platform: string; scheduled_at: string; media_url?: string }

export async function POST(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name, bufferAccountId, rows }: { name: string; bufferAccountId: number; rows: BulkRow[] } = await req.json()
  if (!rows?.length) return NextResponse.json({ error: 'Tidak ada data' }, { status: 400 })

  const account = await prisma.bufferAccount.findUnique({ where: { id: bufferAccountId } })
  if (!account) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 })

  const job = await prisma.bulkJob.create({
    data: { name, totalPosts: rows.length, createdBy: parseInt(session.user.id), status: 'processing' },
  })

  processRows(job.id, account, rows, parseInt(session.user.id)).catch(console.error)

  return NextResponse.json({ jobId: job.id }, { status: 202 })
}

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
