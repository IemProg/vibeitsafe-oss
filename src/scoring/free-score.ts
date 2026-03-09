import type { Finding } from '../types'

const SEVERITY_DEDUCTIONS: Record<string, number> = {
  CRITICAL: 15,
  HIGH: 10,
  MEDIUM: 5,
  LOW: 2,
  INFO: 0,
}

const MAX_DEDUCTION = 60

export function computeFreeScore(findings: Finding[]): number {
  if (findings.length === 0) return 100

  // Check for verified active secrets — hard cap at 40
  const hasVerifiedSecret = findings.some(
    f => f.category === 'secrets' && f.rawDetails?.verified === true
  )

  let totalDeduction = 0
  for (const finding of findings) {
    totalDeduction += SEVERITY_DEDUCTIONS[finding.severity] ?? 0
  }

  // Cap total deduction
  totalDeduction = Math.min(totalDeduction, MAX_DEDUCTION)

  let score = 100 - totalDeduction

  // Hard cap for verified secrets
  if (hasVerifiedSecret) {
    score = Math.min(score, 40)
  }

  return Math.max(0, Math.min(100, score))
}
