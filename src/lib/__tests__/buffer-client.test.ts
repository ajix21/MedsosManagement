import { RateLimitError, maskPlatform } from '../buffer-client'

describe('buffer-client utilities', () => {
  it('RateLimitError memiliki retryAfter', () => {
    const err = new RateLimitError('Rate limited', 60)
    expect(err.retryAfter).toBe(60)
    expect(err.name).toBe('RateLimitError')
  })

  it('maskPlatform normalisasi nama platform dari Buffer', () => {
    expect(maskPlatform('twitter')).toBe('x')
    expect(maskPlatform('facebook')).toBe('facebook')
    expect(maskPlatform('instagram')).toBe('instagram')
    expect(maskPlatform('tiktok')).toBe('tiktok')
  })
})
