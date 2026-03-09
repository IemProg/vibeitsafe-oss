import { describe, it, expect } from 'vitest'
import { deduplicateFindings } from '../../src/types'
import type { Finding } from '../../src/types'

describe('deduplicateFindings', () => {
  it('removes duplicates by file:line:category', () => {
    const findings: Finding[] = [
      { id: 'a', tool: 'trufflehog', severity: 'CRITICAL', title: 'Secret', file: 'app.ts', line: 10, category: 'secrets', vulnId: 'V02', description: '', rawDetails: {} },
      { id: 'b', tool: 'detect-secrets', severity: 'HIGH', title: 'Secret', file: 'app.ts', line: 10, category: 'secrets', vulnId: 'V02', description: '', rawDetails: {} },
    ]
    const deduped = deduplicateFindings(findings)
    expect(deduped).toHaveLength(1)
    expect(deduped[0].severity).toBe('CRITICAL') // keeps higher severity
  })

  it('keeps findings from different files', () => {
    const findings: Finding[] = [
      { id: 'a', tool: 'semgrep', severity: 'HIGH', title: 'Issue A', file: 'a.ts', line: 1, category: 'auth', vulnId: 'V06', description: '', rawDetails: {} },
      { id: 'b', tool: 'semgrep', severity: 'HIGH', title: 'Issue B', file: 'b.ts', line: 1, category: 'auth', vulnId: 'V06', description: '', rawDetails: {} },
    ]
    const deduped = deduplicateFindings(findings)
    expect(deduped).toHaveLength(2)
  })

  it('returns empty array for empty input', () => {
    expect(deduplicateFindings([])).toHaveLength(0)
  })
})
