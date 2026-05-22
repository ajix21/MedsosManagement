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

  results['enum_scheduling_type'] = await rawGql(
    apiKey, `query { __type(name: "SchedulingType") { enumValues { name } } }`
  )
  results['enum_share_mode'] = await rawGql(
    apiKey, `query { __type(name: "ShareMode") { enumValues { name } } }`
  )
  results['introspect_asset_input'] = await rawGql(
    apiKey, `query { __type(name: "AssetInput") { inputFields { name type { name kind ofType { name } } } } }`
  )
  results['introspect_image_asset'] = await rawGql(
    apiKey, `query { __type(name: "ImageAssetInput") { inputFields { name type { name kind ofType { name } } } } }`
  )
  results['introspect_video_asset'] = await rawGql(
    apiKey, `query { __type(name: "VideoAssetInput") { inputFields { name type { name kind ofType { name } } } } }`
  )
  results['introspect_create_post_input'] = await rawGql(
    apiKey, `query { __type(name: "CreatePostInput") { inputFields { name type { name kind ofType { name kind } } } } }`
  )

  results['introspect_post_action_payload'] = await rawGql(
    apiKey, `query { __type(name: "PostActionPayload") { possibleTypes { name } } }`
  )

  results['introspect_post_action_success'] = await rawGql(
    apiKey, `query { __type(name: "PostActionSuccess") { fields { name type { name kind ofType { name kind ofType { name } } } } } }`
  )

  results['introspect_mutation_error'] = await rawGql(
    apiKey, `query { __type(name: "MutationError") { fields { name type { name } } } }`
  )

  results['introspect_post_input_metadata'] = await rawGql(
    apiKey, `query { __type(name: "PostInputMetaData") { inputFields { name type { name kind ofType { name kind } } } } }`
  )

  return NextResponse.json({ organizationId: orgId, results })
}
