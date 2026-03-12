import { z } from 'zod'

export const LLMProvider = z.enum(['claude', 'gemini', 'codex', 'ollama', 'lmstudio', 'none'])

export const ConfigSchema = z.object({
  version: z.literal(1),
  llm: z.object({
    provider: LLMProvider,
    apiKey: z.string().optional(),
    model: z.string().optional(),
    baseURL: z.string().optional(),
    configured: z.boolean().default(false),
  }),
  pro: z.object({
    token: z.string().optional(),
    apiUrl: z.string().default('https://api.vibeitsafe.com/v1'),
  }).default({}),
  scan: z.object({
    excludePaths: z.array(z.string()).default([
      'node_modules', '.next', 'dist', 'build', '.git',
      '*.test.*', '*.spec.*', 'migrations', 'docs',
    ]),
    failOn: z.enum(['critical', 'high', 'medium', 'low', 'never']).default('never'),
    showTopN: z.number().default(3),
  }).default({}),
  telemetry: z.object({
    enabled: z.boolean().default(true),
    userId: z.string().optional(),
  }).default({}),
})

export type Config = z.infer<typeof ConfigSchema>

export const DEFAULT_MODELS: Record<string, string> = {
  claude: 'claude-sonnet-4-6',
  gemini: 'gemini-2.0-flash',
  codex: 'gpt-4o',
  ollama: 'llama3.2',
  lmstudio: 'local-model',
}
