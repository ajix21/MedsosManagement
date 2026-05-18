import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const bufferAccountId = searchParams.get('bufferAccountId')

  const channels = await prisma.channel.findMany({
    where: bufferAccountId ? { bufferAccountId: parseInt(bufferAccountId) } : undefined,
    orderBy: [{ platform: 'asc' }, { name: 'asc' }],
  })

  return NextResponse.json(channels)
}
