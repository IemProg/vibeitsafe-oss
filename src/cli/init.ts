import inquirer from 'inquirer'
import chalk from 'chalk'
import ora from 'ora'
import { saveConfig, configExists } from '../config/config'
import { DEFAULT_MODELS } from '../config/schema'
import { testLLMConnection } from '../llm/adapter'
import crypto from 'crypto'

export async function runInit(opts: { reset?: boolean } = {}) {
  console.log(chalk.bold('\n  VibeItSafe — Security scanner for vibe-coded apps\n'))

  if (configExists() && !opts.reset) {
    const { overwrite } = await inquirer.prompt([{
      type: 'confirm',
      name: 'overwrite',
      message: 'VibeItSafe is already initialized. Reconfigure?',
      default: false,
    }])
    if (!overwrite) return
  }

  // Step 1: Choose LLM provider
  const { provider } = await inquirer.prompt([{
    type: 'list',
    name: 'provider',
    message: 'Which AI assistant do you use?',
    choices: [
      { name: 'Claude (Anthropic)  — Claude Code, claude.ai', value: 'claude' },
      { name: 'Gemini (Google)     — Gemini CLI, AI Studio', value: 'gemini' },
      { name: 'Codex (OpenAI)      — Codex CLI, ChatGPT',    value: 'codex'  },
      { name: 'Ollama (Local)      — llama3.2, mistral, etc.',  value: 'ollama'   },
      { name: 'LM Studio (Local)   — any model via localhost',  value: 'lmstudio' },
      { name: 'None / Skip         — Run static scan only',  value: 'none'   },
    ],
  }])

  let apiKey: string | undefined
  let model: string | undefined
  let baseURL: string | undefined
  const isLocalProvider = provider === 'ollama' || provider === 'lmstudio'

  if (provider !== 'none') {
    if (isLocalProvider) {
      // Local provider flow: baseURL + model, no API key
      const defaults = {
        ollama:   { endpoint: 'http://localhost:11434', baseURL: 'http://localhost:11434/v1', detectPath: '/api/tags' },
        lmstudio: { endpoint: 'http://localhost:1234',  baseURL: 'http://localhost:1234/v1',  detectPath: '/v1/models' },
      }
      const cfg = defaults[provider as 'ollama' | 'lmstudio']

      const { endpoint } = await inquirer.prompt([{
        type: 'input',
        name: 'endpoint',
        message: `${provider === 'ollama' ? 'Ollama' : 'LM Studio'} endpoint:`,
        default: cfg.endpoint,
      }])

      baseURL = endpoint.replace(/\/+$/, '') + '/v1'

      // Auto-detect if running
      const detectURL = endpoint.replace(/\/+$/, '') + cfg.detectPath
      const spinner = ora(`Checking ${provider} at ${endpoint}...`).start()
      try {
        const resp = await fetch(detectURL, { signal: AbortSignal.timeout(3000) })
        if (resp.ok) {
          spinner.succeed(chalk.green(`${provider} is running`))
        } else {
          spinner.warn(chalk.yellow(`${provider} responded with status ${resp.status} — continuing anyway`))
        }
      } catch {
        spinner.warn(chalk.yellow(`Could not reach ${provider} at ${endpoint} — make sure it's running before scanning`))
      }

      const defaultModel = DEFAULT_MODELS[provider]
      const modelPrompt = provider === 'ollama'
        ? 'Which model? (e.g. llama3.2, mistral, codellama)'
        : 'Model name (find it in LM Studio → loaded model ID):'

      const { selectedModel } = await inquirer.prompt([{
        type: 'input',
        name: 'selectedModel',
        message: modelPrompt,
        default: defaultModel,
      }])
      model = selectedModel

    } else {
      // Cloud provider flow: API key + model selection
      const providerLabels: Record<string, string> = {
        claude: 'Anthropic API key (sk-ant-...)',
        gemini: 'Google AI API key (AIza...)',
        codex:  'OpenAI API key (sk-...)',
      }
      const envVarNames: Record<string, string> = {
        claude: 'ANTHROPIC_API_KEY',
        gemini: 'GEMINI_API_KEY',
        codex:  'OPENAI_API_KEY',
      }

      const envKey = process.env[envVarNames[provider]]
      if (envKey) {
        const { useEnv } = await inquirer.prompt([{
          type: 'confirm',
          name: 'useEnv',
          message: `Found ${envVarNames[provider]} in environment. Use it?`,
          default: true,
        }])
        if (useEnv) {
          apiKey = envKey
        }
      }

      if (!apiKey) {
        const { key } = await inquirer.prompt([{
          type: 'password',
          name: 'key',
          message: `Enter your ${providerLabels[provider]}:`,
          mask: '*',
          validate: (input: string) => input.trim().length > 10 || 'API key looks too short',
        }])
        apiKey = key.trim()
      }

      const defaultModel = DEFAULT_MODELS[provider]
      const { useDefaultModel } = await inquirer.prompt([{
        type: 'confirm',
        name: 'useDefaultModel',
        message: `Use default model (${defaultModel})?`,
        default: true,
      }])

      if (!useDefaultModel) {
        const modelChoices: Record<string, Array<{ name: string; value: string }>> = {
          claude: [
            { name: 'claude-sonnet-4-6 (recommended)', value: 'claude-sonnet-4-6' },
            { name: 'claude-haiku-4-5 (faster)', value: 'claude-haiku-4-5-20251001' },
            { name: 'claude-opus-4-6 (most capable)', value: 'claude-opus-4-6' },
          ],
          gemini: [
            { name: 'gemini-2.0-flash (recommended)', value: 'gemini-2.0-flash' },
            { name: 'gemini-1.5-pro (more capable)', value: 'gemini-1.5-pro' },
          ],
          codex: [
            { name: 'gpt-4o (recommended)', value: 'gpt-4o' },
            { name: 'gpt-4o-mini (faster)', value: 'gpt-4o-mini' },
          ],
        }
        const { selectedModel } = await inquirer.prompt([{
          type: 'list',
          name: 'selectedModel',
          message: 'Select model:',
          choices: modelChoices[provider],
        }])
        model = selectedModel
      } else {
        model = defaultModel
      }

      const spinner = ora(`Testing connection to ${provider}...`).start()
      try {
        await testLLMConnection(provider, apiKey!, model!)
        spinner.succeed(chalk.green(`Connected to ${model}`))
      } catch (err: any) {
        spinner.fail(chalk.red(`Connection failed: ${err.message}`))
        const { continueAnyway } = await inquirer.prompt([{
          type: 'confirm',
          name: 'continueAnyway',
          message: 'Save config anyway? (You can fix the key later with vibeitsafe init)',
          default: false,
        }])
        if (!continueAnyway) {
          console.log('Aborted. Run vibeitsafe init to try again.')
          process.exit(1)
        }
      }
    }
  }

  const { telemetry } = await inquirer.prompt([{
    type: 'confirm',
    name: 'telemetry',
    message: 'Allow anonymous usage stats? (scan count, score, framework — never your code)',
    default: true,
  }])

  saveConfig({
    version: 1,
    llm: {
      provider: provider as any,
      apiKey,
      model,
      baseURL,
      configured: provider !== 'none',
    },
    pro: { apiUrl: 'https://api.vibeitsafe.com/v1' },
    scan: { excludePaths: ['node_modules', '.next', 'dist', 'build', '.git', '*.test.*', '*.spec.*', 'migrations', 'docs'], failOn: 'never' as const, showTopN: 3 },
    telemetry: {
      enabled: telemetry,
      userId: telemetry ? crypto.randomUUID() : undefined,
    },
  })

  console.log(chalk.bold.green('\n  ✓ VibeItSafe initialized!\n'))
  console.log('  Next steps:')
  console.log(chalk.cyan('  vibeitsafe scan                    ') + '— scan current directory')
  if (provider !== 'none') {
    console.log(chalk.cyan(`  vibeitsafe install --for ${provider.padEnd(7)} `) + `— install ${provider} skills + commands`)
  }
  console.log(chalk.cyan('  vibeitsafe scan --help             ') + '— all options\n')
}
