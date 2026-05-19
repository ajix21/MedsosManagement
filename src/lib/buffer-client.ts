const BUFFER_API_URL = 'https://api.buffer.com/graphql'

export class RateLimitError extends Error {
  constructor(message: string, public retryAfter: number) {
    super(message)
    this.name = 'RateLimitError'
  }
}

export function maskPlatform(platform: string): string {
  const map: Record<string, string> = { twitter: 'x', facebook: 'facebook', instagram: 'instagram', tiktok: 'tiktok' }
  return map[platform.toLowerCase()] ?? platform.toLowerCase()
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

  if (!res.ok) throw new Error(`Buffer API error: ${res.status} ${res.statusText}`)

  const json = await res.json()
  if (json.errors?.length) throw new Error(json.errors[0].message)
  return json.data as T
}

// Coba beberapa variasi query untuk dapat organization ID
export async function getOrganizationId(apiKey: string): Promise<string | null> {
  // Variasi 1: query langsung ke organizations
  try {
    const d = await gql<{ organizations: Array<{ id: string }> }>(apiKey, `query { organizations { id } }`)
    if (d.organizations?.[0]?.id) return d.organizations[0].id
  } catch (e) {
    if (e instanceof ApiKeyError) throw e
  }

  // Variasi 2: nested di bawah account
  try {
    const d = await gql<{ account: { organizations: Array<{ id: string }> } }>(
      apiKey,
      `query { account { organizations { id } } }`
    )
    if (d.account?.organizations?.[0]?.id) return d.account.organizations[0].id
  } catch (e) {
    if (e instanceof ApiKeyError) throw e
  }

  // Variasi 3: nested di bawah me
  try {
    const d = await gql<{ me: { organizations: Array<{ id: string }> } }>(
      apiKey,
      `query { me { organizations { id } } }`
    )
    if (d.me?.organizations?.[0]?.id) return d.me.organizations[0].id
  } catch (e) {
    if (e instanceof ApiKeyError) throw e
  }

  return null
}

export async function getOrganizations(apiKey: string) {
  const data = await gql<{ organizations: Array<{ id: string; name: string }> }>(
    apiKey,
    `query { organizations { id name } }`
  )
  return data.organizations
}

export async function getChannels(apiKey: string, organizationId: string | null) {
  // Kalau ada organizationId, kirim sebagai filter; kalau tidak, query semua channels
  if (organizationId) {
    try {
      const data = await gql<{
        channels: Array<{ id: string; name: string; service: string; avatar: string; timezone: string }>
      }>(
        apiKey,
        `query GetChannels($organizationId: String!) {
          channels(organizationId: $organizationId) { id name service avatar timezone }
        }`,
        { organizationId }
      )
      return data.channels
    } catch (e) {
      if (e instanceof ApiKeyError) throw e
    }
  }

  // Fallback: query channels tanpa filter organizationId
  const data = await gql<{
    channels: Array<{ id: string; name: string; service: string; avatar: string; timezone: string }>
  }>(apiKey, `query { channels { id name service avatar timezone } }`)
  return data.channels
}

export interface CreatePostInput {
  channelId: string
  text: string
  dueAt?: string
  mediaUrls?: string[]
}

export async function createPost(apiKey: string, input: CreatePostInput) {
  const data = await gql<{
    createPost:
      | { __typename: 'CreatePostSuccess'; post: { id: string; status: string; dueAt: string } }
      | { __typename: 'UserError'; message: string }
  }>(
    apiKey,
    `mutation CreatePost($input: CreatePostInput!) {
      createPost(input: $input) {
        __typename
        ... on CreatePostSuccess { post { id status dueAt } }
        ... on UserError { message }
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
      | { __typename: 'UpdatePostSuccess'; post: { id: string; dueAt: string } }
      | { __typename: 'UserError'; message: string }
  }>(
    apiKey,
    `mutation UpdatePost($postId: String!, $input: UpdatePostInput!) {
      updatePost(postId: $postId, input: $input) {
        __typename
        ... on UpdatePostSuccess { post { id dueAt } }
        ... on UserError { message }
      }
    }`,
    { postId, input: { dueAt } }
  )
  return data.updatePost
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
    `query GetPostAnalytics($postId: String!) {
      post(postId: $postId) {
        analytics { impressions reach likes comments shares clicks }
      }
    }`,
    { postId }
  )
  return data.post?.analytics ?? null
}
