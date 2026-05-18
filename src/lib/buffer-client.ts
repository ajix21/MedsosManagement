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

  if (!res.ok) throw new Error(`Buffer API error: ${res.status} ${res.statusText}`)

  const json = await res.json()
  if (json.errors?.length) throw new Error(json.errors[0].message)
  return json.data as T
}

export async function getOrganizations(apiKey: string) {
  const data = await gql<{ organizations: Array<{ id: string; name: string }> }>(
    apiKey,
    `query { organizations { id name } }`
  )
  return data.organizations
}

export async function getChannels(apiKey: string, organizationId: string) {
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
