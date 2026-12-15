// Controleert tegen het ECHTE Supabase-project dat je zonder login niets kunt lezen of schrijven,
// en dat ping() werkt (voor de keepalive).
// Gebruik:  node --env-file=.env scripts/rls-check.mjs
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error('VITE_SUPABASE_URL en VITE_SUPABASE_ANON_KEY ontbreken (staan ze in .env?)');
  process.exit(2);
}

const headers = { apikey: key, 'Content-Type': 'application/json' };
// Oude anon keys zijn JWT's (beginnen met eyJ); nieuwe publishable keys (sb_publishable_...) niet.
if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;

let fouten = 0;
const ok = (m) => console.log(`ok:      ${m}`);
const fout = (m) => { fouten++; console.log(`MISLUKT: ${m}`); };

for (const tabel of ['manifestaties', 'tekenen']) {
  const r = await fetch(`${url}/rest/v1/${tabel}?select=*`, { headers });
  const body = await r.text();
  let rijen = null;
  try { rijen = JSON.parse(body); } catch { /* geen JSON */ }
  if (r.ok && Array.isArray(rijen) && rijen.length > 0) {
    fout(`${tabel}: zonder login ${rijen.length} rij(en) leesbaar!`);
  } else {
    ok(`${tabel}: zonder login niets leesbaar (HTTP ${r.status})`);
  }
}

{
  const r = await fetch(`${url}/rest/v1/manifestaties`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ intentie: 'rls-test', herkenningsteken: 'x', categorie: 'Werk' }),
  });
  if (r.ok) fout(`manifestaties: zonder login kon een rij worden toegevoegd (HTTP ${r.status})!`);
  else ok(`manifestaties: zonder login niets toe te voegen (HTTP ${r.status})`);
}

{
  const r = await fetch(`${url}/rest/v1/rpc/ping`, { method: 'POST', headers, body: '{}' });
  const body = (await r.text()).trim();
  if (r.ok && body === '1') ok('ping() geeft 1');
  else fout(`ping() werkt niet (HTTP ${r.status}): ${body.slice(0, 200)}`);
}

console.log(fouten === 0 ? '\nRLS-CHECK GESLAAGD' : `\n${fouten} CONTROLE(S) MISLUKT`);
process.exit(fouten === 0 ? 0 : 1);
