import { useState } from 'react';
import { Patroon } from '../components/Patroon';
import { NAAM } from '../config';
import { begroeting } from '../lib/begroeting';
import { supabase } from '../lib/supabase';

/** Tijdelijk startscherm voor fase 2: bewijst dat inloggen en de bewaarde sessie werken. */
export function Welkom({ email }: { email: string | null }) {
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  async function uitloggen() {
    setBezig(true);
    setFout(null);
    // 'local': alleen dit apparaat uitloggen, andere apparaten blijven ingelogd.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    setBezig(false);
    if (error) setFout('Uitloggen lukte niet. Heb je verbinding? Probeer het zo nog eens.');
  }

  return (
    <main className="scherm">
      <header className="kop-patroon">
        <Patroon />
        <p className="begroeting">
          {begroeting()}, {NAAM}
        </p>
        <h1 className="titel">Mijn manifestaties</h1>
      </header>

      <section className="kaart" aria-label="Inlogstatus">
        <p>
          Je bent ingelogd{email ? (
            <>
              {' '}als <strong>{email}</strong>
            </>
          ) : null}
          .
        </p>
        <p className="hulptekst" style={{ marginTop: 8 }}>
          Je blijft ingelogd, ook als je de app sluit. De schermen voor je manifestaties komen in de volgende stap.
        </p>
      </section>

      {fout && (
        <p className="melding melding-fout" role="alert">
          {fout}
        </p>
      )}

      <div className="onderaan">
        <button type="button" className="knop knop-secundair" onClick={uitloggen} disabled={bezig}>
          {bezig ? 'Bezig…' : 'Uitloggen'}
        </button>
      </div>
    </main>
  );
}
