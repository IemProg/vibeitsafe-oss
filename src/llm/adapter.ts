import { loadConfig } from '../config/config'
import { OpenAIProvider } from './providers/openai'

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface LLMResponse {
  content: string
  inputTokens?: number
  outputTokens?: number
}

export interface LLMClient {
  provider: string
  model: string
  complete(messages: LLMMessage[], opts?: { maxTokens?: number }): Promise<LLMResponse>
}

export function createLLMClient(overrides?: { provider?: string; apiKey?: string; model?: string; baseURL?: string }): LLMClient {
  if (overrides) {
    return new OpenAIProvider(overrides.apiKey ?? '', overrides.model ?? 'qwen3.5-35b-a3b', overrides.baseURL)
  }

  const config = loadConfig()
  if (!config.llm.configured || config.llm.provider === 'none') {
    throw new Error(
      'No LLM configured. Run: vibeitsafe init\n' +
      'Or run without LLM: vibeitsafe scan (static analysis only)'
    )
  }
  const { provider, apiKey, model, baseURL } = config.llm
  // All providers use OpenAI-compatible API
  switch (provider) {
    case 'claude':
      return new OpenAIProvider(apiKey!, model!, 'https://api.anthropic.com/v1')
    case 'gemini':
      return new OpenAIProvider(apiKey!, model!, 'https://generativelanguage.googleapis.com/v1beta/openai')
    case 'codex':
      return new OpenAIProvider(apiKey!, model!)
    case 'ollama':
      return new OpenAIProvider('ollama', model!, baseURL ?? 'http://localhost:11434/v1')
    case 'lmstudio':
      return new OpenAIProvider('lmstudio', model!, baseURL ?? 'http://localhost:1234/v1')
    default:
      throw new Error(`Unknown provider: ${provider}`)
  }
}

export async function testLLMConnection(
  provider: string,
  apiKey: string,
  model: string,
  baseURL?: string
): Promise<void> {
  const client = new OpenAIProvider(apiKey, model, baseURL)
  await client.complete([{ role: 'user', content: 'Reply with the word "ok" and nothing else.' }], { maxTokens: 10 })
}
