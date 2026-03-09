import { execAsync } from '../../utils/exec'
import path from 'path'
import type { Finding } from '../../types'

export async function runDetectSecrets(
  scanPath: string,
  excludePaths: string[]
): Promise<Finding[]> {
  const findings: Finding[] = []

  try {
    const excludeArgs = excludePaths.map(p => `--exclude-files '${p}'`).join(' ')
    const { stdout } = await execAsync(
      `cd "${scanPath}" && detect-secrets scan ${excludeArgs} --json 2>/dev/null || true`,
      { timeout: 60000 }
    )

    if (!stdout.trim()) return []

    let output: any
    try {
      output = JSON.parse(stdout)
    } catch {
      return []
    }

    const results = output.results ?? {}
    for (const [file, secrets] of Object.entries(results)) {
      if (!Array.isArray(secrets)) continue
      for (const secret of secrets) {
        const s = secret as any
        findings.push({
          id: `DS-${s.type}-${file}-${s.line_number}`,
          tool: 'detect-secrets',
          severity: 'HIGH',
          title: `Potential ${s.type} detected`,
          file: path.relative(scanPath, path.join(scanPath, file)),
          line: s.line_number,
          category: 'secrets',
          vulnId: 'V02',
          description: `detect-secrets found a potential ${s.type} in ${file}`,
          rawDetails: s,
        })
      }
    }
  } catch {
    // detect-secrets not installed or failed
  }

  return findings
}
