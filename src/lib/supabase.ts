import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !key) {
  throw new Error('VITE_SUPABASE_URL en VITE_SUPABASE_ANON_KEY ontbreken. Zie .env.example.');
}

/** Sleutel waaronder de sessie in localStorage staat. Eigen naam, zodat niets anders hem overschrijft. */
export const SESSIE_SLEUTEL = 'manifestaties-auth';

export const supabase = createClient(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // Geen magic links: de URL bevat nooit een sessie.
    detectSessionInUrl: false,
    storageKey: SESSIE_SLEUTEL,
  },
});
