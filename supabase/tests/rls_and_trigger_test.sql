-- Lokale test van RLS, rechten en de bijgewerkt-trigger.
-- Draai via scripts/test-db.sh. Elke mislukte verwachting breekt af met een foutmelding.
\set ON_ERROR_STOP on
\set QUIET on

create or replace function pg_temp.verwacht(ok boolean, wat text) returns void
language plpgsql as $$
begin
  if not ok then raise exception 'MISLUKT: %', wat; end if;
  raise notice 'ok: %', wat;
end $$;

create or replace function pg_temp.verwacht_fout(sql text, wat text) returns void
language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    raise notice 'ok: % (fout: %)', wat, sqlerrm;
    return;
  end;
  raise exception 'MISLUKT: % (geen fout opgetreden)', wat;
end $$;

grant execute on all functions in schema pg_temp to anon, authenticated;

-- ===== Gebruiker A maakt data aan =====
set role authenticated;
set request.jwt.claim.sub = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

insert into public.manifestaties (id, intentie, herkenningsteken, categorie, bijgewerkt)
values ('11111111-1111-1111-1111-111111111111', 'Ik heb een praktijk met een volle agenda',
        'drie weken vol', 'Werk', '2026-12-01T10:00:00Z');

insert into public.tekenen (id, manifestatie_id, datum, tekst, bijgewerkt)
values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111',
        '2026-12-02', 'Website staat online.', '2026-12-02T10:00:00Z');

select pg_temp.verwacht((select count(*) from public.manifestaties) = 1, 'A ziet eigen manifestatie');
select pg_temp.verwacht((select user_id from public.manifestaties) = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
                        'user_id wordt automatisch auth.uid()');
select pg_temp.verwacht((select count(*) from public.tekenen) = 1, 'A ziet eigen teken');

insert into public.manifestaties (intentie, herkenningsteken, categorie)
values ('Ik heb rust', 'x', 'Financiën');
select pg_temp.verwacht(true, 'categorie Financiën (met trema) wordt geaccepteerd');

select pg_temp.verwacht_fout(
  $q$insert into public.manifestaties (intentie, herkenningsteken, categorie) values ('x','x','Hobby')$q$,
  'onbekende categorie wordt geweigerd');

-- ===== Geen harde deletes, geen truncate =====
select pg_temp.verwacht_fout($q$delete from public.tekenen$q$, 'A kan niet hard deleten');
select pg_temp.verwacht_fout($q$truncate public.tekenen$q$, 'A kan niet truncaten');

-- ===== Last-write-wins =====
update public.manifestaties set intentie = 'OUD', bijgewerkt = '2026-11-01T00:00:00Z'
where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.verwacht((select intentie from public.manifestaties where id = '11111111-1111-1111-1111-111111111111')
                        = 'Ik heb een praktijk met een volle agenda', 'oudere update wordt overgeslagen');

update public.manifestaties set intentie = 'Nieuw', bijgewerkt = '2026-12-05T00:00:00Z'
where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.verwacht((select intentie from public.manifestaties where id = '11111111-1111-1111-1111-111111111111')
                        = 'Nieuw', 'nieuwere update wordt toegepast');

update public.manifestaties set intentie = 'Nieuw', bijgewerkt = '2026-12-05T00:00:00Z'
where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.verwacht(true, 'dezelfde update dubbel versturen geeft geen fout');

-- Upsert (zoals de outbox doet) met oude data: geen fout, maar ook geen overschrijving.
insert into public.manifestaties (id, intentie, herkenningsteken, categorie, bijgewerkt)
values ('11111111-1111-1111-1111-111111111111', 'OUDE IMPORT', 'x', 'Werk', '2026-01-01T00:00:00Z')
on conflict (id) do update set intentie = excluded.intentie, bijgewerkt = excluded.bijgewerkt;
select pg_temp.verwacht((select intentie from public.manifestaties where id = '11111111-1111-1111-1111-111111111111')
                        = 'Nieuw', 'oude upsert (bijv. import) overschrijft niets');

-- Klok ver in de toekomst wordt teruggezet.
update public.manifestaties set intentie = 'Toekomst', bijgewerkt = '2099-01-01T00:00:00Z'
where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.verwacht((select bijgewerkt from public.manifestaties where id = '11111111-1111-1111-1111-111111111111')
                        < now() + interval '1 minute', 'bijgewerkt in de toekomst wordt servertijd');

-- Soft delete en herstel.
update public.tekenen set verwijderd = true, bijgewerkt = now() where id = '22222222-2222-2222-2222-222222222222';
update public.tekenen set verwijderd = false, bijgewerkt = now() + interval '1 second'
where id = '22222222-2222-2222-2222-222222222222';
select pg_temp.verwacht((select not verwijderd from public.tekenen), 'soft delete en herstel werken');

-- user_id omzetten naar iemand anders mag niet.
select pg_temp.verwacht_fout(
  $q$update public.manifestaties set user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', bijgewerkt = now() + interval '2 seconds'$q$,
  'A kan rij niet aan B geven');

-- ===== Gebruiker B probeert bij A's data te komen =====
set request.jwt.claim.sub = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

select pg_temp.verwacht((select count(*) from public.manifestaties) = 0, 'B ziet geen manifestaties van A');
select pg_temp.verwacht((select count(*) from public.tekenen) = 0, 'B ziet geen tekenen van A');

update public.manifestaties set intentie = 'gekaapt', bijgewerkt = now() + interval '3 seconds';
select pg_temp.verwacht_fout(
  $q$insert into public.manifestaties (id, intentie, herkenningsteken, categorie)
     values ('11111111-1111-1111-1111-111111111111', 'gekaapt', 'x', 'Werk')
     on conflict (id) do update set intentie = excluded.intentie$q$,
  'B kan A''s rij niet overschrijven via upsert');
select pg_temp.verwacht_fout(
  $q$insert into public.manifestaties (intentie, herkenningsteken, categorie, user_id)
     values ('x', 'x', 'Werk', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$q$,
  'B kan geen rij namens A aanmaken');
select pg_temp.verwacht_fout(
  $q$insert into public.tekenen (manifestatie_id, datum, tekst)
     values ('11111111-1111-1111-1111-111111111111', '2026-12-10', 'x')$q$,
  'B kan geen teken aan A''s manifestatie hangen');

-- ===== Niet ingelogd (anon) =====
reset role;
set role anon;
set request.jwt.claim.sub = '';

select pg_temp.verwacht_fout($q$select * from public.manifestaties$q$, 'anon kan manifestaties niet lezen');
select pg_temp.verwacht_fout($q$select * from public.tekenen$q$, 'anon kan tekenen niet lezen');
select pg_temp.verwacht_fout(
  $q$insert into public.manifestaties (intentie, herkenningsteken, categorie) values ('x','x','Werk')$q$,
  'anon kan niets toevoegen');
select pg_temp.verwacht(public.ping() = 1, 'anon kan ping() aanroepen');

-- ===== Controle als A: niets is gekaapt =====
reset role;
set role authenticated;
set request.jwt.claim.sub = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select pg_temp.verwacht((select intentie from public.manifestaties where id = '11111111-1111-1111-1111-111111111111')
                        = 'Toekomst', 'A''s data is na B''s pogingen ongewijzigd');

reset role;
\echo 'ALLE DATABASETESTS GESLAAGD'
