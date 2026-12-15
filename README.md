# Manifestaties

Persoonlijke iPhone-PWA waarin Sham haar manifestaties vastlegt, tekenen onderweg logt en successen viert.

**Uitgangspunt:** de server (Supabase) is de bron van waarheid, de telefoon is alleen een cache. Gegevens worden nooit hard verwijderd.

> Status: **fase 2** (inloggen). Live op **https://mijn-manifestaties.netlify.app**.

---

## 1. Setup (eenmalig, voor Wesley)

De schermnamen in het Supabase-dashboard veranderen af en toe. Staat iets niet precies waar het hieronder staat, zoek dan op de vetgedrukte naam.

### 1.1 Welk Supabase-project

**Gekozen:** het bestaande project **"wesleybuurma's Project"** (ref `kryixusjqqjjuxwdlbfl`, regio Ierland `eu-west-1`). Daarin staan ook `werkplaats` en de lessen-app. Het gratis plan staat maar 2 actieve projecten toe, en die waren allebei in gebruik.

**Gevolgen van het delen. Lees dit voordat je iets aan dat project verandert:**

- **Login is gedeeld.** E-mailsjablonen, SMTP en "Allow new users to sign up" gelden voor het hele project. De lessen-app heeft één account (laatste login september 2026). Wie daar ooit weer inlogt, krijgt een code in plaats van een link.
- **Raak `public.manifestaties` en `public.tekenen` nooit aan** vanuit migraties van werkplaats of de lessen-app. Geen `drop`, geen `truncate`, geen "reset database".
- **Code van werkplaats of de lessen-app die de secret/service_role key gebruikt, kan Shams data lezen.** Zet zulke code nooit in een plek waar anderen bij kunnen.
- **Pauzeer of verwijder dit project nooit** zonder eerst een export van Shams data te maken (zie Noodherstel).
- Pluspunt: werkplaats houdt het project actief, waardoor het niet snel pauzeert. De keepalive (fase 5) blijft het vangnet.
- Het gratis plan maakt **geen automatische back-ups**. Daarvoor zijn de export en de herinnering in de app (fase 5).

**Ooit naar een eigen project?** Maak een nieuw project aan in **Central EU (Frankfurt)**, voer de migratie uit (1.2), doe 1.3 tot en met 1.7 opnieuw en zet een export terug met *Alles terugzetten*.

### 1.2 Database-migratie uitvoeren

> **Al gedaan** op 15 december 2026 voor het project hierboven, als migratie `manifestatie_init`. Alleen nodig voor een nieuw project.

1. Dashboard > **SQL Editor** > **New query**.
2. Plak de volledige inhoud van `supabase/migrations/20261215000001_init.sql` en klik **Run**.
3. Krijg je een waarschuwing over "destructive operations"? Dat komt door de `revoke`-regels die rechten weghalen. Bevestigen is veilig.
4. Controleer onder **Table Editor** dat `manifestaties` en `tekenen` bestaan en het label **RLS enabled** hebben.

Wil je de Supabase CLI gebruiken in plaats van de SQL Editor? Dan doe je `supabase link` en daarna `supabase db push`. Dat hoeft niet.

### 1.3 Keys in `.env`

