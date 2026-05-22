const BUFFER_API_URL = 'https://api.buffer.com/graphql'

export class RateLimitError extends Error {
  constructor(message: string, public retryAfter: number) {
    super(message)
    this.name = 'RateLimitError'
  }
}

export function maskPlatform(platform: string): string {
  const p = platform.toLowerCase()
  if (p === 'twitter' || p === 'x' || p.startsWith('twitter')) return 'x'
  if (p.startsWith('facebook') || p === 'fb') return 'facebook'
  if (p.startsWith('instagram') || p === 'ig') return 'instagram'
  if (p.startsWith('tiktok')) return 'tiktok'
  return p
}

export class ApiKeyError extends Error {
  constructor(message: string, public status: number) {
    super(message)
    this.name = 'ApiKeyError'
  }
}

async function gql<T>(apiKey: string, query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await fetch(BUFFER_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ query, variables }),
  })

  if (res.status === 429) {
    const retryAfter = parseInt(res.headers.get('Retry-After') ?? '60', 10)
    throw new RateLimitError('Buffer API rate limit tercapai', retryAfter)
  }

  if (res.status === 401 || res.status === 403) {
    throw new ApiKeyError(`Buffer API error: ${res.status} ${res.statusText}`, res.status)
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Buffer API error: ${res.status} ${res.statusText} — ${body}`)
  }

  const json = await res.json()
  if (json.errors?.length) throw new Error(json.errors[0].message)
  return json.data as T
}

// Query yang benar berdasarkan schema Buffer API aktual:
// - organizations nested di bawah account
// - channels butuh input: { organizationId }
export async function getOrganizationId(apiKey: string): Promise<string | null> {
  const d = await gql<{ account: { organizations: Array<{ id: string }> } }>(
    apiKey,
    `query { account { organizations { id } } }`
  )
  return d.account?.organizations?.[0]?.id ?? null
}

export async function getOrganizations(apiKey: string) {
  const d = await gql<{ account: { organizations: Array<{ id: string; name: string }> } }>(
    apiKey,
    `query { account { organizations { id name } } }`
  )
  return d.account?.organizations ?? []
}

export async function getChannels(apiKey: string, organizationId: string | null) {
  const data = await gql<{
    channels: Array<{ id: string; name: string; service: string; avatar: string; timezone: string }>
  }>(
    apiKey,
    `query GetChannels($input: ChannelsInput!) {
      channels(input: $input) { id name service avatar timezone }
    }`,
    { input: { organizationId } }
  )
  return data.channels
}

export type SchedulingType = 'notification' | 'automatic'
export type ShareMode = 'addToQueue' | 'shareNow' | 'shareNext' | 'customScheduled' | 'recommendedTime'

export interface AssetInput {
  image?: { url: string }
  video?: { url: string; thumbnail?: string }
}

export interface CreatePostInput {
  channelId: string
  text: string
  schedulingType: SchedulingType
  mode: ShareMode
  dueAt?: string
  assets?: AssetInput[]
  metadata?: {
    instagram?: {
      type: 'post' | 'story' | 'reel'
      shouldShareToFeed?: boolean
      firstComment?: string
    }
  }
}

export async function createPost(apiKey: string, input: CreatePostInput) {
  const data = await gql<{
    createPost:
      | { __typename: 'PostActionSuccess'; post: { id: string; status: string; dueAt: string } }
      | { __typename: 'MutationError'; message: string }
  }>(
    apiKey,
    `mutation CreatePost($input: CreatePostInput!) {
      createPost(input: $input) {
        __typename
        ... on PostActionSuccess { post { id status dueAt } }
        ... on MutationError { message }
      }
    }`,
    { input }
  )
  return data.createPost
}

export async function deletePost(apiKey: string, postId: string) {
  await gql(
    apiKey,
    `mutation DeletePost($postId: String!) { deletePost(postId: $postId) { success } }`,
    { postId }
  )
}

export async function updatePostSchedule(apiKey: string, postId: string, dueAt: string) {
  const data = await gql<{
    updatePost:
      | { __typename: 'PostActionSuccess'; post: { id: string; dueAt: string } }
      | { __typename: 'MutationError'; message: string }
  }>(
    apiKey,
    `mutation UpdatePost($postId: String!, $input: UpdatePostInput!) {
      updatePost(postId: $postId, input: $input) {
        __typename
        ... on PostActionSuccess { post { id dueAt } }
        ... on MutationError { message }
      }
    }`,
    { postId, input: { dueAt } }
  )
  return data.updatePost
}

export async function getPostStatus(apiKey: string, postId: string): Promise<string | null> {
  try {
    const data = await gql<{ post: { status: string } | null }>(
      apiKey,
      `query GetPost($input: PostInput!) { post(input: $input) { status } }`,
      { input: { id: postId } }
    )
    return data.post?.status ?? null
  } catch {
    return null
  }
}

export async function getPostAnalytics(apiKey: string, postId: string) {
  const data = await gql<{
    post: {
      analytics: {
        impressions: number; reach: number; likes: number
        comments: number; shares: number; clicks: number
      }
    }
  }>(
    apiKey,
    `query GetPostAnalytics($input: PostInput!) {
      post(input: $input) {
        analytics { impressions reach likes comments shares clicks }
      }
    }`,
    { input: { id: postId } }
  )
  return data.post?.analytics ?? null
}
