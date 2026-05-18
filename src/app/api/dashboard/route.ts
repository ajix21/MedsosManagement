import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const bufferAccountId = searchParams.get('bufferAccountId')
  const where = bufferAccountId ? { bufferAccountId: parseInt(bufferAccountId) } : {}

  const today = new Date(); today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1)

  const [scheduled, sentToday, drafts, accounts, recentPosts] = await Promise.all([
    prisma.post.count({ where: { ...where, status: 'scheduled' } }),
    prisma.post.count({ where: { ...where, status: 'sent', updatedAt: { gte: today, lt: tomorrow } } }),
    prisma.post.count({ where: { ...where, status: 'draft' } }),
    prisma.bufferAccount.count({ where: { isActive: true } }),
    prisma.post.findMany({
      where: { ...where, status: 'scheduled' },
      include: { postChannels: { include: { channel: true } } },
      orderBy: { scheduledAt: 'asc' },
      take: 5,
    }),
  ])

  return NextResponse.json({ scheduled, sentToday, drafts, accounts, recentPosts })
}
