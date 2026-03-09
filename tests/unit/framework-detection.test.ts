import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import os from 'os'
import { detectFramework } from '../../src/phases/phase1/framework-detection'

describe('Framework Detection', () => {
  const tmpDir = path.join(os.tmpdir(), 'vibesafe-fw-test-' + Date.now())

  it('detects Next.js', async () => {
    const dir = path.join(tmpDir, 'nextjs')
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
      dependencies: { next: '^14.0.0', react: '^18.0.0' },
    }))
    expect(await detectFramework(dir)).toBe('Next.js')
    fs.rmSync(dir, { recursive: true })
  })

  it('detects Express', async () => {
    const dir = path.join(tmpDir, 'express')
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
      dependencies: { express: '^4.18.0' },
    }))
    expect(await detectFramework(dir)).toBe('Express')
    fs.rmSync(dir, { recursive: true })
  })

  it('returns null for unknown project', async () => {
    const dir = path.join(tmpDir, 'unknown')
    fs.mkdirSync(dir, { recursive: true })
    expect(await detectFramework(dir)).toBeNull()
    fs.rmSync(dir, { recursive: true })
  })

  it('detects FastAPI from requirements.txt', async () => {
    const dir = path.join(tmpDir, 'fastapi')
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'requirements.txt'), 'fastapi==0.100.0\nuvicorn==0.23.0\n')
    expect(await detectFramework(dir)).toBe('FastAPI')
    fs.rmSync(dir, { recursive: true })
  })
})
