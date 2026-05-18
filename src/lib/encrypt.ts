import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

const ALGORITHM = 'aes-256-cbc'

function getKey(): Buffer {
  const key = process.env.ENCRYPT_KEY
  if (!key || key.length !== 64) throw new Error('ENCRYPT_KEY harus 64 karakter hex (32 bytes)')
  return Buffer.from(key, 'hex')
}

export function encrypt(text: string): string {
  const iv = randomBytes(16)
  const cipher = createCipheriv(ALGORITHM, getKey(), iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return `${iv.toString('hex')}:${encrypted.toString('hex')}`
}

export function decrypt(text: string): string {
  const parts = text.split(':')
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error('Invalid encrypted format')
  }
  const [ivHex, encryptedHex] = parts
  if (!/^[0-9a-f]{32}$/i.test(ivHex)) {
    throw new Error('Invalid encrypted format: bad IV')
  }
  const iv = Buffer.from(ivHex, 'hex')
  const encrypted = Buffer.from(encryptedHex, 'hex')
  const decipher = createDecipheriv(ALGORITHM, getKey(), iv)
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8')
}

export function maskApiKey(encryptedKey: string): string {
  try {
    const plain = decrypt(encryptedKey)
    return `****${plain.slice(-4)}`
  } catch {
    return '****'
  }
}
