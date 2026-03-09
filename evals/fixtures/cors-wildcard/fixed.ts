import cors from 'cors'
import express from 'express'
const app = express()
app.use(cors({ origin: 'https://myapp.com' }))
app.get('/api/data', (req, res) => res.json({ data: 'sensitive' }))
