import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session || session.user.role !== 'admin')
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { name, isActive } = await req.json()
  const account = await prisma.bufferAccount.update({
    where: { id: parseInt(params.id) },
    data: { name, isActive },
  })

  return NextResponse.json({ id: account.id, name: account.name, isActive: account.isActive })
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session || session.user.role !== 'admin')
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await prisma.bufferAccount.delete({ where: { id: parseInt(params.id) } })
  return NextResponse.json({ success: true })
}
