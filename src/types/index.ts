// buzz/src/types/index.ts
export type UserRole = 'admin' | 'member'
export type Platform = 'facebook' | 'x' | 'instagram' | 'tiktok'
export type PostStatus = 'draft' | 'scheduled' | 'sent' | 'failed'
export type PostChannelStatus = 'scheduled' | 'sent' | 'failed'
export type MediaType = 'image' | 'video'
export type BulkJobStatus = 'pending' | 'processing' | 'done' | 'failed'

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  createdAt: Date
}

export interface BufferAccount {
  id: number
  name: string
  apiKey: string
  organizationId: string | null
  isActive: boolean
  createdBy: number
  createdAt: Date
}

export interface Channel {
  id: number
  bufferAccountId: number
  bufferChannelId: string
  platform: Platform
  name: string
  avatarUrl: string | null
  timezone: string | null
  syncedAt: Date | null
}

export interface Post {
  id: number
  bufferAccountId: number
  title: string | null
  content: string
  status: PostStatus
  scheduledAt: Date | null
  bulkJobId: number | null
  createdBy: number
  createdAt: Date
  updatedAt: Date
  postChannels?: PostChannel[]
  media?: PostMedia[]
}

export interface PostChannel {
  id: number
  postId: number
  channelId: number
  bufferPostId: string | null
  status: PostChannelStatus | null
  sentAt: Date | null
  channel?: Channel
}

export interface PostMedia {
  id: number
  postId: number
  filePath: string
  fileType: MediaType
  fileSize: number
  url: string | null
  createdAt: Date
}

export interface Analytics {
  id: number
  channelId: number
  postId: number | null
  impressions: number
  reach: number
  likes: number
  comments: number
  shares: number
  clicks: number
  date: Date
  syncedAt: Date
}

export interface BulkJob {
  id: number
  name: string
  status: BulkJobStatus
  totalPosts: number
  processedPosts: number
  createdBy: number
  createdAt: Date
}

export const PLATFORM_CHAR_LIMITS: Record<Platform, number> = {
  x: 280,
  instagram: 2200,
  facebook: 63206,
  tiktok: 2200,
}

export const PLATFORM_LABELS: Record<Platform, string> = {
  facebook: 'Facebook',
  x: 'X (Twitter)',
  instagram: 'Instagram',
  tiktok: 'TikTok',
}

export const PLATFORM_COLORS: Record<Platform, string> = {
  facebook: '#1877f2',
  x: '#000000',
  instagram: '#e1306c',
  tiktok: '#010101',
}
