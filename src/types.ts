export interface Finding {
  id: string
  tool: string
  severity: string
  title: string
  file?: string
  line?: number
  category: string
  vulnId: string
  description: string
  codeSnippet?: string
  rawDetails: any
}

export interface Phase1Result {
  findings: Finding[]
  detectedFramework: string | null
}

export interface ScanResult {
  scanPath: string
  score: number
  findings: Finding[]
  llmExplanations: Map<string, string>
  timestamp: string
  framework: string | null
}

export function deduplicateFindings(findings: Finding[]): Finding[] {
  const seen = new Map<string, Finding>()
  for (const f of findings) {
    // Deduplicate by file + line + category
    const key = `${f.file}:${f.line}:${f.category}`
    const existing = seen.get(key)
    if (!existing || severityOrder(f.severity) > severityOrder(existing.severity)) {
      seen.set(key, f)
    }
  }
  return Array.from(seen.values())
}

function severityOrder(s: string): number {
  return { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1, INFO: 0 }[s] ?? 0
}
