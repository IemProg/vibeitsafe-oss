import { execAsync } from '../../utils/exec'
import path from 'path'
import type { Finding } from '../../types'

interface TruffleHogResult {
  DetectorName: string
  Verified: boolean
  Raw: string
  SourceMetadata: { Data: { Filesystem: { file: string; line: number } } }
}

export async function runTrufflehog(scanPath: string): Promise<Finding[]> {
  const findings: Finding[] = []

  // 1. Filesystem scan
  const { stdout: fsOut } = await execAsync(
    `trufflehog filesystem "${scanPath}" --only-verified --json --no-update 2>/dev/null || true`
  )
  const fsFindings = parseNDJSON<TruffleHogResult>(fsOut)

  // 2. Git history scan (if .git exists)
  let gitFindings: TruffleHogResult[] = []
  try {
    const { stdout: gitOut } = await execAsync(
      `trufflehog git "file://${scanPath}" --since-commit HEAD~200 --json --no-update 2>/dev/null || true`,
      { timeout: 60000 }
    )
    gitFindings = parseNDJSON<TruffleHogResult>(gitOut)
  } catch {
    // No git repo or TruffleHog git scan failed
  }

  for (const raw of [...fsFindings, ...gitFindings]) {
    const file = raw.SourceMetadata?.Data?.Filesystem?.file ?? ''
    const line = raw.SourceMetadata?.Data?.Filesystem?.line

    findings.push({
      id: `TH-${raw.DetectorName}-${file}-${line}`,
      tool: 'trufflehog',
      severity: 'CRITICAL',
      title: `${raw.DetectorName} secret detected${raw.Verified ? ' (verified active)' : ''}`,
      file: path.relative(scanPath, file),
      line,
      category: 'secrets',
      vulnId: mapTruffleHogVulnId(raw.DetectorName),
      description: `A ${raw.DetectorName} key was found in your code. ${raw.Verified ? 'It has been verified as active.' : ''}`,
      rawDetails: { detector: raw.DetectorName, verified: raw.Verified },
    })
  }

  return findings
}

function parseNDJSON<T>(output: string): T[] {
  return output
    .split('\n')
    .filter(line => line.trim().startsWith('{'))
    .map(line => { try { return JSON.parse(line) } catch { return null } })
    .filter(Boolean) as T[]
}

function mapTruffleHogVulnId(detectorName: string): string {
  const d = detectorName.toLowerCase()
  if (d.includes('supabase') && d.includes('service'))   return 'V05'
  if (d.includes('firebase') && d.includes('admin'))     return 'V05'
  if (d.includes('aws') && (d.includes('secret') || d.includes('root'))) return 'V05'
  if (d.includes('stripe') && d.includes('sk_live'))     return 'V05'
  if (d.includes('gcp') && d.includes('service'))        return 'V05'
  if (d.includes('azure') && d.includes('subscription')) return 'V05'
  return 'V02'
}
