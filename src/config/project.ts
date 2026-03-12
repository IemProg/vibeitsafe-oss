import fs from 'fs'
import path from 'path'

export interface ProjectConfig {
  scan?: {
    excludePaths?: string[]
    failOn?: string
  }
}

export function loadProjectConfig(configPath?: string): ProjectConfig | null {
  const filePath = configPath ?? path.join(process.cwd(), '.vibeitsafe.yml')
  if (!fs.existsSync(filePath)) return null

  // Simple YAML-like parser for basic key: value pairs
  const content = fs.readFileSync(filePath, 'utf-8')
  const config: ProjectConfig = {}

  const lines = content.split('\n')
  let currentSection = ''

  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed.startsWith('#') || trimmed === '') continue

    if (trimmed.endsWith(':') && !trimmed.includes(' ')) {
      currentSection = trimmed.slice(0, -1)
      continue
    }

    if (currentSection === 'scan') {
      if (!config.scan) config.scan = {}
      if (trimmed.startsWith('failOn:')) {
        config.scan.failOn = trimmed.split(':')[1].trim()
      }
      if (trimmed.startsWith('- ') && lines[lines.indexOf(line) - 1]?.trim() === 'excludePaths:') {
        if (!config.scan.excludePaths) config.scan.excludePaths = []
        config.scan.excludePaths.push(trimmed.slice(2).trim())
      }
    }
  }

  return config
}
