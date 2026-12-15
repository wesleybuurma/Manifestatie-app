// E2E-test fase 3: alle schermen en CRUD tegen een nagebootste Supabase (PostgREST in het geheugen).
// Gebruik: npm run build && npx vite preview --port 4173 &  dan: node tests/e2e/fase3.cjs http://localhost:4173 <map-voor-schermafbeeldingen>
const { chromium, devices } = require('playwright');
const [basis, schermDir] = process.argv.slice(2);
const SUPA = 'https://kryixusjqqjjuxwdlbfl.supabase.co';

let fouten = 0;
const ok = (m) => console.log('ok:      ' + m);
const fout = (m) => { fouten++; console.log('MISLUKT: ' + m); };
const check = (v, m) => (v ? ok(m) : fout(m));
const wacht = (locator, m, timeout = 5000) => locator.waitFor({ timeout }).then(() => ok(m), () => fout(m));

function b64(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
const nu = Math.floor(Date.now() / 1000);
const user = { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', aud: 'authenticated', role: 'authenticated', email: 'sham@voorbeeld.nl', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: new Date().toISOString() };
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, email: user.email, role: 'authenticated', aud: 'authenticated', exp: nu + 3600, iat: nu, session_id: 's1' })}.handtekening`;
const sessie = { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: nu + 3600, refresh_token: 'ververs', user };

// "Server": tabellen in het geheugen, met dezelfde last-write-wins-regel als de trigger.
const db = { manifestaties: new Map(), tekenen: new Map() };
const posts = [];
let serverPlat = false;

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ ...devices['iPhone 13'] });
  await context.addInitScript(([s]) => {
    if (!localStorage.getItem('manifestaties-auth-gezet')) {
      localStorage.setItem('manifestaties-auth', s);
      localStorage.setItem('manifestaties-auth-gezet', '1');
    }
  }, [JSON.stringify(sessie)]);
  const page = await context.newPage();
  const consoleFouten = [];
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) consoleFouten.push(m.text()); });
  page.on('pageerror', (e) => consoleFouten.push(String(e)));

  const serverMock = async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.pathname.startsWith('/auth/v1/user')) return json(200, user);
    if (url.pathname.startsWith('/auth/v1/token')) return json(200, sessie);
    if (url.pathname.startsWith('/auth/v1/logout')) return route.fulfill({ status: 204, body: '' });
    const m = url.pathname.match(/^\/rest\/v1\/(manifestaties|tekenen)$/);
    if (!m) return route.abort();
    if (serverPlat) return json(503, { message: 'Service Unavailable' });
    const tabel = db[m[1]];
    if (req.method() === 'GET') {
      const rijen = [...tabel.values()].sort((a, b) => a.id.localeCompare(b.id));
      const offset = Number(url.searchParams.get('offset') ?? 0);
      const limit = Number(url.searchParams.get('limit') ?? 1000);
      return json(200, rijen.slice(offset, offset + limit));
    }
    if (req.method() === 'POST') {
      check(url.searchParams.get('on_conflict') === 'id', `upsert op id (${m[1]})`);
      const body = req.postDataJSON();
      for (const rij of Array.isArray(body) ? body : [body]) {
        posts.push({ tabel: m[1], rij });
        const oud = tabel.get(rij.id);
        if (oud && Date.parse(rij.bijgewerkt) < Date.parse(oud.bijgewerkt)) continue; // LWW: ouder wordt genegeerd
        tabel.set(rij.id, { user_id: user.id, ...rij });
      }
      return route.fulfill({ status: 201, body: '' });
    }
    return json(405, {});
  };
  await context.route(`${SUPA}/**`, serverMock);

  // ---------- Leeg overzicht ----------
  await page.goto(basis);
  await wacht(page.getByRole('heading', { name: 'Hier begint het' }), 'leeg overzicht toont vriendelijke lege staat');
  check(await page.getByText('0 actief · 0 tekenen deze maand · 0 gemanifesteerd').isVisible(), 'telregel bij lege database');
  await page.screenshot({ path: `${schermDir}/f3-1-leeg.png` });

  // ---------- Nieuwe manifestatie: validatie ----------
  await page.getByRole('link', { name: 'Nieuwe manifestatie' }).click();
  await wacht(page.getByRole('heading', { name: 'Nieuwe manifestatie' }), 'FAB opent formulier');
  check(!(await page.getByRole('navigation', { name: 'Hoofdmenu' }).isVisible()), 'geen tabbalk op formulier');
  await page.getByRole('button', { name: 'Opslaan' }).click();
  check(await page.getByText('Schrijf je intentie op.').isVisible(), 'validatie: intentie verplicht');
  check(await page.getByText('Beschrijf hoe je weet dat het er is.').isVisible(), 'validatie: herkenningsteken verplicht');
  check(await page.getByText('Kies een categorie.').isVisible(), 'validatie: categorie verplicht');
  check(posts.length === 0, 'ongeldig formulier stuurt niets naar de server');

  await page.getByLabel('Intentie').fill('  Ik heb een praktijk met een volle agenda  ');
  await page.getByLabel('Waarom, en welk gevoel hoort erbij?').fill('Omdat ik mensen wil helpen.');
  await page.getByLabel('Hoe weet ik dat het er is?').fill('mijn agenda drie weken op rij vol zit.');
  await page.getByRole('button', { name: 'Werk', exact: true }).click();
  check((await page.getByRole('button', { name: 'Werk', exact: true }).getAttribute('aria-pressed')) === 'true', 'categoriechip is gekozen (aria-pressed)');
  await page.screenshot({ path: `${schermDir}/f3-2-nieuw.png` });
  await page.getByRole('button', { name: 'Opslaan' }).click();
  await wacht(page.getByRole('heading', { name: 'Ik heb een praktijk met een volle agenda' }), 'na opslaan: detailscherm');
  const m1 = [...db.manifestaties.values()][0];
  check(m1 && m1.intentie === 'Ik heb een praktijk met een volle agenda', 'server heeft rij met getrimde intentie');
  check(m1 && /^[0-9a-f-]{36}$/.test(m1.id) && m1.status === 'actief' && m1.verwijderd === false, 'id is client-uuid, status actief');

  // Financiën met ë in NFD-vorm moet als NFC op de server komen
  await page.goto(basis + '/nieuw');
  await page.getByLabel('Intentie').fill('Wij hebben een buffer');
  await page.getByLabel('Hoe weet ik dat het er is?').fill('drie maanden spaargeld');
  await page.getByRole('button', { name: 'Financiën' }).click();
  await page.getByRole('button', { name: 'Opslaan' }).click();
  await wacht(page.getByRole('heading', { name: 'Wij hebben een buffer' }), 'tweede manifestatie bewaard');
  const m2 = [...db.manifestaties.values()].find((x) => x.intentie === 'Wij hebben een buffer');
  check(m2 && m2.categorie === 'Financiën'.normalize('NFC'), 'categorie Financiën in NFC');

  // ---------- Tekenen ----------
  await page.goto(basis + '/m/' + m1.id);
  await wacht(page.getByText('Nog geen tekenen.'), 'detail: lege tekenen-staat');
  for (const [tekst, dagenTerug] of [['Website staat online.', 3], ['Eerste intake via de huisarts.', 1], ['Mail van een nieuwe cliënt.', 0]]) {
    await page.getByRole('button', { name: '+ Teken toevoegen' }).click();
    const blad = page.getByRole('dialog', { name: 'Teken toevoegen' });
    await blad.waitFor();
    await blad.getByLabel('Wat zag of merkte je?').fill(tekst);
    const d = new Date(); d.setDate(Math.max(1, d.getDate() - dagenTerug)); // binnen deze maand blijven
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    await blad.getByLabel('Wanneer?').fill(iso);
    await blad.getByRole('button', { name: 'Bewaren' }).click();
    await blad.waitFor({ state: 'detached' });
  }
  check(db.tekenen.size === 3, '3 tekenen op de server');
  check((await page.locator('.teken').count()) === 2, 'detail toont eerst 2 tekenen');
  check(await page.locator('.teken').first().getByText('Mail van een nieuwe cliënt.').isVisible(), 'nieuwste teken bovenaan');
  await page.getByRole('button', { name: 'Alle 3 tekenen bekijken' }).click();
  check((await page.locator('.teken').count()) === 3, '"alle tekenen bekijken" toont alle 3');
  await page.screenshot({ path: `${schermDir}/f3-3-detail.png`, fullPage: true });

  // Teken bewerken en verwijderen (soft delete)
  await page.getByRole('button', { name: /Teken van .* bewerken: Website staat online\./ }).click();
  let blad = page.getByRole('dialog', { name: 'Teken bewerken' });
  await blad.getByLabel('Wat zag of merkte je?').fill('Website staat online!');
  await blad.getByRole('button', { name: 'Bewaren' }).click();
  await blad.waitFor({ state: 'detached' });
  check([...db.tekenen.values()].some((t) => t.tekst === 'Website staat online!'), 'teken bewerkt op server');
  await page.getByRole('button', { name: /Teken van .* bewerken: Website staat online!/ }).click();
  blad = page.getByRole('dialog', { name: 'Teken bewerken' });
  await blad.getByRole('button', { name: 'Teken verwijderen' }).click();
  await blad.getByRole('button', { name: 'Ja, verwijder dit teken' }).click();
  await blad.waitFor({ state: 'detached' });
  const weg = [...db.tekenen.values()].find((t) => t.tekst === 'Website staat online!');
  check(weg && weg.verwijderd === true, 'teken verwijderen = soft delete (rij blijft, verwijderd=true)');
  check((await page.locator('.teken').count()) === 2, 'verwijderd teken niet meer zichtbaar');

  // ---------- Fout bij bewaren: geen valse "bewaard" ----------
  serverPlat = true;
  await page.getByRole('button', { name: '+ Teken toevoegen' }).click();
  blad = page.getByRole('dialog', { name: 'Teken toevoegen' });
  await blad.getByLabel('Wat zag of merkte je?').fill('Dit mag niet stil verdwijnen');
  await blad.getByRole('button', { name: 'Bewaren' }).click();
  await wacht(blad.getByRole('alert'), 'serverfout: melding in het blad, blad blijft open met tekst');
  check((await blad.getByLabel('Wat zag of merkte je?').inputValue()) === 'Dit mag niet stil verdwijnen', 'ingevulde tekst blijft staan na fout');
  serverPlat = false;
  await blad.getByRole('button', { name: 'Bewaren' }).click();
  await blad.waitFor({ state: 'detached' });
  check([...db.tekenen.values()].some((t) => t.tekst === 'Dit mag niet stil verdwijnen'), 'opnieuw proberen lukt');

  // ---------- Bewerken ----------
  await page.getByRole('link', { name: 'Bewerken' }).click();
  await wacht(page.getByRole('heading', { name: 'Manifestatie bewerken' }), 'bewerkscherm');
  check((await page.getByLabel('Intentie').inputValue()) === 'Ik heb een praktijk met een volle agenda', 'bewerkscherm is voorgevuld');
  await page.getByLabel('Intentie').fill('Ik heb een praktijk met een volle agenda en rust');
  await page.getByRole('button', { name: 'Opslaan' }).click();
  await wacht(page.getByRole('heading', { name: 'Ik heb een praktijk met een volle agenda en rust' }), 'bewerking zichtbaar');

  // ---------- Overzicht + filter ----------
  await page.getByRole('link', { name: 'Overzicht' }).click();
  await wacht(page.getByText(/2 actief · 3 tekenen deze maand · 0 gemanifesteerd|2 actief · \d tekenen deze maand · 0 gemanifesteerd/), 'telregel telt actief en tekenen');
  check(await page.getByText(/3 tekenen · laatste vandaag/).isVisible(), 'kaart-meta: aantal tekenen en laatste');
  check(await page.getByText('nog geen tekenen').isVisible(), 'kaart zonder tekenen');
  await page.getByRole('button', { name: 'Financiën' }).click();
  check((await page.locator('.kaartlijst > li').count()) === 1, 'filter Financiën: 1 kaart');
  await page.getByRole('button', { name: 'Gezin' }).click();
  check(await page.getByText('Nog niets in Gezin').isVisible(), 'lege filterstaat');
  await page.getByRole('button', { name: 'Alles' }).click();
  await page.screenshot({ path: `${schermDir}/f3-4-overzicht.png` });

  // ---------- Afvinken + viering ----------
  await page.getByRole('link', { name: /Ik heb een praktijk/ }).click();
  await page.getByRole('button', { name: 'Gemanifesteerd' }).click();
  await wacht(page.getByLabel('Hoe is het gekomen?'), 'afvinkscherm');
  await page.getByLabel('Hoe is het gekomen?').fill('Twee doorverwijzingen en mond-tot-mondreclame.');
  await page.getByRole('button', { name: 'Vier het' }).click();
  await wacht(page.getByText('Gemanifesteerd', { exact: true }), 'viering verschijnt');
  check(await page.locator('.deeltjes span').count() > 0, 'deeltjes zichtbaar (beweging toegestaan)');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${schermDir}/f3-5-viering.png` });
  await page.waitForTimeout(2000);
  const nogBezig = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  check(nogBezig === 0, 'deeltjes gestopt na ~2 s');
  const v = db.manifestaties.get(m1.id);
  check(v.status === 'gemanifesteerd' && v.hoe_gekomen && /^\d{4}-\d\d-\d\d$/.test(v.afgerond_op), 'server: gemanifesteerd, hoe_gekomen, afgerond_op (datum)');

  // Delen: geen navigator.share in Chromium-desktop -> kopiëren
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: basis });
  await page.evaluate(() => { delete Navigator.prototype.share; });
  await page.getByRole('button', { name: 'Deel met Wesley' }).click();
  await wacht(page.getByRole('status').filter({ hasText: 'Gekopieerd' }), 'delen zonder share sheet: gekopieerd + melding');
  const klembord = await page.evaluate(() => navigator.clipboard.readText());
  check(klembord.includes('Ik heb een praktijk') && klembord.includes('Zo is het gekomen'), 'gedeelde tekst bevat intentie en hoe het kwam');
  await page.getByRole('button', { name: 'Klaar' }).click();
  await wacht(page.getByRole('heading', { name: 'Mijn manifestaties' }), 'Klaar gaat naar overzicht');
  check(await page.getByText('1 actief').isVisible(), 'afgevinkte manifestatie niet meer bij actief');

  // ---------- Loslaten ----------
  await page.getByRole('link', { name: /Wij hebben een buffer/ }).click();
  await page.getByRole('button', { name: 'Loslaten' }).click();
  await page.getByRole('dialog', { name: 'Loslaten?' }).getByRole('button', { name: 'Loslaten' }).click();
  await wacht(page.getByText('Je hebt dit losgelaten.'), 'loslaten toont status');
  check(db.manifestaties.get(m2.id).status === 'losgelaten', 'server: losgelaten');

  // ---------- Successen ----------
  await page.goto(basis + '/successen');
  await wacht(page.getByText('1 gemanifesteerd sinds je begon'), 'successenmuur telt');
  check(await page.getByText('Twee doorverwijzingen en mond-tot-mondreclame.').isVisible(), 'successenmuur toont hoe het kwam');
  await page.getByRole('button', { name: 'Losgelaten (1)' }).click();
  check(await page.getByText('Wij hebben een buffer').isVisible(), 'losgelaten uitklapbaar');
  await page.screenshot({ path: `${schermDir}/f3-6-successen.png` });

  // Terugzetten naar actief
  await page.getByRole('link', { name: /Wij hebben een buffer/ }).click();
  await page.getByRole('button', { name: 'Terugzetten naar actief' }).click();
  await wacht(page.getByRole('button', { name: 'Gemanifesteerd' }), 'terugzetten maakt weer actief');
  check(db.manifestaties.get(m2.id).status === 'actief' && db.manifestaties.get(m2.id).afgerond_op === null, 'server: actief, afgerond_op leeg');

  // ---------- Terugblik ----------
  await page.goto(basis + '/terugblik');
  await wacht(page.getByRole('heading', { name: 'Gemanifesteerd deze maand' }), 'terugblik: successen deze maand');
  check(await page.getByText('Mail van een nieuwe cliënt.').isVisible(), 'terugblik: tekenen deze maand');
  await page.screenshot({ path: `${schermDir}/f3-7-terugblik.png`, fullPage: true });

  // ---------- Verwijderen manifestatie (soft) ----------
  await page.goto(basis + '/m/' + m2.id + '/bewerken');
  await page.getByRole('button', { name: 'Manifestatie verwijderen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Verwijderen' }).click();
  await wacht(page.getByRole('heading', { name: 'Mijn manifestaties' }), 'na verwijderen terug naar overzicht');
  check(db.manifestaties.get(m2.id).verwijderd === true, 'server: manifestatie soft-deleted, rij bestaat nog');
  check(!(await page.getByText('Wij hebben een buffer').isVisible()), 'verwijderde manifestatie niet zichtbaar');

  // ---------- Nieuw toestel: lege opslag, alleen inloggen -> alles komt van de server ----------
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript((s) => localStorage.setItem('manifestaties-auth', s), JSON.stringify(sessie));
  await ctx2.route(`${SUPA}/**`, serverMock);
  const p2 = await ctx2.newPage();
  await p2.goto(basis + '/successen');
  await wacht(p2.getByText('1 gemanifesteerd sinds je begon'), 'nieuw toestel: successen komen van de server');
  await p2.goto(basis + '/');
  await wacht(p2.getByText('0 actief · 3 tekenen deze maand · 1 gemanifesteerd'), 'nieuw toestel: telregel klopt (verwijderde niet meegeteld)');
  check(await p2.getByRole('heading', { name: 'Ruimte voor iets nieuws' }).isVisible(), 'alles afgerond: passende lege staat (niet "eerste manifestatie")');
  await ctx2.close();

  // ---------- Instellingen ----------
  await page.goto(basis + '/instellingen');
  await wacht(page.getByText('sham@voorbeeld.nl'), 'instellingen toont account');
  await page.getByRole('switch', { name: /Feestanimatie/ }).uncheck();
  check((await page.evaluate(() => localStorage.getItem('manifestaties-animatie'))) === 'uit', 'animatie-uit bewaard');
  await page.screenshot({ path: `${schermDir}/f3-8-instellingen.png` });
  await page.goto(basis + '/m/' + m1.id + '/viering');
  await page.getByText('Gemanifesteerd', { exact: true }).waitFor();
  check((await page.locator('.deeltjes span').count()) === 0, 'animatie uit: geen deeltjes');

  // ---------- Toegankelijkheid: tikdoelen ----------
  await page.goto(basis + '/');
  await page.getByRole('heading', { name: 'Mijn manifestaties' }).waitFor();
  const klein = await page.evaluate(() =>
    [...document.querySelectorAll('button, a, input, textarea')]
      .filter((e) => e.offsetParent !== null)
      .map((e) => ({ t: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30), r: e.getBoundingClientRect() }))
      .filter((x) => x.r.height < 44 || x.r.width < 44)
      .map((x) => `${x.t} (${Math.round(x.r.width)}x${Math.round(x.r.height)})`),
  );
  check(klein.length === 0, 'alle tikdoelen op overzicht >= 44x44' + (klein.length ? ': ' + klein.join(', ') : ''));

  check(consoleFouten.length === 0, 'geen JavaScript-fouten' + (consoleFouten.length ? ': ' + consoleFouten.join(' | ') : ''));
  await browser.close();
  console.log(fouten === 0 ? '\nALLE FASE-3-TESTS GESLAAGD' : `\n${fouten} TEST(S) MISLUKT`);
  process.exit(fouten ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
