import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { encrypt, maskApiKey } from '@/lib/encrypt'
import { getOrganizationId, ApiKeyError } from '@/lib/buffer-client'

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const accounts = await prisma.bufferAccount.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, apiKey: true, organizationId: true, isActive: true, createdAt: true },
  })

  return NextResponse.json(accounts.map((a) => ({ ...a, apiKey: maskApiKey(a.apiKey) })))
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session || session.user.role !== 'admin')
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { name, apiKey } = await req.json()
  if (!name || !apiKey) return NextResponse.json({ error: 'name dan apiKey wajib diisi' }, { status: 400 })

  let organizationId: string | null = null
  try {
    organizationId = await getOrganizationId(apiKey)
  } catch (err) {
    if (err instanceof ApiKeyError) {
      return NextResponse.json({ error: 'API key tidak valid atau tidak memiliki akses' }, { status: 422 })
    }
    // Error lain (network, GraphQL schema berbeda) — tetap lanjutkan simpan account
    console.warn('[buffer-accounts] Gagal ambil organizationId:', err)
  }

  const account = await prisma.bufferAccount.create({
    data: { name, apiKey: encrypt(apiKey), organizationId, createdBy: parseInt(session.user.id) },
  })

  return NextResponse.json({ id: account.id, name: account.name, organizationId }, { status: 201 })
}
