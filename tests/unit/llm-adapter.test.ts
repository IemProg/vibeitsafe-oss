import { describe, it, expect } from 'vitest'
import { createLLMClient, testLLMConnection } from '../../src/llm/adapter'
import { OpenAIProvider } from '../../src/llm/providers/openai'

describe('LLM Adapter', () => {
  it('exports LLMClient interface types', () => {
    expect(typeof createLLMClient).toBe('function')
    expect(typeof testLLMConnection).toBe('function')
  })

  it('OpenAIProvider constructor accepts baseURL', () => {
    const provider = new OpenAIProvider('test-key', 'gpt-4o', 'http://localhost:1234/v1')
    expect(provider.model).toBe('gpt-4o')
    expect(provider.provider).toBe('openai')
  })

  it('throws when no LLM configured', () => {
    expect(() => createLLMClient()).toThrow()
  })

  it('creates client with overrides', () => {
    const client = createLLMClient({
      provider: 'codex',
      apiKey: 'test',
      model: 'gpt-4o',
      baseURL: 'http://localhost:1234/v1',
    })
    expect(client.model).toBe('gpt-4o')
  })

  it('OpenAIProvider works with ollama defaults (no real API key)', () => {
    const provider = new OpenAIProvider('ollama', 'llama3.2', 'http://localhost:11434/v1')
    expect(provider.model).toBe('llama3.2')
    expect(provider.provider).toBe('openai')
  })

  it('OpenAIProvider works with lmstudio defaults (no real API key)', () => {
    const provider = new OpenAIProvider('lmstudio', 'local-model', 'http://localhost:1234/v1')
    expect(provider.model).toBe('local-model')
    expect(provider.provider).toBe('openai')
  })

  it('testLLMConnection accepts optional baseURL param', () => {
    expect(testLLMConnection.length).toBeGreaterThanOrEqual(3)
  })
})
