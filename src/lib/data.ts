import { useSyncExternalStore } from 'react';
import { supabase } from './supabase';
import type { Manifestatie, Teken } from './types';

/**
 * Centrale datalaag. Fase 3: rechtstreeks tegen Supabase, pas bijwerken in de app
 * nadat de server het heeft bevestigd (eerlijk: nooit "bewaard" tonen wat niet bewaard is).
 * Fase 4 zet hier de cache (IndexedDB) en de outbox onder, zonder dat de schermen veranderen.
 */

export interface DataStaat {
  status: 'leeg' | 'laden' | 'klaar' | 'fout';
  fout: string | null;
  /** Alle rijen, ook soft-deleted (de schermen filteren). */
  manifestaties: Manifestatie[];
  tekenen: Teken[];
}

const BEGIN: DataStaat = { status: 'leeg', fout: null, manifestaties: [], tekenen: [] };
let staat: DataStaat = BEGIN;
const luisteraars = new Set<() => void>();

function zet(nieuw: Partial<DataStaat>) {
  staat = { ...staat, ...nieuw };
  luisteraars.forEach((l) => l());
}

export function useData(): DataStaat {
  return useSyncExternalStore(
    (l) => {
      luisteraars.add(l);
      return () => luisteraars.delete(l);
    },
    () => staat,
  );
}

export function wisData() {
  staat = BEGIN;
  luisteraars.forEach((l) => l());
}

const PAGINA = 1000; // Supabase geeft standaard maximaal 1000 rijen per verzoek

/** Haalt ALLE rijen op, in pagina's. Zonder dit zou rij 1001 en verder stil ontbreken. */
async function haalAlles<T>(tabel: 'manifestaties' | 'tekenen'): Promise<T[]> {
  const alles: T[] = [];
  for (let van = 0; ; van += PAGINA) {
    const { data, error } = await supabase
      .from(tabel)
      .select('*')
      .order('id', { ascending: true })
      .range(van, van + PAGINA - 1);
    if (error) throw error;
    alles.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGINA) return alles;
  }
}

export function vertaalDataFout(f: unknown): string {
  const e = f as { message?: string; code?: string; name?: string } | null;
  const bericht = (e?.message ?? '').toLowerCase();
  if (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    bericht.includes('failed to fetch') ||
    bericht.includes('load failed') ||
    bericht.includes('network')
  ) {
    return 'Geen verbinding. Probeer het opnieuw zodra je online bent.';
  }
  if (e?.code === 'PGRST301' || bericht.includes('jwt')) {
    return 'Je sessie is verlopen. Log opnieuw in.';
  }
  return `Er ging iets mis bij het bewaren. ${e?.message ?? ''}`.trim();
}

export async function laad(): Promise<void> {
  zet({ status: staat.status === 'klaar' ? 'klaar' : 'laden', fout: null });
  try {
    const [manifestaties, tekenen] = await Promise.all([
      haalAlles<Manifestatie>('manifestaties'),
      haalAlles<Teken>('tekenen'),
    ]);
    // Een rij die tijdens het ophalen lokaal is bewaard (nieuwer bijgewerkt) niet overschrijven met de oudere serverversie.
    zet({
      status: 'klaar',
      manifestaties: samenvoegen(manifestaties, staat.manifestaties),
      tekenen: samenvoegen(tekenen, staat.tekenen),
      fout: null,
    });
  } catch (f) {
    zet({ status: staat.status === 'klaar' ? 'klaar' : 'fout', fout: vertaalDataFout(f) });
  }
}

function samenvoegen<T extends { id: string; bijgewerkt: string }>(server: T[], lokaal: T[]): T[] {
  const perId = new Map(server.map((r) => [r.id, r]));
  for (const r of lokaal) {
    const s = perId.get(r.id);
    if (!s || Date.parse(r.bijgewerkt) > Date.parse(s.bijgewerkt)) perId.set(r.id, r);
  }
  return [...perId.values()];
}

function vervang<T extends { id: string }>(lijst: T[], rij: T): T[] {
  const i = lijst.findIndex((x) => x.id === rij.id);
  if (i === -1) return [...lijst, rij];
  const kopie = lijst.slice();
  kopie[i] = rij;
  return kopie;
}

/** Tekst netjes maken: Unicode-normalisatie (ë als één teken) en witruimte rond weg. */
export function schoon(t: string): string {
  return t.normalize('NFC').trim();
}
export function schoonOfNull(t: string | null | undefined): string | null {
  const s = schoon(t ?? '');
  return s === '' ? null : s;
}

/** Bewaart een manifestatie (nieuw of gewijzigd). Gooit een Nederlandse foutmelding bij mislukken. */
export async function bewaarManifestatie(m: Manifestatie): Promise<Manifestatie> {
  const rij: Manifestatie = { ...m, bijgewerkt: new Date().toISOString() };
  const { error } = await supabase.from('manifestaties').upsert(rij, { onConflict: 'id' });
  if (error) throw new Error(vertaalDataFout(error));
  zet({ manifestaties: vervang(staat.manifestaties, rij) });
  return rij;
}

export async function bewaarTeken(t: Teken): Promise<Teken> {
  const rij: Teken = { ...t, bijgewerkt: new Date().toISOString() };
  const { error } = await supabase.from('tekenen').upsert(rij, { onConflict: 'id' });
  if (error) throw new Error(vertaalDataFout(error));
  zet({ tekenen: vervang(staat.tekenen, rij) });
  return rij;
}

export function nieuweManifestatie(v: Pick<Manifestatie, 'intentie' | 'waarom' | 'herkenningsteken' | 'categorie' | 'streefdatum'>): Manifestatie {
  const nu = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    intentie: schoon(v.intentie),
    waarom: schoonOfNull(v.waarom),
    herkenningsteken: schoon(v.herkenningsteken),
    categorie: v.categorie.normalize('NFC') as Manifestatie['categorie'],
    streefdatum: v.streefdatum || null,
    status: 'actief',
    hoe_gekomen: null,
    afgerond_op: null,
    aangemaakt: nu,
    bijgewerkt: nu,
    verwijderd: false,
  };
}

export function nieuwTeken(manifestatieId: string, datum: string, tekst: string): Teken {
  const nu = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    manifestatie_id: manifestatieId,
    datum,
    tekst: schoon(tekst),
    aangemaakt: nu,
    bijgewerkt: nu,
    verwijderd: false,
  };
}
