-- Manifestatie-app: basisschema
-- Principes:
--   * De server is de bron van waarheid. Rijen worden nooit hard verwijderd (soft delete via `verwijderd`).
--   * Elke rij is alleen zichtbaar en wijzigbaar voor de eigenaar (RLS op user_id = auth.uid()).
--   * Last-write-wins op `bijgewerkt`: de client stuurt het moment van de wijziging mee.
--     Een update die OUDER is dan wat er al staat, wordt stil overgeslagen.
--     Zo kan een late outbox-wijziging of een oude import nooit nieuwere data overschrijven.

-- ---------------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------------

create table public.manifestaties (
  id               uuid primary key default gen_random_uuid(),
  -- Bewust GEEN "on delete cascade": een gebruiker met data kan niet per ongeluk verwijderd worden.
  user_id          uuid not null default auth.uid() references auth.users (id),
  intentie         text not null,
  waarom           text,
  herkenningsteken text not null,
  categorie        text not null
                   check (categorie in ('Werk', 'Relatie', 'Gezin', 'Gezondheid', 'Financiën', 'Persoonlijk')),
  streefdatum      date,
  status           text not null default 'actief'
                   check (status in ('actief', 'gemanifesteerd', 'losgelaten')),
  hoe_gekomen      text,
  afgerond_op      date,
  aangemaakt       timestamptz not null default now(),
  bijgewerkt       timestamptz not null default now(),
  verwijderd       boolean not null default false
);

create table public.tekenen (
  id              uuid primary key default gen_random_uuid(),
  manifestatie_id uuid not null references public.manifestaties (id) on delete cascade,
  user_id         uuid not null default auth.uid() references auth.users (id),
  datum           date not null,
  tekst           text not null,
  aangemaakt      timestamptz not null default now(),
  bijgewerkt      timestamptz not null default now(),
  verwijderd      boolean not null default false
);

create index manifestaties_user_id_idx  on public.manifestaties (user_id);
create index tekenen_user_id_idx        on public.tekenen (user_id);
create index tekenen_manifestatie_id_idx on public.tekenen (manifestatie_id);

-- ---------------------------------------------------------------------------
-- bijgewerkt-trigger (last-write-wins, bestand tegen klokfouten)
-- ---------------------------------------------------------------------------

create or replace function public.zet_bijgewerkt()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Geen tijd meegegeven: servertijd.
  if new.bijgewerkt is null then
    new.bijgewerkt := now();
  end if;

  -- Telefoonklok loopt ver voor: terugzetten naar servertijd,
  -- anders zou die wijziging alle toekomstige wijzigingen blokkeren.
  if new.bijgewerkt > now() + interval '5 minutes' then
    new.bijgewerkt := now();
  end if;

  if tg_op = 'UPDATE' then
    -- Oudere wijziging dan wat er staat: stil overslaan (rij blijft ongewijzigd).
    -- Gelijke tijd mag wel: dubbel versturen van dezelfde wijziging is dan onschuldig.
    if new.bijgewerkt < old.bijgewerkt then
      return null;
    end if;
  end if;

  return new;
end;
$$;

create trigger manifestaties_bijgewerkt
  before insert or update on public.manifestaties
  for each row execute function public.zet_bijgewerkt();

create trigger tekenen_bijgewerkt
  before insert or update on public.tekenen
  for each row execute function public.zet_bijgewerkt();

revoke execute on function public.zet_bijgewerkt() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Rechten: alleen ingelogde gebruikers, alleen select/insert/update.
-- Geen delete en geen truncate (TRUNCATE omzeilt RLS).
-- ---------------------------------------------------------------------------

revoke all on public.manifestaties from anon, authenticated;
revoke all on public.tekenen       from anon, authenticated;

grant select, insert, update on public.manifestaties to authenticated;
grant select, insert, update on public.tekenen       to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.manifestaties enable row level security;
alter table public.tekenen       enable row level security;

create policy "manifestaties: eigen rijen lezen"
  on public.manifestaties for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "manifestaties: eigen rijen toevoegen"
  on public.manifestaties for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "manifestaties: eigen rijen wijzigen"
  on public.manifestaties for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "tekenen: eigen rijen lezen"
  on public.tekenen for select to authenticated
  using ((select auth.uid()) = user_id);

-- Een teken mag alleen aan een EIGEN manifestatie hangen
-- (een foreign key controleert dat zelf niet, die negeert RLS).
create policy "tekenen: eigen rijen toevoegen"
  on public.tekenen for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.manifestaties m
      where m.id = manifestatie_id and m.user_id = (select auth.uid())
    )
  );

create policy "tekenen: eigen rijen wijzigen"
  on public.tekenen for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.manifestaties m
      where m.id = manifestatie_id and m.user_id = (select auth.uid())
    )
  );

-- Bewust GEEN delete-policies: de app doet alleen soft deletes.

-- ---------------------------------------------------------------------------
-- Keepalive
-- ---------------------------------------------------------------------------

create or replace function public.ping()
returns int
language sql
stable
set search_path = ''
as $$
  select 1;
$$;

revoke execute on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;
