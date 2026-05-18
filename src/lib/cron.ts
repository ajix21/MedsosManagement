import cron from 'node-cron'
import { prisma } from './prisma'
import { decrypt } from './encrypt'
import { getPostAnalytics } from './buffer-client'

let initialized = false

export function initCron() {
  if (initialized) return
  initialized = true

  cron.schedule('0 */6 * * *', async () => {
    console.log('[cron] Mulai sync analytics...')
    await syncAllAnalytics()
    console.log('[cron] Sync analytics selesai')
  })
}

export async function syncAllAnalytics() {
  const accounts = await prisma.bufferAccount.findMany({ where: { isActive: true } })

  for (const account of accounts) {
    const apiKey = decrypt(account.apiKey)
    const postChannels = await prisma.postChannel.findMany({
      where: { bufferPostId: { not: null }, status: 'sent' },
      include: { post: true, channel: true },
    })

    for (const pc of postChannels) {
      if (!pc.bufferPostId) continue
      try {
        const analytics = await getPostAnalytics(apiKey, pc.bufferPostId)
        if (!analytics) continue

        await prisma.analytics.upsert({
          where: { channelId_postId: { channelId: pc.channelId, postId: pc.postId } },
          update: { ...analytics, syncedAt: new Date() },
          create: {
            channelId: pc.channelId,
            postId: pc.postId,
            date: pc.post.scheduledAt ?? new Date(),
            syncedAt: new Date(),
            ...analytics,
          },
        })

        await new Promise((r) => setTimeout(r, 500))
      } catch (err) {
        console.error(`[cron] Gagal sync analytics post ${pc.bufferPostId}:`, err)
      }
    }
  }
}
