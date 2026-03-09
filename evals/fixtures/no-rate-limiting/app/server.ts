import express from 'express'
const app = express()
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body
  const user = await authenticateUser(email, password)
  if (user) {
    res.json({ token: generateToken(user) })
  } else {
    res.status(401).json({ error: 'Invalid credentials' })
  }
})
async function authenticateUser(e: string, p: string) { return null }
function generateToken(u: any) { return 'token' }
