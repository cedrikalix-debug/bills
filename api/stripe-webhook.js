import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

export const config = { api: { bodyParser: false } }

function buffer(readable) {
  return new Promise((resolve, reject) => {
    const chunks = []
    readable.on('data', (chunk) => chunks.push(chunk))
    readable.on('end', () => resolve(Buffer.concat(chunks)))
    readable.on('error', reject)
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const missing = [
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
    'VITE_SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
  ].filter((k) => !process.env[k])
  if (missing.length) {
    console.error('Missing server env vars:', missing.join(', '))
    return res.status(500).send(`Missing server env vars: ${missing.join(', ')}`)
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
  const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

  const sig = req.headers['stripe-signature']
  const buf = await buffer(req)

  let event
  try {
    event = stripe.webhooks.constructEvent(buf, sig, process.env.STRIPE_WEBHOOK_SECRET)
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message)
    return res.status(400).send(`Webhook signature verification failed: ${err.message}`)
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object
      const agencyId = session.metadata?.agency_id || session.client_reference_id
      const plan = session.metadata?.plan

      let seats = null
      if (session.subscription) {
        const sub = await stripe.subscriptions.retrieve(session.subscription)
        seats = sub.items?.data?.[0]?.quantity ?? null
      }

      if (agencyId) {
        const { error } = await supabaseAdmin
          .from('agencies')
          .update({
            plan,
            seats,
            stripe_customer_id: session.customer,
            stripe_subscription_id: session.subscription,
            subscription_status: 'active',
          })
          .eq('id', agencyId)
        if (error) console.error('Failed to update agency after checkout:', error)
      }
    }

    if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
      const sub = event.data.object
      const { error } = await supabaseAdmin
        .from('agencies')
        .update({
          subscription_status: sub.status,
          seats: sub.items?.data?.[0]?.quantity ?? null,
        })
        .eq('stripe_subscription_id', sub.id)
      if (error) console.error('Failed to update agency on subscription change:', error)
    }
  } catch (err) {
    console.error('Webhook handler error:', err)
    return res.status(500).send('Webhook handler error')
  }

  return res.status(200).json({ received: true })
}
