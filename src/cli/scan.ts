import chalk from 'chalk'
import ora from 'ora'
import fs from 'fs'
import path from 'path'
import { runPhase1 } from '../phases/phase1'
import { computeFreeScore } from '../scoring/free-score'
import { explainFindings } from '../llm/explain'
import { renderTerminalOutput, renderJsonOutput, renderMarkdownOutput } from './output'
import { loadConfig, configExists } from '../config/config'
import { loadProjectConfig } from '../config/project'
import { checkDependencies } from '../utils/check-deps'
import type { ScanResult } from '../types'

export async function runScan(opts: {
  path: string
  fix?: boolean
  output: string
  failOn?: string
  severity?: string
  noLlm?: boolean
  config?: string
}) {
  const projectConfig = opts.config ? loadProjectConfig(opts.config) : null
  const targetPath = path.resolve(opts.path)

  console.log(chalk.bold(`\n  VibeItSafe v1.0.0 · Security Scan`))
  console.log(`  Scanning: ${chalk.cyan(targetPath)}\n`)

  // Check dependencies
  await checkDependencies()

  // Phase 1: Static analysis
  const phase1Spinner = ora('  Running static analysis...').start()
  let phase1Results
  try {
    phase1Results = await runPhase1(targetPath, projectConfig)
    phase1Spinner.succeed(`  Static analysis complete — ${phase1Results.findings.length} raw findings`)
  } catch (err: any) {
    phase1Spinner.fail(`  Static analysis failed: ${err.message}`)
    process.exit(1)
  }

  // Score
  const score = computeFreeScore(phase1Results.findings)

  // LLM explanation (if configured and not skipped)
  let llmExplanations: Map<string, string> = new Map()
  const config = configExists() ? loadConfig() : null
  const useLLM = !opts.noLlm && config?.llm.configured && config.llm.provider !== 'none'

  if (useLLM && phase1Results.findings.length > 0) {
    const llmSpinner = ora(`  Explaining findings with ${config!.llm.provider}...`).start()
    try {
      llmExplanations = await explainFindings(phase1Results.findings.slice(0, 3))
      llmSpinner.succeed('  Findings explained')
    } catch (err: any) {
      llmSpinner.warn(`  LLM explanation skipped: ${err.message}`)
    }
  }

  const result: ScanResult = {
    scanPath: targetPath,
    score,
    findings: phase1Results.findings,
    llmExplanations,
    timestamp: new Date().toISOString(),
    framework: phase1Results.detectedFramework,
  }

  // Cache results for `vibeitsafe fix`
  const cacheDir = path.join(process.cwd(), '.vibeitsafe')
  fs.mkdirSync(cacheDir, { recursive: true })
  fs.writeFileSync(
    path.join(cacheDir, 'last-scan.json'),
    JSON.stringify({ findings: result.findings, score, timestamp: result.timestamp }, null, 2)
  )

  // Output
  switch (opts.output) {
    case 'json':     console.log(renderJsonOutput(result));     break
    case 'markdown': console.log(renderMarkdownOutput(result)); break
    default:         renderTerminalOutput(result, { showTopN: 3 })
  }

  // CI exit code
  if (opts.failOn) {
    const severityOrder = ['low', 'medium', 'high', 'critical']
    const threshold = severityOrder.indexOf(opts.failOn.toLowerCase())
    const hasFailure = result.findings.some(
      f => severityOrder.indexOf(f.severity.toLowerCase()) >= threshold
    )
    if (hasFailure) {
      process.exit(2)
    }
  }
}
