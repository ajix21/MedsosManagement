import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const isSelf = session.user.id === params.id
  const isAdmin = session.user.role === 'admin'
  if (!isSelf && !isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { name, email, password, role } = await req.json()
  const data: Record<string, unknown> = { name, email }
  if (password) data.passwordHash = await bcrypt.hash(password, 12)
  if (isAdmin && role) data.role = role
  const user = await prisma.user.update({
    where: { id: parseInt(params.id) },
    data,
    select: { id: true, name: true, email: true, role: true },
  })
  return NextResponse.json(user)
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session || session.user.role !== 'admin')
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (session.user.id === params.id)
    return NextResponse.json({ error: 'Tidak dapat menghapus akun sendiri' }, { status: 400 })
  await prisma.user.delete({ where: { id: parseInt(params.id) } })
  return NextResponse.json({ success: true })
}
