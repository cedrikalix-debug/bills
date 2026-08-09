-- Billing fields on agencies, plus a hard block preventing regular users
-- (even the agency owner) from writing them directly. Only the server-side
-- Stripe webhook, using the service_role key (which bypasses RLS and these
-- column grants), is allowed to set subscription state.

alter table public.agencies
  add column plan text check (plan in ('desk', 'agency', 'network')),
  add column seats int,
  add column stripe_customer_id text unique,
  add column stripe_subscription_id text unique,
  add column subscription_status text;

revoke update (plan, seats, stripe_customer_id, stripe_subscription_id, subscription_status)
  on public.agencies from authenticated;
