const OPENAI_KEY = "sk-abc123456789012345678901234567890123456789"
const client = { apiKey: OPENAI_KEY }
export async function generateText(prompt: string) {
  return fetch('https://api.openai.com/v1/chat/completions', {
    headers: { 'Authorization': `Bearer ${OPENAI_KEY}` },
    body: JSON.stringify({ model: 'gpt-4', messages: [{ role: 'user', content: prompt }] })
  })
}
