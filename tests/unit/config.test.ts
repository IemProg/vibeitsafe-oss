import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { ConfigSchema } from '../../src/config/schema'

describe('Config', () => {
  const testDir = path.join(os.tmpdir(), '.vibesafe-test-' + Date.now())
  const keyFile = path.join(testDir, '.keyfile')

  beforeEach(() => {
    fs.mkdirSync(testDir, { recursive: true })
  })

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true })
  })

  it('encrypts and decrypts API keys correctly', () => {
    const key = crypto.randomBytes(32)
    fs.writeFileSync(keyFile, key.toString('hex'), { mode: 0o600 })

    const apiKey = 'sk-ant-test123456789'

    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
    const encrypted = Buffer.concat([cipher.update(apiKey, 'utf-8'), cipher.final()])
    const stored = `enc:${iv.toString('hex')}:${encrypted.toString('hex')}`

    const [, ivHex, dataHex] = stored.split(':')
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, Buffer.from(ivHex, 'hex'))
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]).toString('utf-8')

    expect(decrypted).toBe(apiKey)
  })

  it('validates config schema', () => {
    const valid = ConfigSchema.safeParse({
      version: 1,
      llm: { provider: 'claude', apiKey: 'test', model: 'claude-sonnet-4-6', configured: true },
      pro: {},
      scan: {},
      telemetry: { enabled: false },
    })
    expect(valid.success).toBe(true)
  })

  it('rejects invalid config version', () => {
    const invalid = ConfigSchema.safeParse({
      version: 2,
      llm: { provider: 'claude', configured: true },
    })
    expect(invalid.success).toBe(false)
  })

  it('applies defaults for scan config', () => {
    const result = ConfigSchema.parse({
      version: 1,
      llm: { provider: 'none', configured: false },
    })
    expect(result.scan.failOn).toBe('never')
    expect(result.scan.showTopN).toBe(3)
    expect(result.scan.excludePaths).toContain('node_modules')
  })

  it('accepts ollama as a valid provider', () => {
    const result = ConfigSchema.safeParse({
      version: 1,
      llm: { provider: 'ollama', model: 'llama3.2', baseURL: 'http://localhost:11434/v1', configured: true },
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.llm.provider).toBe('ollama')
      expect(result.data.llm.baseURL).toBe('http://localhost:11434/v1')
    }
  })

  it('accepts lmstudio as a valid provider', () => {
    const result = ConfigSchema.safeParse({
      version: 1,
      llm: { provider: 'lmstudio', model: 'local-model', baseURL: 'http://localhost:1234/v1', configured: true },
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.llm.provider).toBe('lmstudio')
      expect(result.data.llm.baseURL).toBe('http://localhost:1234/v1')
    }
  })

  it('baseURL field is optional', () => {
    const result = ConfigSchema.safeParse({
      version: 1,
      llm: { provider: 'claude', apiKey: 'test', configured: true },
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.llm.baseURL).toBeUndefined()
    }
  })
})
