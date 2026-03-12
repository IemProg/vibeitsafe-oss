import chalk from 'chalk'
import fs from 'fs'
import path from 'path'
import os from 'os'
import inquirer from 'inquirer'

type LLMTarget = 'claude' | 'gemini' | 'codex'

const TEMPLATES_DIR = path.join(__dirname, '../../install-templates')

interface InstallFile {
  src: string
  dest: string
  description: string
  merge?: boolean
  appendMode?: boolean
}

const INSTALL_MANIFEST: Record<LLMTarget, InstallFile[]> = {
  claude: [
    { src: 'commands/vibeitsafe-scan.md', dest: '.claude/commands/vibeitsafe-scan.md', description: '/vibeitsafe-scan slash command' },
    { src: 'skills/secret-detection/SKILL.md', dest: '.claude/skills/secret-detection/SKILL.md', description: 'Secret detection skill' },
    { src: 'skills/semgrep-scan/SKILL.md', dest: '.claude/skills/semgrep-scan/SKILL.md', description: 'Semgrep scan skill' },
    { src: 'skills/free-score-calculator/SKILL.md', dest: '.claude/skills/free-score-calculator/SKILL.md', description: 'Score calculator skill' },
    { src: 'rules/vibeitsafe-security.md', dest: '.claude/rules/vibeitsafe-security.md', description: 'Security coding rules' },
    { src: 'rules/vibeitsafe-vibe-patterns.md', dest: '.claude/rules/vibeitsafe-vibe-patterns.md', description: 'Vibe-coding security patterns' },
    { src: 'settings-hooks.json', dest: '.claude/settings.json', description: 'Real-time security hooks', merge: true },
  ],
  gemini: [
    { src: 'GEMINI.md', dest: 'GEMINI.md', description: 'VibeItSafe security instructions for Gemini', appendMode: true },
    { src: 'tools/vibeitsafe.json', dest: '.gemini/tools/vibeitsafe.json', description: 'VibeItSafe tool definition for Gemini CLI' },
  ],
  codex: [
    { src: 'AGENTS.md', dest: 'AGENTS.md', description: 'VibeItSafe security instructions for Codex', appendMode: true },
    { src: 'vibeitsafe-instructions.md', dest: '.codex/vibesafe.md', description: 'VibeItSafe detailed scan instructions' },
  ],
}

export async function runInstall(opts: {
  for: LLMTarget
  global?: boolean
  dryRun?: boolean
}) {
  const target = opts.for
  const manifest = INSTALL_MANIFEST[target]

  if (!manifest) {
    console.log(chalk.red(`Unknown target: ${target}. Choose: claude, gemini, codex`))
    process.exit(1)
  }

  const destBase = opts.global ? getGlobalDir(target) : process.cwd()

  console.log(chalk.bold(`\n  Installing VibeItSafe for ${target}\n`))
  console.log(`  Installing to: ${chalk.cyan(destBase)}\n`)

  if (opts.dryRun) {
    console.log(chalk.gray('  [Dry run — no files written]\n'))
  }

  const results: { file: string; action: string; success: boolean }[] = []

  for (const file of manifest) {
    const srcPath = path.join(TEMPLATES_DIR, target, file.src)
    const destPath = path.join(destBase, file.dest)

    if (!fs.existsSync(srcPath)) {
      results.push({ file: file.dest, action: 'skipped (source not found)', success: false })
      continue
    }

    if (!opts.dryRun) {
      fs.mkdirSync(path.dirname(destPath), { recursive: true })

      if (file.appendMode && fs.existsSync(destPath)) {
        const existing = fs.readFileSync(destPath, 'utf-8')
        if (!existing.includes('<!-- vibeitsafe -->')) {
          const addition = fs.readFileSync(srcPath, 'utf-8')
          fs.writeFileSync(destPath, `${existing}\n\n<!-- vibeitsafe -->\n${addition}`)
          results.push({ file: file.dest, action: 'appended', success: true })
        } else {
          results.push({ file: file.dest, action: 'already installed', success: true })
        }
        continue
      }

      if (file.merge && fs.existsSync(destPath)) {
        const existing = JSON.parse(fs.readFileSync(destPath, 'utf-8'))
        const addition = JSON.parse(fs.readFileSync(srcPath, 'utf-8'))
        const merged = deepMergeSettings(existing, addition)
        fs.writeFileSync(destPath, JSON.stringify(merged, null, 2))
        results.push({ file: file.dest, action: 'merged', success: true })
        continue
      }

      if (fs.existsSync(destPath)) {
        const { overwrite } = await inquirer.prompt([{
          type: 'confirm',
          name: 'overwrite',
          message: `  ${file.dest} already exists. Overwrite?`,
          default: false,
        }])
        if (!overwrite) {
          results.push({ file: file.dest, action: 'skipped (user)', success: true })
          continue
        }
      }

      fs.copyFileSync(srcPath, destPath)
    }

    results.push({ file: file.dest, action: opts.dryRun ? 'would write' : 'written', success: true })
  }

  console.log()
  for (const r of results) {
    const icon = r.success ? chalk.green('✓') : chalk.red('✗')
    console.log(`  ${icon}  ${r.action.padEnd(20)} ${chalk.gray(r.file)}`)
  }

  console.log(chalk.bold.green(`\n  ✓ VibeItSafe installed for ${target}\n`))
  printPostInstallInstructions(target)
}

function getGlobalDir(target: LLMTarget): string {
  switch (target) {
    case 'claude': return path.join(os.homedir(), '.claude')
    case 'gemini': return path.join(os.homedir(), '.gemini')
    case 'codex':  return path.join(os.homedir(), '.codex')
  }
}

function deepMergeSettings(base: any, addition: any): any {
  const merged = { ...base }
  for (const key of Object.keys(addition)) {
    if (Array.isArray(base[key]) && Array.isArray(addition[key])) {
      const existing = new Set(base[key].map((h: any) => h.name))
      const newItems = addition[key].filter((h: any) => !existing.has(h.name))
      merged[key] = [...base[key], ...newItems]
    } else if (typeof base[key] === 'object' && typeof addition[key] === 'object') {
      merged[key] = deepMergeSettings(base[key], addition[key])
    } else {
      merged[key] = addition[key]
    }
  }
  return merged
}

function printPostInstallInstructions(target: LLMTarget) {
  const instructions: Record<LLMTarget, string[]> = {
    claude: [
      'Open Claude Code in your project directory',
      'Run: /vibeitsafe-scan  to scan current changes',
      'Hooks are now active — you\'ll see warnings as you code',
    ],
    gemini: [
      'Open Gemini CLI in your project directory',
      'Gemini will now follow VibeItSafe security rules automatically',
      'Run: gemini "scan this project for security issues using VibeItSafe"',
    ],
    codex: [
      'Open Codex CLI in your project directory',
      'Codex will now follow VibeItSafe security instructions',
      'Run: codex "run a security scan on this project"',
    ],
  }

  console.log('  Next steps:')
  instructions[target].forEach((step, i) => {
    console.log(chalk.cyan(`  ${i + 1}. ${step}`))
  })
  console.log()
}
