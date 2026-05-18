import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const bufferAccountId = searchParams.get('bufferAccountId')
  const platform = searchParams.get('platform')
  const days = parseInt(searchParams.get('days') ?? '30')

  const fromDate = new Date()
  fromDate.setDate(fromDate.getDate() - days)

  const channels = await prisma.channel.findMany({
    where: {
      ...(bufferAccountId ? { bufferAccountId: parseInt(bufferAccountId) } : {}),
      ...(platform ? { platform: platform as 'facebook' | 'x' | 'instagram' | 'tiktok' } : {}),
    },
  })

  const channelIds = channels.map((c) => c.id)

  const analytics = await prisma.analytics.findMany({
    where: { channelId: { in: channelIds }, date: { gte: fromDate } },
    include: { channel: true },
    orderBy: { date: 'asc' },
  })

  const topPosts = await prisma.analytics.findMany({
    where: { channelId: { in: channelIds }, postId: { not: null } },
    include: { channel: true },
    orderBy: [{ likes: 'desc' }, { comments: 'desc' }],
    take: 5,
  })

  const summary = channels.map((ch) => {
    const chAnalytics = analytics.filter((a) => a.channelId === ch.id)
    return {
      channel: ch,
      totals: {
        impressions: chAnalytics.reduce((s, a) => s + a.impressions, 0),
        reach: chAnalytics.reduce((s, a) => s + a.reach, 0),
        likes: chAnalytics.reduce((s, a) => s + a.likes, 0),
        comments: chAnalytics.reduce((s, a) => s + a.comments, 0),
        shares: chAnalytics.reduce((s, a) => s + a.shares, 0),
        clicks: chAnalytics.reduce((s, a) => s + a.clicks, 0),
      },
    }
  })

  return NextResponse.json({ analytics, summary, topPosts })
}
