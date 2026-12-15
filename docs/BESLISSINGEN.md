# Beslissingen (fase 0, 15 december 2026)

1. **Last-write-wins met clienttijd.** De client stuurt `bijgewerkt` mee. De trigger slaat oudere updates stil over en zet tijden van meer dan 5 minuten in de toekomst terug naar servertijd. Dit wijkt af van "trigger zet altijd now()". Reden: anders overschrijft een late outbox-wijziging of oude import nieuwere data.
2. **Import heeft twee modi:** *Samenvoegen* (last-write-wins, standaard) en *Alles terugzetten* (krijgt nieuwe tijdstempels, met bevestiging).
3. **Back-ups:** alleen export, plus een herinnering in de app als de laatste export meer dan 30 dagen oud is. Geen Pro-plan, geen automatische dump.
4. **E-mail:** eigen SMTP via Gmail, het liefst een apart Gmail-account.
5. **Hosting:** Netlify (Wesley heeft een account). Er wordt al in fase 2 gedeployd, omdat een iPhone alleen via HTTPS als beginscherm-app te testen is.
6. **Namen:** "Sham" en "Wesley" staan vast in `src/config.ts`.
7. **Vormgeving:** Terugblik en Instellingen zelf ontworpen in dezelfde stijl.
8. **Extra functies:** manifestatie bewerken, teken bewerken en verwijderen, succes of losgelaten item heropenen.
9. **Lettertypes:** zelf meegeleverd via @fontsource, geen runtime-calls naar Google Fonts.
10. **Lighthouse:** de PWA-categorie bestaat vermoedelijk niet meer in Lighthouse 12+. Daarom Lighthouse 11 plus de installeerbaarheidscheck in Chrome. Wordt gecontroleerd in fase 6.
11. **Foreign key `user_id` zonder cascade:** een gebruiker met data kan niet worden verwijderd.
12. **Bekende grens:** wat offline is ingevoerd en nog in de outbox staat, gaat verloren als Safari-gegevens worden gewist of de telefoon kwijtraakt vóór de volgende sync.
13. **Supabase-project (15 december 2026):** gedeeld met werkplaats en de lessen-app (`kryixusjqqjjuxwdlbfl`, Ierland). Reden: het gratis plan staat maar 2 actieve projecten toe. Login-instellingen zijn gedeeld; zie README 1.1 voor de gevolgen. Afwijking van de eis "eu-central-1": het blijft EU, maar het is Ierland.
