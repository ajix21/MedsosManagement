import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { decrypt } from '@/lib/encrypt'
import { getChannels, maskPlatform } from '@/lib/buffer-client'
import type { Platform } from '@/types'

const SUPPORTED_PLATFORMS: Platform[] = ['facebook', 'x', 'instagram', 'tiktok']

export async function POST(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { bufferAccountId } = await req.json()

  const account = await prisma.bufferAccount.findUnique({ where: { id: bufferAccountId } })
  if (!account) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 })

  const apiKey = decrypt(account.apiKey)
  let rawChannels: Awaited<ReturnType<typeof getChannels>>
  try {
    rawChannels = await getChannels(apiKey, account.organizationId)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: `Gagal ambil channels dari Buffer: ${msg}` }, { status: 502 })
  }

  let synced = 0
  for (const ch of rawChannels) {
    const platform = maskPlatform(ch.service) as Platform
    if (!SUPPORTED_PLATFORMS.includes(platform)) continue

    await prisma.channel.upsert({
      where: {
        bufferAccountId_bufferChannelId: {
          bufferAccountId: account.id,
          bufferChannelId: ch.id,
        },
      },
      update: { name: ch.name, avatarUrl: ch.avatar, timezone: ch.timezone, syncedAt: new Date() },
      create: {
        bufferAccountId: account.id,
        bufferChannelId: ch.id,
        platform,
        name: ch.name,
        avatarUrl: ch.avatar,
        timezone: ch.timezone,
        syncedAt: new Date(),
      },
    })
    synced++
  }

  return NextResponse.json({ synced })
}
