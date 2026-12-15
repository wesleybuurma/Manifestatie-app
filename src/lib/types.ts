export const CATEGORIEEN = ['Werk', 'Relatie', 'Gezin', 'Gezondheid', 'Financiën', 'Persoonlijk'] as const;
export type Categorie = (typeof CATEGORIEEN)[number];
export type Status = 'actief' | 'gemanifesteerd' | 'losgelaten';

/** Een rij uit public.manifestaties. Datums als 'YYYY-MM-DD', tijden als ISO-string. */
export interface Manifestatie {
  id: string;
  intentie: string;
  waarom: string | null;
  herkenningsteken: string;
  categorie: Categorie;
  streefdatum: string | null;
  status: Status;
  hoe_gekomen: string | null;
  afgerond_op: string | null;
  aangemaakt: string;
  bijgewerkt: string;
  verwijderd: boolean;
}

/** Een rij uit public.tekenen. */
export interface Teken {
  id: string;
  manifestatie_id: string;
  datum: string;
  tekst: string;
  aangemaakt: string;
  bijgewerkt: string;
  verwijderd: boolean;
}
