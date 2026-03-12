import chalk from 'chalk'
import type { ScanResult, Finding } from '../types'

const SEVERITY_COLORS: Record<string, chalk.Chalk> = {
  CRITICAL: chalk.bgRed.white.bold,
  HIGH:     chalk.red.bold,
  MEDIUM:   chalk.yellow.bold,
  LOW:      chalk.blue,
  INFO:     chalk.gray,
}

const SEVERITY_ICONS: Record<string, string> = {
  CRITICAL: '✗',
  HIGH:     '✗',
  MEDIUM:   '⚠',
  LOW:      '○',
  INFO:     '·',
}

export function renderTerminalOutput(result: ScanResult, opts: { showTopN: number }) {
  const { findings, score, llmExplanations, framework } = result
  const topFindings = findings.slice(0, opts.showTopN)
  const hiddenCount = findings.length - topFindings.length

  console.log(chalk.gray('  ' + '─'.repeat(64)))

  if (framework) {
    console.log(`  Framework detected: ${chalk.cyan(framework)}`)
  }

  if (topFindings.length === 0) {
    console.log(chalk.green.bold('  ✓ No critical or high-severity issues found'))
    console.log(chalk.gray('  Tip: Run `vibeitsafe scan --severity low` to see all findings'))
  } else {
    console.log(chalk.bold(`  ── Top Findings (${topFindings.length} of ${findings.length}) `) + chalk.gray('─'.repeat(20)))
    console.log()

    topFindings.forEach((finding, i) => {
      const icon = SEVERITY_ICONS[finding.severity] ?? '?'
      const colorFn = SEVERITY_COLORS[finding.severity] ?? chalk.white
      const location = finding.file ? chalk.gray(`${finding.file}:${finding.line ?? '?'}`) : ''

      console.log(`  ${colorFn(` ${icon} ${finding.severity.padEnd(8)} `)}  ${location}`)
      console.log(`     ${chalk.white.bold(finding.title)}`)

      const explanation = llmExplanations.get(finding.id)
      if (explanation) {
        console.log()
        explanation.split('\n').forEach(line => {
          console.log(`     ${chalk.gray(line)}`)
        })
      }
      if (i < topFindings.length - 1) console.log()
    })
  }

  if (hiddenCount > 0) {
    console.log()
    console.log(chalk.gray(`  + ${hiddenCount} more finding${hiddenCount > 1 ? 's' : ''} hidden`))
    console.log(chalk.cyan('  Full report + fix prompts → vibeitsafe.com') + chalk.gray('  (€29 one-time)'))
  }

  console.log()
  console.log(chalk.bold('  ' + '─'.repeat(64)))
  const grade = getGrade(score)
  const gradeColor = score >= 85 ? chalk.green.bold : score >= 70 ? chalk.yellow.bold : chalk.red.bold
  console.log(`  ${gradeColor(`${score} / 100`)}   Grade ${gradeColor(grade)}   ${getStatus(score)}`)
  console.log(chalk.bold('  ' + '─'.repeat(64)))
  console.log()

  if (findings.length > 0) {
    console.log(chalk.gray('  Pro audit: LLM business logic review + fix prompts + PDF report'))
    console.log(chalk.cyan('  → vibeitsafe.com/upgrade') + chalk.gray('  or  ') + chalk.cyan('vibeitsafe scan --upgrade'))
    console.log()
  }
}

function getGrade(score: number): string {
  if (score >= 90) return 'A'
  if (score >= 85) return 'A−'
  if (score >= 80) return 'B'
  if (score >= 70) return 'C'
  if (score >= 50) return 'D'
  return 'F'
}

function getStatus(score: number): string {
  if (score >= 85) return chalk.green('Production Ready')
  if (score >= 70) return chalk.yellow('Fix Required Before Launch')
  if (score >= 50) return chalk.red('Significant Issues')
  return chalk.red.bold('Critical Failures')
}

export function renderJsonOutput(result: ScanResult): string {
  return JSON.stringify({
    scanPath: result.scanPath,
    score: result.score,
    findings: result.findings,
    timestamp: result.timestamp,
    framework: result.framework,
  }, null, 2)
}

export function renderMarkdownOutput(result: ScanResult): string {
  const lines: string[] = [
    `# VibeItSafe Scan Report`,
    ``,
    `**Score:** ${result.score}/100`,
    `**Scanned:** ${result.scanPath}`,
    `**Framework:** ${result.framework ?? 'Unknown'}`,
    `**Timestamp:** ${result.timestamp}`,
    ``,
    `## Findings (${result.findings.length})`,
    ``,
  ]

  for (const f of result.findings) {
    lines.push(`### [${f.severity}] ${f.title}`)
    lines.push(`- **File:** ${f.file}:${f.line ?? '?'}`)
    lines.push(`- **Category:** ${f.category}`)
    lines.push(`- **Vuln ID:** ${f.vulnId}`)
    if (f.description) lines.push(`- **Details:** ${f.description}`)
    lines.push(``)
  }

  return lines.join('\n')
}
