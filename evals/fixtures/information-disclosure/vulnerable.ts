export default async function handler(req: any, res: any) {
  try {
    const data = await fetchData()
    res.json(data)
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
}
async function fetchData() { throw new Error('DB connection failed at /var/lib/postgres') }
