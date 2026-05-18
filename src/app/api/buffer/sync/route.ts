import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { syncAllAnalytics } from '@/lib/cron'

export async function POST() {
  const session = await auth()
  if (!session || session.user.role !== 'admin')
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await syncAllAnalytics()
  return NextResponse.json({ success: true, syncedAt: new Date().toISOString() })
}
