import { getFirestore } from 'firebase-admin/firestore'
const db = getFirestore()
export async function getUserDocs(req: any, res: any) {
  const docs = await db.collection('documents').where('userId', '==', req.params.userId).get()
  res.json(docs.docs.map(d => d.data()))
}
