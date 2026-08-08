-- One-time backfill: create a profiles row for any existing auth user
-- who signed up before the on_auth_user_created trigger existed.
-- Safe to run more than once (only inserts for users missing a profile).

insert into public.profiles (id, full_name)
select u.id, u.raw_user_meta_data ->> 'full_name'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;
