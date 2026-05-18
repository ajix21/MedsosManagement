import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const job = await prisma.bulkJob.findUnique({ where: { id: parseInt(params.id) } })
  if (!job) return NextResponse.json({ error: 'Job tidak ditemukan' }, { status: 404 })
  return NextResponse.json(job)
}
