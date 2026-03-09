import Stripe from 'stripe'
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export default async function webhookHandler(req: any, res: any) {
  const sig = req.headers['stripe-signature']
  const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  if (event.type === 'checkout.session.completed') {
    await handlePayment(event.data.object)
  }
  res.json({ received: true })
}
async function handlePayment(session: any) { /* process */ }