1. Dashboard > **Project Settings** > **API Keys** (en **Data API** voor de URL).
2. Kopieer `.env.example` naar `.env` en vul in:
   - `VITE_SUPABASE_URL`: de Project URL, `https://<ref>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: de **publishable** key (`sb_publishable_...`) of de oude **anon public** key.
3. **Nooit** de *secret* of *service_role* key gebruiken. Die omzeilt alle beveiliging en hoort niet in de app en niet in de repo.

De publishable/anon key mag in de app zitten. Hij is openbaar bedoeld: de beveiliging zit in Row Level Security.

### 1.4 Controle: is de database dicht?

Met Node 20 of nieuwer, vanuit de projectmap:

```bash
node --env-file=.env scripts/rls-check.mjs
```

Verwacht: `RLS-CHECK GESLAAGD`. Dat betekent:
- zonder login is geen rij leesbaar;
- zonder login kan niets worden toegevoegd;
- `ping()` werkt.

### 1.5 E-mail: eigen SMTP via Gmail (verplicht)

De ingebouwde mailserver van Supabase **mailt alleen naar leden van jouw Supabase-team** en heeft een zeer lage limiet. Zonder eigen SMTP krijgt Sham dus nooit een code ("Email address not authorized").

**Advies:** maak een **apart Gmail-account** voor de app, bijvoorbeeld `manifestaties.app@gmail.com`. Met het app-wachtwoord hieronder kan Supabase mail versturen *als dat account*. Gebruik je je eigen Gmail, dan kan iedereen die ooit bij jouw Supabase-instellingen komt mailen alsof hij jou is.

1. Zet in dat Google-account **2-stapsverificatie** aan. Zonder 2-stapsverificatie kun je geen app-wachtwoord maken.
2. Ga naar `myaccount.google.com/apppasswords` en maak een app-wachtwoord, bijvoorbeeld met de naam "Supabase". Je krijgt 16 tekens te zien. Bewaar ze in je wachtwoordmanager.
3. Supabase > **Authentication** > **Emails** > **SMTP Settings** > **Enable custom SMTP**:
   - Sender email: het Gmail-adres (moet hetzelfde zijn als de gebruikersnaam)
   - Sender name: `Manifestaties`
   - Host: `smtp.gmail.com`
   - Port: `465`
   - Username: het volledige Gmail-adres
   - Password: het app-wachtwoord van 16 tekens, zonder spaties
4. Opslaan. Kijk daarna onder **Authentication** > **Rate Limits** of het aantal e-mails per uur redelijk staat, bijvoorbeeld 30.

### 1.6 E-mailsjablonen: een code in plaats van een link

Standaard stuurt Supabase een magic link. Die opent Safari in plaats van de app op het beginscherm, en dat willen we niet. Pas daarom **twee** sjablonen aan onder **Authentication** > **Emails** > **Templates**.

**Magic Link** *(gebruikt bij het inloggen van een bestaand account)*

- Onderwerp: `Je inlogcode voor Manifestaties`
- Inhoud:

```html
<h2>Je inlogcode</h2>
<p>Vul deze code in de app in:</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>De code is beperkt geldig. Heb je niet om een code gevraagd? Dan kun je deze mail negeren.</p>
```

**Confirm signup** *(waarschijnlijk gebruikt bij de allereerste keer inloggen)*: hetzelfde onderwerp en dezelfde inhoud.

> Onzeker: ik weet niet zeker welk sjabloon Supabase gebruikt voor de *eerste* login van een nieuw e-mailadres. Daarom passen we beide aan. Dit testen we in fase 2.

**Zet in geen van beide sjablonen `{{ .ConfirmationURL }}`.** Dan is er geen link meer die Safari kan openen.

### 1.7 Instellingen voor de code

Ga naar **Authentication** > **Sign In / Providers** > **Email**:
- **Enable Email provider**: aan.
- **Email OTP Length**: staat op `8` (getest op 15 december). Verander je dit, pas dan ook `CODE_LENGTE` in `src/config.ts` aan.
- **Email OTP Expiration**: `3600` seconden (1 uur) is prima. Dan heeft Sham tijd om haar mail te openen.

### 1.8 Na Shams registratie: aanmeldingen dichtzetten

Pas doen als **Sham** én jouw eventuele **testaccount** bestaan.

1. Controleer onder **Authentication** > **Users** dat Shams account erin staat.
2. Ga naar **Authentication** > **Sign In / Providers** en zet **Allow new users to sign up** uit.
3. Bestaande gebruikers kunnen daarna gewoon met een code inloggen. Nieuwe e-mailadressen worden geweigerd.

**Testaccount:** gebruik een plus-adres, bijvoorbeeld `jouwnaam+test@gmail.com`. Gmail bezorgt dat bij jou, maar Supabase ziet het als een aparte gebruiker. Met dat account kun je testen dat Sham en jij elkaars data niet zien.

**Testaccount later opruimen:** gebruikers met data kunnen niet worden verwijderd. Dat is bewust zo: er staat geen cascade op `user_id`. Wis eerst de testdata met de SQL Editor (als beheerder):

```sql
-- Vervang het id door dat van de TESTgebruiker (Authentication > Users). NIET dat van Sham!
delete from public.tekenen       where user_id = '00000000-0000-0000-0000-000000000000';
delete from public.manifestaties where user_id = '00000000-0000-0000-0000-000000000000';
```

Verwijder daarna de gebruiker onder **Authentication** > **Users**.

### 1.9 Netlify: de repo koppelen (eenmalig)

Het Netlify-project **mijn-manifestaties** bestaat al, en `VITE_SUPABASE_URL` en `VITE_SUPABASE_ANON_KEY` staan er al in. Tot nu toe zet Claude elke versie er handmatig op (upload). Koppel je de repo, dan gebeurt dat bij elke push vanzelf:

1. Ga naar app.netlify.com > **mijn-manifestaties** > **Project configuration** > **Build & deploy** > **Link repository** (of: **Link to Git**).
2. Kies **GitHub** en geef Netlify toegang tot de repo **Manifestatie-app**.
3. Branch: `main`. De build-instellingen komen uit `netlify.toml` en hoeven niet ingevuld te worden. Laat de velden staan zoals Netlify ze voorstelt.
4. Klik **Deploy**. Na 1 tot 2 minuten staat de app op `https://mijn-manifestaties.netlify.app`.

