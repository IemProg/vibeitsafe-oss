#!/usr/bin/env node
import { Command } from 'commander'
import { runInit } from './cli/init'
import { runScan } from './cli/scan'
import { runInstall } from './cli/install'
import { runFix } from './cli/fix'

const program = new Command()

program
  .name('vibeitsafe')
  .description('Security scanner for AI-built apps')
  .version('1.0.0')

program
  .command('init')
  .description('Initialize VibeItSafe and configure your LLM API key')
  .option('--reset', 'Reset existing configuration')
  .action((opts) => runInit(opts))

program
  .command('scan')
  .description('Scan current directory for security vulnerabilities')
  .option('-p, --path <path>', 'Path to scan', '.')
  .option('--fix', 'Auto-remediate safe/obvious issues')
  .option('--output <format>', 'Output format: terminal, json, markdown', 'terminal')
  .option('--fail-on <severity>', 'Exit code 2 if severity found: critical, high, medium, low')
  .option('--severity <levels>', 'Filter findings by severity (comma-separated)')
  .option('--no-llm', 'Skip LLM explanation even if configured')
  .option('--config <path>', 'Path to .vibeitsafe.yml project config')
  .action((opts) => runScan(opts))

program
  .command('install')
  .description('Install VibeItSafe skills and commands for your AI coding assistant')
  .requiredOption('--for <llm>', 'Target LLM: claude, gemini, codex')
  .option('--global', 'Install globally (user-level) instead of project-level')
  .option('--dry-run', 'Show what would be installed without writing files')
  .action((opts) => runInstall(opts))

program
  .command('fix <finding-id>')
  .description('Generate a local fix suggestion for a specific finding')
  .action((findingId, opts) => runFix(findingId, opts))

program.parseAsync(process.argv)
