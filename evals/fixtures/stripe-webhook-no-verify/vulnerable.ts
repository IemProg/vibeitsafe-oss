import Stripe from 'stripe'
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export default async function webhookHandler(req: any, res: any) {
  const event = JSON.parse(req.body)
  if (event.type === 'checkout.session.completed') {
    await handlePayment(event.data.object)
  }
  res.json({ received: true })
}
async function handlePayment(session: any) { /* process */ }
