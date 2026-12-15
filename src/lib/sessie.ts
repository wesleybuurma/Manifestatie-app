import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { SESSIE_SLEUTEL, supabase } from './supabase';

export type SessieStatus =
  | { soort: 'laden' }
  | { soort: 'uit' }
  | { soort: 'in'; email: string | null; userId: string };

/** Staat er een sessie in de opslag van dit apparaat? (ook als we offline zijn en hem niet kunnen verversen) */
function opgeslagenSessie(): { userId: string; email: string | null } | null {
  try {
    const ruw = localStorage.getItem(SESSIE_SLEUTEL);
    if (!ruw) return null;
    const s = JSON.parse(ruw) as { user?: { id?: string; email?: string } };
    if (!s.user?.id) return null;
    return { userId: s.user.id, email: s.user.email ?? null };
  } catch {
    return null;
  }
}

function uitSessie(s: Session | null): SessieStatus {
  if (s?.user) return { soort: 'in', email: s.user.email ?? null, userId: s.user.id };
  return { soort: 'uit' };
}

/**
 * Houdt bij of Sham is ingelogd.
 * Belangrijk: zonder verbinding kan het token niet ververst worden. Zolang er een sessie
 * in de opslag staat, behandelen we haar dan als ingelogd; de cache (fase 4) toont haar data
 * en wijzigingen wachten in de outbox tot er weer verbinding is.
 */
export function useSessie(): SessieStatus {
  const [status, setStatus] = useState<SessieStatus>({ soort: 'laden' });

  useEffect(() => {
    let actief = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!actief) return;
      if (data.session) return setStatus(uitSessie(data.session));
      const opgeslagen = error ? opgeslagenSessie() : null;
      setStatus(opgeslagen ? { soort: 'in', ...opgeslagen } : { soort: 'uit' });
    });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!actief) return;
      if (event === 'SIGNED_OUT') return setStatus({ soort: 'uit' });
      if (session) setStatus(uitSessie(session));
    });

    return () => {
      actief = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return status;
}
