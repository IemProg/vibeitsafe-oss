import { execAsync } from './exec'
import chalk from 'chalk'

export interface DepStatus {
  name: string
  available: boolean
  version?: string
  installCmd: string
}

export async function checkDependencies(): Promise<DepStatus[]> {
  const deps: Array<{ name: string; cmd: string; installCmd: string }> = [
    {
      name: 'trufflehog',
      cmd: 'trufflehog --version 2>/dev/null',
      installCmd: 'brew install trufflehog  # or see: github.com/trufflesecurity/trufflehog',
    },
    {
      name: 'semgrep',
      cmd: 'semgrep --version 2>/dev/null',
      installCmd: 'pip install semgrep',
    },
    {
      name: 'detect-secrets',
      cmd: 'detect-secrets --version 2>/dev/null',
      installCmd: 'pip install detect-secrets',
    },
  ]

  const results: DepStatus[] = []

  for (const dep of deps) {
    try {
      const { stdout } = await execAsync(dep.cmd, { timeout: 5000 })
      results.push({ name: dep.name, available: true, version: stdout.trim(), installCmd: dep.installCmd })
    } catch {
      results.push({ name: dep.name, available: false, installCmd: dep.installCmd })
    }
  }

  const missing = results.filter(r => !r.available)
  if (missing.length > 0) {
    console.log(chalk.yellow('\n  ⚠ Some scan tools not installed (scan will be partial):\n'))
    missing.forEach(dep => {
      console.log(`  ${dep.name}: ${chalk.cyan(dep.installCmd)}`)
    })
    console.log()
  }

  return results
}
