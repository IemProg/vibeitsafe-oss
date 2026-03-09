import { runTrufflehog } from './trufflehog'
import { runSemgrep } from './semgrep'
import { runDetectSecrets } from './detect-secrets'
import { detectFramework } from './framework-detection'
import { deduplicateFindings } from '../../types'
import type { Finding, Phase1Result } from '../../types'

export async function runPhase1(
  scanPath: string,
  projectConfig: any
): Promise<Phase1Result> {
  const excludePaths = projectConfig?.scan?.excludePaths ?? [
    'node_modules', '.next', 'dist', 'build',
    '*.test.*', '*.spec.*', 'migrations',
  ]

  const detectedFramework = await detectFramework(scanPath)

  // Run all three tools in parallel
  const [trufflehogFindings, semgrepFindings, detectSecretsFindings] = await Promise.allSettled([
    runTrufflehog(scanPath),
    runSemgrep(scanPath, { excludePaths, framework: detectedFramework }),
    runDetectSecrets(scanPath, excludePaths),
  ])

  const allFindings: Finding[] = []

  if (trufflehogFindings.status === 'fulfilled') {
    allFindings.push(...trufflehogFindings.value)
  } else {
    console.warn('  ⚠ TruffleHog failed (not installed?). Skipping secret scan.')
    console.warn('  Install: brew install trufflehog')
  }

  if (semgrepFindings.status === 'fulfilled') {
    allFindings.push(...semgrepFindings.value)
  } else {
    console.warn('  ⚠ Semgrep failed (not installed?). Skipping pattern scan.')
    console.warn('  Install: pip install semgrep')
  }

  if (detectSecretsFindings.status === 'fulfilled') {
    allFindings.push(...detectSecretsFindings.value)
  }

  const deduped = deduplicateFindings(allFindings)
  const sorted = deduped.sort((a, b) =>
    severityOrder(b.severity) - severityOrder(a.severity)
  )

  return { findings: sorted, detectedFramework }
}

function severityOrder(s: string): number {
  return { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1, INFO: 0 }[s] ?? 0
}
