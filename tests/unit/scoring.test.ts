import { describe, it, expect } from 'vitest'
import { computeFreeScore } from '../../src/scoring/free-score'
import type { Finding } from '../../src/types'

function makeFinding(overrides: Partial<Finding> = {}): Finding {
  return {
    id: 'test-' + Math.random().toString(36).slice(2),
    tool: 'semgrep',
    severity: 'HIGH',
    title: 'Test finding',
    category: 'auth',
    vulnId: 'V06',
    description: '',
    rawDetails: {},
    ...overrides,
  }
}

describe('Free Score', () => {
  it('returns 100 for no findings', () => {
    expect(computeFreeScore([])).toBe(100)
  })

  it('caps at 40 for exposed unrotated secret', () => {
    const findings: Finding[] = [makeFinding({
      severity: 'CRITICAL',
      category: 'secrets',
      vulnId: 'V02',
      rawDetails: { verified: true },
    })]
    expect(computeFreeScore(findings)).toBeLessThanOrEqual(40)
  })

  it('deducts 15 per critical finding, max 60', () => {
    const criticals: Finding[] = Array.from({ length: 5 }, (_, i) =>
      makeFinding({
        id: `c${i}`,
        severity: 'CRITICAL',
        vulnId: 'V06',
      })
    )
    // 5 × 15 = 75, but max deduction is 60 → score = 40
    expect(computeFreeScore(criticals)).toBe(40)
  })

  it('deducts 10 per high finding', () => {
    const highs: Finding[] = [makeFinding({ severity: 'HIGH' })]
    expect(computeFreeScore(highs)).toBe(90)
  })

  it('deducts 5 per medium finding', () => {
    const mediums: Finding[] = [makeFinding({ severity: 'MEDIUM' })]
    expect(computeFreeScore(mediums)).toBe(95)
  })

  it('deducts 2 per low finding', () => {
    const lows: Finding[] = [makeFinding({ severity: 'LOW' })]
    expect(computeFreeScore(lows)).toBe(98)
  })

  it('never goes below 0', () => {
    const findings: Finding[] = Array.from({ length: 20 }, (_, i) =>
      makeFinding({
        id: `f${i}`,
        severity: 'CRITICAL',
        category: 'secrets',
        rawDetails: { verified: true },
      })
    )
    expect(computeFreeScore(findings)).toBeGreaterThanOrEqual(0)
  })

  it('handles mixed severities', () => {
    const findings: Finding[] = [
      makeFinding({ id: 'a', severity: 'CRITICAL' }),
      makeFinding({ id: 'b', severity: 'HIGH' }),
      makeFinding({ id: 'c', severity: 'MEDIUM' }),
    ]
    // 15 + 10 + 5 = 30 → 100 - 30 = 70
    expect(computeFreeScore(findings)).toBe(70)
  })
})
