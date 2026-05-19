import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { decrypt } from '@/lib/encrypt'

const BUFFER_API_URL = 'https://api.buffer.com/graphql'

async function rawGql(apiKey: string, query: string, variables?: Record<string, unknown>) {
  const res = await fetch(BUFFER_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ query, variables }),
  })
  return { status: res.status, body: await res.json() }
}

export async function GET(req: Request) {
  const session = await auth()
  if (!session || session.user.role !== 'admin')
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('bufferAccountId')
  if (!id) return NextResponse.json({ error: 'bufferAccountId required' }, { status: 400 })

  const account = await prisma.bufferAccount.findUnique({ where: { id: parseInt(id) } })
  if (!account) return NextResponse.json({ error: 'Account not found' }, { status: 404 })

  const apiKey = decrypt(account.apiKey)
  const orgId = account.organizationId

  const results: Record<string, unknown> = {}

  // Query yang sudah dikonfirmasi benar
  results['account_orgs'] = await rawGql(apiKey, `query { account { id email organizations { id name } } }`)

  // Query channels dengan format input yang benar
  results['channels_input'] = await rawGql(
    apiKey,
    `query GetChannels($input: ChannelsInput!) { channels(input: $input) { id name service avatar timezone } }`,
    { input: { organizationId: orgId } }
  )

  // Coba tanpa organizationId di input
  results['channels_input_empty'] = await rawGql(
    apiKey,
    `query GetChannels($input: ChannelsInput!) { channels(input: $input) { id name service avatar timezone } }`,
    { input: {} }
  )

  // Introspect ChannelsInput type
  results['introspect_channels_input'] = await rawGql(
    apiKey,
    `query { __type(name: "ChannelsInput") { fields { name type { name kind ofType { name } } } } }`
  )

  // Introspect Channel type (untuk tau field yang ada)
  results['introspect_channel'] = await rawGql(
    apiKey,
    `query { __type(name: "Channel") { fields { name type { name kind } } } }`
  )

  return NextResponse.json({ organizationId: orgId, results })
}
