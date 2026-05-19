import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { decrypt } from '@/lib/encrypt'
import { getPostStatus } from '@/lib/buffer-client'

export async function POST() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const accounts = await prisma.bufferAccount.findMany({ where: { isActive: true } })
  let updated = 0

  for (const account of accounts) {
    const apiKey = decrypt(account.apiKey)

    // Ambil semua PostChannel yang masih 'scheduled' dan punya bufferPostId
    const pendingChannels = await prisma.postChannel.findMany({
      where: {
        status: 'scheduled',
        bufferPostId: { not: null },
        post: { bufferAccountId: account.id },
      },
      include: { post: true },
    })

    for (const pc of pendingChannels) {
      if (!pc.bufferPostId) continue

      const bufferStatus = await getPostStatus(apiKey, pc.bufferPostId)
      if (!bufferStatus) continue

      if (bufferStatus === 'sent') {
        await prisma.postChannel.update({
          where: { id: pc.id },
          data: { status: 'sent', sentAt: new Date() },
        })

        // Jika semua channel post ini sudah sent, update post juga
        const remaining = await prisma.postChannel.count({
          where: { postId: pc.postId, status: { not: 'sent' } },
        })
        if (remaining === 0) {
          await prisma.post.update({ where: { id: pc.postId }, data: { status: 'sent' } })
        }
        updated++
      } else if (bufferStatus === 'error' || bufferStatus === 'failed') {
        await prisma.postChannel.update({ where: { id: pc.id }, data: { status: 'failed' } })
        await prisma.post.update({ where: { id: pc.postId }, data: { status: 'failed' } })
        updated++
      }
    }
  }

  return NextResponse.json({ updated })
}
