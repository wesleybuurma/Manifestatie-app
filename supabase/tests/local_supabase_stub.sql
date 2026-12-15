-- ALLEEN VOOR LOKAAL TESTEN, NIET in Supabase uitvoeren.
-- Bootst het deel van Supabase na dat de migratie nodig heeft:
-- rollen anon/authenticated, auth.users, auth.uid() en de ruime standaardrechten
-- die Supabase op nieuwe tabellen in public zet (zodat onze revokes echt getest worden).

create role anon nologin;
create role authenticated nologin;

create schema auth;
create table auth.users (id uuid primary key);

create function auth.uid() returns uuid
language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;

alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;

insert into auth.users (id) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
