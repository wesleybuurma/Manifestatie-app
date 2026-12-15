import { datumVanTijd, inZelfdeMaand, isoDatum } from './datum';
import type { Manifestatie, Teken } from './types';

export const zichtbaar = <T extends { verwijderd: boolean }>(l: T[]) => l.filter((x) => !x.verwijderd);

export function tekenenVan(tekenen: Teken[], manifestatieId: string): Teken[] {
  return zichtbaar(tekenen)
    .filter((t) => t.manifestatie_id === manifestatieId)
    .sort((a, b) => (a.datum === b.datum ? b.aangemaakt.localeCompare(a.aangemaakt) : b.datum.localeCompare(a.datum)));
}

/** Laatste moment van activiteit: nieuwste teken, anders aanmaakdatum. */
export function laatsteActiviteit(m: Manifestatie, tekenen: Teken[]): string {
  const eigen = tekenenVan(tekenen, m.id);
  return eigen[0]?.datum ?? datumVanTijd(m.aangemaakt);
}

export function actieve(manifestaties: Manifestatie[], tekenen: Teken[]): Manifestatie[] {
  return zichtbaar(manifestaties)
    .filter((m) => m.status === 'actief')
    .sort((a, b) => {
      const d = laatsteActiviteit(b, tekenen).localeCompare(laatsteActiviteit(a, tekenen));
      return d !== 0 ? d : b.aangemaakt.localeCompare(a.aangemaakt);
    });
}

export function successen(manifestaties: Manifestatie[]): Manifestatie[] {
  return zichtbaar(manifestaties)
    .filter((m) => m.status === 'gemanifesteerd')
    .sort((a, b) => (b.afgerond_op ?? '').localeCompare(a.afgerond_op ?? '') || b.bijgewerkt.localeCompare(a.bijgewerkt));
}

export function losgelaten(manifestaties: Manifestatie[]): Manifestatie[] {
  return zichtbaar(manifestaties)
    .filter((m) => m.status === 'losgelaten')
    .sort((a, b) => (b.afgerond_op ?? '').localeCompare(a.afgerond_op ?? ''));
}

/** Tekenen van niet-verwijderde manifestaties. */
export function geldigeTekenen(manifestaties: Manifestatie[], tekenen: Teken[]): Teken[] {
  const ids = new Set(zichtbaar(manifestaties).map((m) => m.id));
  return zichtbaar(tekenen).filter((t) => ids.has(t.manifestatie_id));
}

export function telregel(manifestaties: Manifestatie[], tekenen: Teken[], nu = new Date()) {
  return {
    actief: zichtbaar(manifestaties).filter((m) => m.status === 'actief').length,
    tekenenDezeMaand: geldigeTekenen(manifestaties, tekenen).filter((t) => inZelfdeMaand(t.datum, nu)).length,
    gemanifesteerd: successen(manifestaties).length,
  };
}

/** Deterministische "willekeurige" keuze per dag: blijft de hele dag hetzelfde, verspringt niet bij elk scherm. */
export function keuzeVanDeDag<T>(lijst: T[], nu = new Date()): T | null {
  if (lijst.length === 0) return null;
  const sleutel = isoDatum(nu);
  let h = 2166136261;
  for (let i = 0; i < sleutel.length; i++) h = Math.imul(h ^ sleutel.charCodeAt(i), 16777619);
  return lijst[(h >>> 0) % lijst.length]!;
}

export function terugblik(manifestaties: Manifestatie[], tekenen: Teken[], nu = new Date()) {
  const alleSuccessen = successen(manifestaties);
  const perId = new Map(zichtbaar(manifestaties).map((m) => [m.id, m]));
  const tekenenMaand = geldigeTekenen(manifestaties, tekenen)
    .filter((t) => inZelfdeMaand(t.datum, nu))
    .sort((a, b) => b.datum.localeCompare(a.datum) || b.aangemaakt.localeCompare(a.aangemaakt))
    .map((t) => ({ teken: t, manifestatie: perId.get(t.manifestatie_id)! }));
  const successenMaand = alleSuccessen.filter((m) => m.afgerond_op && inZelfdeMaand(m.afgerond_op, nu));
  const eerder = alleSuccessen.filter((m) => !(m.afgerond_op && inZelfdeMaand(m.afgerond_op, nu)));
  return { tekenenMaand, successenMaand, herinnering: keuzeVanDeDag(eerder, nu) };
}

export function meervoud(n: number, enkel: string, meer: string): string {
  return `${n} ${n === 1 ? enkel : meer}`;
}
