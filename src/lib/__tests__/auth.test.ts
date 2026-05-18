import bcrypt from 'bcryptjs'

describe('auth authorize logic', () => {
  it('bcrypt hash and compare work correctly', async () => {
    const password = 'password123'
    const hash = await bcrypt.hash(password, 12)
    expect(await bcrypt.compare(password, hash)).toBe(true)
    expect(await bcrypt.compare('wrong', hash)).toBe(false)
  })
})