Daarna wordt elke push naar `main` vanzelf een nieuwe versie. In de app verschijnt dan onderaan "Er is een nieuwe versie van de app" met een knop **Vernieuwen**.

**Supabase, Site URL:** zet onder **Authentication** > **URL Configuration** de **Site URL** op `https://mijn-manifestaties.netlify.app`. Inloggen met een code gebruikt die URL niet, maar zo verwijst niets in de mails nog naar een oud adres.

### 1.10 Installeren op de iPhone

1. Open **Safari** (niet Chrome) en ga naar `https://mijn-manifestaties.netlify.app`.
2. Tik op de **deelknop** (vierkant met pijl omhoog) > **Zet op beginscherm** > **Voeg toe**.
3. Open de app voortaan **via het icoon op het beginscherm**, niet via Safari. Het beginscherm-icoon en Safari hebben elk hun eigen opslag. Inloggen in Safari telt niet voor de app op het beginscherm.

---

## 2. Privacy, eerlijk gezegd

- Alleen Sham kan via de app haar gegevens lezen.
- **Jij als eigenaar van het Supabase-project kunt alles lezen** in het dashboard. Het is goed als Sham dat weet.
- De app gebruikt geen analytics en geen tracking. Hij praat alleen met Supabase.

---

## 3. Ontwikkelen en testen

### Databasetests (lokaal, zonder Supabase)

```bash
scripts/test-db.sh
```

Dit start een tijdelijke Postgres 16, bootst het auth-deel van Supabase na (`supabase/tests/local_supabase_stub.sql`, **niet** in Supabase uitvoeren), draait de migratie en test:
- RLS: gebruiker B ziet en wijzigt niets van A; anon ziet niets;
- geen harde deletes en geen truncate;
- last-write-wins: een oudere wijziging of oude import overschrijft niets;
- een telefoonklok die voorloopt wordt gecorrigeerd;
- `ping()`.

Je hebt `initdb`, `pg_ctl` en `psql` nodig. Zet `PG_BIN=/pad/naar/postgres/bin` als ze niet in je PATH staan.

### Inlogtest in de browser (zonder echte mails)

`tests/e2e/inloggen.cjs` test de inlogflow in Chromium met een nagebootste Supabase: geen echte mails, geen echte accounts. Vereist Playwright.

```bash
npm run build && npx vite preview --port 4173
```

En in een tweede terminal:

```bash
node tests/e2e/inloggen.cjs http://localhost:4173 /tmp
```

### Schermentest (fase 3)

`tests/e2e/fase3.cjs` doorloopt alle schermen tegen een nagebootste database in het geheugen: aanmaken (met validatie), tekenen toevoegen/bewerken/verwijderen, een serverfout tijdens bewaren, bewerken, filteren, afvinken met viering, delen, loslaten, terugzetten, verwijderen, terugblik, instellingen, en "nieuw toestel" (alles komt terug van de server). Draai hem op dezelfde manier:

```bash
node tests/e2e/fase3.cjs http://localhost:4173 /tmp
```

### Hoe last-write-wins werkt

Elke wijziging krijgt in de app een tijdstempel `bijgewerkt`: het moment waarop Sham de wijziging maakte. De databasetrigger:
- slaat een update **stil over** als die ouder is dan wat er al staat. Zo overschrijft een late outbox-wijziging of een oude export nooit nieuwere data;
- zet een tijd die meer dan 5 minuten in de toekomst ligt terug naar servertijd. Zo kan een verkeerd ingestelde telefoonklok de rij niet "vastzetten".

---

## 4. Noodherstel

*Volgt in fase 5.*
