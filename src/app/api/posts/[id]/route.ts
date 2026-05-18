import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { decrypt } from '@/lib/encrypt'
import { deletePost } from '@/lib/buffer-client'

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const post = await prisma.post.findUnique({
    where: { id: parseInt(params.id) },
    include: { postChannels: true, bufferAccount: true },
  })
  if (!post) return NextResponse.json({ error: 'Post tidak ditemukan' }, { status: 404 })

  const apiKey = decrypt(post.bufferAccount.apiKey)
  for (const pc of post.postChannels) {
    if (pc.bufferPostId && pc.status === 'scheduled') {
      try { await deletePost(apiKey, pc.bufferPostId) } catch { /* ignore */ }
    }
  }

  await prisma.post.delete({ where: { id: post.id } })
  return NextResponse.json({ success: true })
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { scheduledAt } = await req.json()
  const post = await prisma.post.update({
    where: { id: parseInt(params.id) },
    data: { scheduledAt: scheduledAt ? new Date(scheduledAt) : null },
  })
  return NextResponse.json(post)
}
