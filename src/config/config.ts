import os from 'os'
import path from 'path'
import fs from 'fs'
import crypto from 'crypto'
import { Config, ConfigSchema } from './schema'

const CONFIG_DIR = path.join(os.homedir(), '.vibeitsafe')
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json')
const KEY_FILE = path.join(CONFIG_DIR, '.keyfile')

export function getConfigPath(): string {
  return CONFIG_FILE
}

export function configExists(): boolean {
  return fs.existsSync(CONFIG_FILE)
}

export function loadConfig(): Config {
  if (!configExists()) {
    throw new Error('VibeItSafe not initialized. Run: vibeitsafe init')
  }
  const raw = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'))
  const parsed = ConfigSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`Config corrupted. Run: vibeitsafe init --reset\n${parsed.error.message}`)
  }
  // Decrypt API key if present
  if (parsed.data.llm.apiKey) {
    parsed.data.llm.apiKey = decryptKey(parsed.data.llm.apiKey)
  }
  return parsed.data
}

export function saveConfig(config: any): void {
  fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 })
  const toSave = JSON.parse(JSON.stringify(config))
  // Encrypt API key before saving
  if (toSave.llm.apiKey) {
    toSave.llm.apiKey = encryptKey(toSave.llm.apiKey)
  }
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(toSave, null, 2), {
    encoding: 'utf-8',
    mode: 0o600,
  })
}

function getMachineKey(): Buffer {
  if (!fs.existsSync(KEY_FILE)) {
    const key = crypto.randomBytes(32)
    fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 })
    fs.writeFileSync(KEY_FILE, key.toString('hex'), { mode: 0o600 })
  }
  return Buffer.from(fs.readFileSync(KEY_FILE, 'utf-8'), 'hex')
}

function encryptKey(apiKey: string): string {
  const key = getMachineKey()
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
  const encrypted = Buffer.concat([cipher.update(apiKey, 'utf-8'), cipher.final()])
  return `enc:${iv.toString('hex')}:${encrypted.toString('hex')}`
}

function decryptKey(stored: string): string {
  if (!stored.startsWith('enc:')) return stored
  const [, ivHex, dataHex] = stored.split(':')
  const key = getMachineKey()
  const iv = Buffer.from(ivHex, 'hex')
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv)
  return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf-8')
}
