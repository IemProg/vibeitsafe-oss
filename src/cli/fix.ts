import chalk from 'chalk'
import ora from 'ora'
import fs from 'fs'
import path from 'path'
import { generateLocalFix } from '../llm/local-fix'
import { loadConfig } from '../config/config'

export async function runFix(findingId: string, _opts: any) {
  const cacheFile = path.join(process.cwd(), '.vibeitsafe', 'last-scan.json')
  if (!fs.existsSync(cacheFile)) {
    console.log(chalk.red('No recent scan found. Run: vibeitsafe scan'))
    process.exit(1)
  }

  const lastScan = JSON.parse(fs.readFileSync(cacheFile, 'utf-8'))
  const finding = lastScan.findings.find((f: any) => f.id === findingId)

  if (!finding) {
    console.log(chalk.red(`Finding "${findingId}" not found in last scan.`))
    console.log('Available IDs:')
    lastScan.findings.slice(0, 5).forEach((f: any) => {
      console.log(`  ${f.id}  ${f.title}`)
    })
    process.exit(1)
  }

  const config = loadConfig()
  const spinner = ora(`Generating fix with ${config.llm.provider}...`).start()

  try {
    const fix = await generateLocalFix(finding, process.cwd())
    spinner.succeed('Fix generated')
    console.log()
    console.log(chalk.bold(`Fix for: ${finding.title}`))
    console.log(chalk.gray(`${finding.file}:${finding.line}`))
    console.log()
    console.log(fix)
    console.log()
    console.log(chalk.gray('Note: Local LLM fix (free). Pro fix prompts include full context + test suite → vibeitsafe.com'))
  } catch (err: any) {
    spinner.fail(`Fix generation failed: ${err.message}`)
    process.exit(1)
  }
}
