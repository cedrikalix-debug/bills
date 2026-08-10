-- Enforce the paywall at the database level, not just in the UI.
-- Creating invites and assigning lessons now require the agency to have
-- an active subscription, checked directly against the agencies row.

drop policy "owner can create invites for their agency" on public.agency_invites;
create policy "owner can create invites for their agency"
  on public.agency_invites for insert
  with check (
    agency_id = public.current_agency_id()
    and public.current_role() = 'owner'
    and exists (
      select 1 from public.agencies a
      where a.id = agency_id and a.subscription_status = 'active'
    )
  );

drop policy "owner can assign training in their agency" on public.lesson_assignments;
create policy "owner can assign training in their agency"
  on public.lesson_assignments for insert
  with check (
    agency_id = public.current_agency_id()
    and public.current_role() = 'owner'
    and exists (
      select 1 from public.agencies a
      where a.id = agency_id and a.subscription_status = 'active'
    )
  );
