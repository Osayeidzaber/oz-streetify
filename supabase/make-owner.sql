-- Run AFTER schema.sql, once you've created your own login in
-- Supabase Dashboard → Authentication → Users → "Add user" (email + password).
-- Replace the email below with that login, then run this file.
insert into public.staff (user_id, email, name, role)
select id, email, 'Owner', 'owner' from auth.users where email = 'you@example.com'
on conflict (user_id) do update set role = 'owner';
