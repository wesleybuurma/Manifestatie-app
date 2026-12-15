// Alle datums lokaal (Nederlandse tijd op de telefoon), nooit via toISOString():
// dat is UTC en geeft rond middernacht de verkeerde dag.

const pad = (n: number) => String(n).padStart(2, '0');

export function isoDatum(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function vandaag(): string {
  return isoDatum(new Date());
}

/** 'YYYY-MM-DD' -> Date om 00:00 lokale tijd */
export function naarDatum(iso: string): Date {
  const [j, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(j, (m ?? 1) - 1, d ?? 1);
}

/** Tijdstempel (timestamptz) -> lokale 'YYYY-MM-DD' */
export function datumVanTijd(tijd: string): string {
  return isoDatum(new Date(tijd));
}

const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

export function maandNaam(d: Date = new Date()): string {
  return MAANDEN[d.getMonth()]!;
}

/** "3 november", met jaartal als het niet dit jaar is */
export function datumLang(iso: string): string {
  const d = naarDatum(iso);
  const basis = `${d.getDate()} ${MAANDEN[d.getMonth()]}`;
  return d.getFullYear() === new Date().getFullYear() ? basis : `${basis} ${d.getFullYear()}`;
}

/** "13 dec", met jaartal als het niet dit jaar is */
export function datumKort(iso: string): string {
  const d = naarDatum(iso);
  const basis = `${d.getDate()} ${MAANDEN[d.getMonth()]!.slice(0, 3)}`;
  return d.getFullYear() === new Date().getFullYear() ? basis : `${basis} ${d.getFullYear()}`;
}

export function dagenGeleden(iso: string, nu: Date = new Date()): number {
  const a = naarDatum(iso).getTime();
  const b = naarDatum(isoDatum(nu)).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** "vandaag", "gisteren", "3 dagen geleden", "1 week geleden", "2 maanden geleden" */
export function relatief(iso: string, nu: Date = new Date()): string {
  const n = dagenGeleden(iso, nu);
  if (n <= 0) return 'vandaag';
  if (n === 1) return 'gisteren';
  if (n < 7) return `${n} dagen geleden`;
  if (n < 30) {
    const w = Math.floor(n / 7);
    return w === 1 ? '1 week geleden' : `${w} weken geleden`;
  }
  if (n < 365) {
    const m = Math.floor(n / 30);
    return m === 1 ? '1 maand geleden' : `${m} maanden geleden`;
  }
  return 'meer dan een jaar geleden';
}

export function inZelfdeMaand(iso: string, nu: Date = new Date()): boolean {
  const d = naarDatum(iso);
  return d.getFullYear() === nu.getFullYear() && d.getMonth() === nu.getMonth();
}
