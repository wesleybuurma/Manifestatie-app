import { useId, useState } from 'react';
import { FoutMelding } from '../components/Melding';
import { wisData } from '../lib/data';
import { animatieAan, zetAnimatie } from '../lib/voorkeuren';
import { supabase } from '../lib/supabase';

export function Instellingen({ email }: { email: string | null }) {
  const ids = useId();
  const [animatie, setAnimatie] = useState(animatieAan);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);

  async function uitloggen() {
    setBezig(true);
    setFout(null);
    // 'local': alleen dit toestel. Je gegevens blijven op de server.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      setBezig(false);
      setFout('Uitloggen lukte niet. Heb je verbinding? Probeer het zo nog eens.');
      return;
    }
    wisData();
  }

  return (
    <main className="scherm met-tabbalk">
      <header className="kop-gewoon">
        <h1 className="titel">Instellingen</h1>
      </header>

      <section className="sectie">
        <h2 className="sectie-titel">Weergave</h2>
        <div className="kaart kaart-wit instelling">
          <label htmlFor={`${ids}-anim`} className="instelling-tekst">
            <span className="instelling-naam">Feestanimatie</span>
            <span className="hulptekst">Deeltjes bij een gevierd succes. Staat ook uit als je iPhone ‘Verminder beweging’ gebruikt.</span>
          </label>
          <input
            id={`${ids}-anim`}
            type="checkbox"
            role="switch"
            className="schakelaar"
            checked={animatie}
            onChange={(e) => {
              setAnimatie(e.target.checked);
              zetAnimatie(e.target.checked);
            }}
          />
        </div>
      </section>

      <section className="sectie">
        <h2 className="sectie-titel">Je gegevens</h2>
        <div className="kaart kaart-wit">
          <p>Alles wat je opschrijft wordt bewaard op de server, niet alleen op deze telefoon. Een nieuwe telefoon? Gewoon inloggen.</p>
          <p className="hulptekst" style={{ marginTop: 8 }}>
            Een back-up maken (exporteren) komt in een volgende versie.
          </p>
        </div>
      </section>

      <section className="sectie">
        <h2 className="sectie-titel">Account</h2>
        <div className="kaart kaart-wit">
          <p>
            Ingelogd als <strong className="breek">{email ?? 'onbekend'}</strong>
          </p>
        </div>
        <FoutMelding tekst={fout} />
        <div className="knoppen-stapel">
          <button type="button" className="knop knop-secundair" onClick={() => void uitloggen()} disabled={bezig}>
            {bezig ? 'Bezig…' : 'Uitloggen'}
          </button>
        </div>
      </section>
    </main>
  );
}
