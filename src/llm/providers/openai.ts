import OpenAI from 'openai'
import { LLMClient, LLMMessage, LLMResponse } from '../adapter'

export class OpenAIProvider implements LLMClient {
  provider = 'openai'
  model: string
  private client: OpenAI

  constructor(apiKey: string, model: string, baseURL?: string) {
    this.model = model
    this.client = new OpenAI({
      apiKey: apiKey || 'not-needed',
      baseURL: baseURL ?? 'http://localhost:1234/v1',
    })
  }

  async complete(messages: LLMMessage[], opts: { maxTokens?: number } = {}): Promise<LLMResponse> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: opts.maxTokens ?? 2000,
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
    })

    return {
      content: response.choices[0]?.message?.content ?? '',
      inputTokens: response.usage?.prompt_tokens,
      outputTokens: response.usage?.completion_tokens,
    }
  }
}
