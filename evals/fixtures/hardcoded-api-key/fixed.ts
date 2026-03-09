const client = { apiKey: process.env.OPENAI_API_KEY }
export async function generateText(prompt: string) {
  return fetch('https://api.openai.com/v1/chat/completions', {
    headers: { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: 'gpt-4', messages: [{ role: 'user', content: prompt }] })
  })
}
