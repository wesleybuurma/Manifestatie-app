// Vereist Playwright met Chromium. Gebruik: npm run build && npx vite preview --port 4173 &  dan: node tests/e2e/inloggen.cjs http://localhost:4173 <map-voor-schermafbeeldingen>
// E2E-test fase 2: inlogflow met nagebootste Supabase-antwoorden (geen echte mail, geen echte accounts).
const { chromium, devices } = require('playwright');
const [basis, schermDir] = process.argv.slice(2);
const SUPA = 'https://kryixusjqqjjuxwdlbfl.supabase.co';

let fouten = 0;
const ok = (m) => console.log('ok:      ' + m);
const fout = (m) => { fouten++; console.log('MISLUKT: ' + m); };
const check = (v, m) => (v ? ok(m) : fout(m));

function b64(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
const nu = Math.floor(Date.now() / 1000);
const user = { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', aud: 'authenticated', role: 'authenticated', email: 'sham@voorbeeld.nl', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: new Date().toISOString() };
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, email: user.email, role: 'authenticated', aud: 'authenticated', exp: nu + 3600, iat: nu, session_id: 's1' })}.handtekening`;
const sessie = { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: nu + 3600, refresh_token: 'ververs', user };

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await context.newPage();
  const consoleFouten = [];
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) consoleFouten.push(m.text()); });
  page.on('pageerror', (e) => consoleFouten.push(String(e)));

  let modus = { otp: 'ok' };
  const aanroepen = [];
  await context.route(`${SUPA}/**`, async (route) => {
    const url = new URL(route.request().url());
    aanroepen.push(url.pathname);
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.pathname === '/auth/v1/otp') {
      if (modus.otp === 'ratelimit') return json(429, { code: 429, error_code: 'over_email_send_rate_limit', msg: 'email rate limit exceeded' });
      return json(200, {});
    }
    if (url.pathname === '/auth/v1/verify') {
      const body = route.request().postDataJSON();
      if (body.token !== '123456') return json(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' });
      return json(200, sessie);
    }
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, body: '' });
    if (url.pathname === '/auth/v1/user') return json(200, user);
    if (url.pathname === '/auth/v1/token') return json(200, sessie);
    return route.abort(); // al het andere: blokkeren
  });

  await page.goto(basis);
  await page.getByRole('heading', { name: 'Mijn manifestaties' }).waitFor();
  check(await page.getByRole('button', { name: 'Stuur mij een code' }).isVisible(), 'inlogscherm toont "Stuur mij een code"');
  await page.screenshot({ path: `${schermDir}/1-email.png` });

  // Ongeldig adres
  await page.getByLabel('E-mailadres').fill('geen-adres');
  await page.getByRole('button', { name: 'Stuur mij een code' }).click();
  check(await page.getByText('Vul een geldig e-mailadres in.').isVisible(), 'ongeldig e-mailadres wordt afgevangen zonder serververzoek');

  // Rate limit
  modus.otp = 'ratelimit';
  await page.getByLabel('E-mailadres').fill('  Sham@Voorbeeld.nl ');
  await page.getByRole('button', { name: 'Stuur mij een code' }).click();
  await page.getByText('Er is net al een code gestuurd').waitFor({ timeout: 5000 }).then(() => ok('rate limit geeft rustige melding'), () => fout('rate-limit-melding ontbreekt'));

  // Code aanvragen
  modus.otp = 'ok';
  await page.getByRole('button', { name: 'Stuur mij een code' }).click();
  await page.getByLabel('Code uit de mail').waitFor();
  check(await page.getByText('sham@voorbeeld.nl').isVisible(), 'e-mailadres genormaliseerd (spaties/hoofdletters weg)');
  check(await page.getByRole('button', { name: /Nieuwe code over \d+ s/ }).isDisabled(), '"nieuwe code" eerst 60 s geblokkeerd');
  await page.screenshot({ path: `${schermDir}/2-code.png` });

  // iOS sluit de app terwijl Sham haar mail opzoekt
  await page.reload();
  await page.getByLabel('Code uit de mail').waitFor({ timeout: 5000 }).then(() => ok('na herstart: terug bij code invullen'), () => fout('na herstart niet terug bij code'));

  // Verkeerde code (automatisch versturen bij 6 cijfers)
  await page.getByLabel('Code uit de mail').fill('000000');
  await page.getByText('Deze code klopt niet').waitFor({ timeout: 5000 }).then(() => ok('verkeerde code: duidelijke melding, automatisch gecontroleerd'), () => fout('geen melding bij verkeerde code'));
  await page.screenshot({ path: `${schermDir}/3-foute-code.png` });

  // Code geplakt met spatie
  await page.getByLabel('Code uit de mail').fill('123 456');
  await page.getByText('Je bent ingelogd').waitFor({ timeout: 5000 }).then(() => ok('juiste code (met spatie geplakt) logt in'), () => fout('inloggen met juiste code mislukt'));
  check(await page.getByText(/Goede(morgen|middag|navond), Sham/).isVisible(), 'begroeting met naam');
  await page.screenshot({ path: `${schermDir}/4-ingelogd.png` });

  // Sessie blijft bewaard
  await page.reload();
  await page.getByText('Je bent ingelogd').waitFor({ timeout: 5000 }).then(() => ok('na herladen nog ingelogd'), () => fout('sessie niet bewaard'));

  // Offline openen (service worker moet de app leveren)
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // zorgt dat de SW deze pagina beheert
  await context.setOffline(true);
  await page.reload();
  await page.getByText('Je bent ingelogd').waitFor({ timeout: 8000 }).then(() => ok('offline openen: app laadt en blijft ingelogd'), () => fout('offline openen mislukt'));
  await context.setOffline(false);

  // Uitloggen
  await page.getByRole('button', { name: 'Uitloggen' }).click();
  await page.getByRole('button', { name: 'Stuur mij een code' }).waitFor({ timeout: 5000 }).then(() => ok('uitloggen werkt'), () => fout('uitloggen mislukt'));
  check((await page.getByLabel('E-mailadres').inputValue()) === 'sham@voorbeeld.nl', 'na uitloggen staat e-mailadres al ingevuld');

  // Installeerbaarheid (Chromium-check van het manifest)
  const cdp = await context.newCDPSession(page);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  check(installabilityErrors.length === 0, 'installeerbaar volgens Chromium' + (installabilityErrors.length ? ': ' + JSON.stringify(installabilityErrors) : ''));

  const vreemd = aanroepen.filter((p) => !p.startsWith('/auth/v1/'));
  check(vreemd.length === 0, 'geen andere Supabase-verzoeken dan auth');
  check(consoleFouten.length === 0, 'geen JavaScript-fouten' + (consoleFouten.length ? ': ' + consoleFouten.join(' | ') : ''));

  await browser.close();
  console.log(fouten === 0 ? '\nALLE E2E-TESTS GESLAAGD' : `\n${fouten} TEST(S) MISLUKT`);
  process.exit(fouten ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
