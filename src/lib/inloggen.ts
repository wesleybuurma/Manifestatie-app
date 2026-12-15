import { CODE_LENGTE } from '../config';
import { supabase } from './supabase';

const OPSLAG = 'manifestaties-inlog';
const CODE_GELDIG_MS = 60 * 60 * 1000; // gelijk aan Email OTP Expiration (3600 s)
export const OPNIEUW_NA_MS = 60 * 1000; // Supabase staat standaard 1 code per 60 s toe

export interface Wachtend {
  email: string;
  verstuurdOp: number;
}

/**
 * Onthoudt dat er een code onderweg is. iOS sluit een beginscherm-app soms af
 * terwijl Sham in Mail haar code opzoekt; dan moet ze direct terugkomen bij "vul je code in".
 */
export function leesWachtend(): Wachtend | null {
  try {
    const ruw = localStorage.getItem(OPSLAG);
    if (!ruw) return null;
    const w = JSON.parse(ruw) as Wachtend;
    if (!w.email || Date.now() - w.verstuurdOp > CODE_GELDIG_MS) return null;
    return w;
  } catch {
    return null;
  }
}

function bewaarWachtend(w: Wachtend | null) {
  try {
    if (w) localStorage.setItem(OPSLAG, JSON.stringify(w));
    else localStorage.removeItem(OPSLAG);
  } catch {
    /* privémodus zonder opslag: dan alleen in het geheugen */
  }
}

export function vergeetWachtend() {
  bewaarWachtend(null);
}

export function laatsteEmail(): string {
  try {
    return localStorage.getItem(`${OPSLAG}-laatste-email`) ?? '';
  } catch {
    return '';
  }
}

export function normaliseerEmail(e: string): string {
  return e.trim().toLowerCase();
}

export function isGeldigEmail(e: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

/** Supabase-fout omzetten naar een rustige Nederlandse zin. */
export function vertaalFout(fout: unknown): string {
  const f = fout as { code?: string; status?: number; name?: string; message?: string } | null;
  const code = f?.code ?? '';
  const bericht = (f?.message ?? '').toLowerCase();

  if (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    f?.name === 'AuthRetryableFetchError' ||
    f?.name === 'TypeError' ||
    bericht.includes('failed to fetch') ||
    bericht.includes('load failed') ||
    bericht.includes('network')
  ) {
    return 'Geen verbinding. Probeer het opnieuw zodra je online bent.';
  }
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || f?.status === 429) {
    return 'Er is net al een code gestuurd. Wacht een minuut en probeer het dan opnieuw.';
  }
  if (code === 'email_address_invalid' || code === 'validation_failed') {
    return 'Dit e-mailadres lijkt niet te kloppen.';
  }
  if (code === 'otp_expired' || bericht.includes('expired') || bericht.includes('invalid')) {
    return 'Deze code klopt niet of is verlopen. Controleer de cijfers of vraag een nieuwe code aan.';
  }
  if (code === 'signup_disabled' || code === 'otp_disabled' || bericht.includes('signups not allowed')) {
    return 'Dit e-mailadres heeft geen toegang tot deze app.';
  }
  if (code === 'email_address_not_authorized' || bericht.includes('not authorized')) {
    return 'De mailserver is nog niet ingesteld (custom SMTP in Supabase). Vraag Wesley dit te regelen.';
  }
  return `Er ging iets mis. Probeer het zo nog eens.${f?.message ? ` (${f.message})` : ''}`;
}

export async function vraagCode(emailRuw: string): Promise<{ ok: true; wachtend: Wachtend } | { ok: false; fout: string }> {
  const email = normaliseerEmail(emailRuw);
  if (!isGeldigEmail(email)) return { ok: false, fout: 'Vul een geldig e-mailadres in.' };

  const { error } = await supabase.auth.signInWithOtp({
    email,
    // Nieuwe accounts mogen (voor Shams eerste keer). Daarna zet Wesley aanmeldingen dicht in Supabase.
    options: { shouldCreateUser: true },
  });
  if (error) return { ok: false, fout: vertaalFout(error) };

  const wachtend = { email, verstuurdOp: Date.now() };
  bewaarWachtend(wachtend);
  try {
    localStorage.setItem(`${OPSLAG}-laatste-email`, email);
  } catch {
    /* geen opslag */
  }
  return { ok: true, wachtend };
}

export function schoonCode(c: string): string {
  return c.replace(/\D/g, '');
}

export async function controleerCode(email: string, codeRuw: string): Promise<{ ok: true } | { ok: false; fout: string }> {
  const token = schoonCode(codeRuw);
  if (token.length < CODE_LENGTE) return { ok: false, fout: `De code bestaat uit ${CODE_LENGTE} cijfers.` };

  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
  if (error) return { ok: false, fout: vertaalFout(error) };

  bewaarWachtend(null);
  return { ok: true };
}
