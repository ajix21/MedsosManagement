process.env.ENCRYPT_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'

import { encrypt, decrypt } from '../encrypt'

describe('encrypt/decrypt', () => {
  it('menghasilkan string encrypted yang berbeda dari input', () => {
    const result = encrypt('sk-buffer-api-key-12345')
    expect(result).not.toBe('sk-buffer-api-key-12345')
    expect(result).toContain(':')
  })

  it('decrypt mengembalikan nilai awal', () => {
    const original = 'sk-buffer-api-key-12345'
    const encrypted = encrypt(original)
    expect(decrypt(encrypted)).toBe(original)
  })

  it('setiap enkripsi menghasilkan output berbeda (IV random)', () => {
    const a = encrypt('same-input')
    const b = encrypt('same-input')
    expect(a).not.toBe(b)
    expect(decrypt(a)).toBe('same-input')
    expect(decrypt(b)).toBe('same-input')
  })
})
