import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const PRICE_TO_PLAN = {
  'price_1U2fKE6nBzbH0n4wrRWPvVBg': 'desk',
  'price_1U2fL76nBzbH0n4weMOOHTFt': 'agency',
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' })
    }

    const missing = ['STRIPE_SECRET_KEY', 'VITE_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].filter(
      (k) => !process.env[k]
    )
    if (missing.length) {
      return res.status(500).json({ error: `Missing server env vars: ${missing.join(', ')}` })
    }

    const { priceId } = req.body || {}
    const plan = PRICE_TO_PLAN[priceId]
    if (!plan) {
      return res.status(400).json({ error: 'Unknown price' })
    }

    const token = (req.headers.authorization || '').replace('Bearer ', '')
    if (!token) {
      return res.status(401).json({ error: 'Missing auth token' })
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
    const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token)
    if (userErr || !userData?.user) {
      return res.status(401).json({ error: 'Invalid session' })
    }

    const { data: profile, error: profileErr } = await supabaseAdmin
      .from('profiles')
      .select('agency_id, role')
      .eq('id', userData.user.id)
      .single()

    if (profileErr || !profile?.agency_id) {
      return res.status(400).json({ error: 'No agency found for this account' })
    }
    if (profile.role !== 'owner') {
      return res.status(403).json({ error: 'Only the agency owner can manage billing' })
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [
        {
          price: priceId,
          quantity: 5,
          adjustable_quantity: { enabled: true, minimum: 5, maximum: 500 },
        },
      ],
      success_url: `${req.headers.origin}/dashboard?checkout=success`,
      cancel_url: `${req.headers.origin}/dashboard?checkout=cancelled`,
      client_reference_id: profile.agency_id,
      metadata: { agency_id: profile.agency_id, plan },
    })
    return res.status(200).json({ url: session.url })
  } catch (err) {
    console.error('create-checkout-session error:', err)
    return res.status(500).json({ error: err.message || 'Could not start checkout' })
  }
}
