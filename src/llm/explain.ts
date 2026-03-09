import { createLLMClient } from './adapter'
import type { Finding } from '../types'

const EXPLAIN_SYSTEM = `You are a security expert who explains vulnerabilities to non-technical founders.
Your explanations are:
- Plain English — no jargon
- 2-3 sentences maximum
- Action-oriented: always end with what the danger is in concrete terms
- Never alarmist, always factual

Format each explanation as:
"[What the issue is in one sentence.] [What a bad actor could do with it.] [Why this matters for your users/business.]"

Do NOT include the fix. Do NOT include markdown. Plain text only.`

export async function explainFindings(
  findings: Finding[]
): Promise<Map<string, string>> {
  if (findings.length === 0) return new Map()

  const client = createLLMClient()
  const explanations = new Map<string, string>()

  const findingList = findings
    .map((f, i) => `Finding ${i + 1} (ID: ${f.id}):
Title: ${f.title}
File: ${f.file}${f.line ? `:${f.line}` : ''}
Severity: ${f.severity}
Category: ${f.category}
Technical detail: ${f.description}`)
    .join('\n\n---\n\n')

  const prompt = `Explain each of these security findings in plain English for a non-technical founder.
For each finding, output:
FINDING_ID: [the exact ID]
EXPLANATION: [2-3 sentence plain English explanation]

Findings to explain:

${findingList}`

  try {
    const response = await client.complete([
      { role: 'system', content: EXPLAIN_SYSTEM },
      { role: 'user', content: prompt },
    ], { maxTokens: 1500 })

    const blocks = response.content.split(/\n(?=FINDING_ID:)/g)
    for (const block of blocks) {
      const idMatch = block.match(/FINDING_ID:\s*(.+)/)
      const expMatch = block.match(/EXPLANATION:\s*([\s\S]+)/)
      if (idMatch && expMatch) {
        explanations.set(idMatch[1].trim(), expMatch[1].trim())
      }
    }
  } catch {
    // LLM unavailable — return empty explanations
  }

  return explanations
}
