import { useState } from 'react';
import { Link } from 'react-router';
import { IcoonOmlaag, IcoonSter } from '../components/Iconen';
import { useData } from '../lib/data';
import { datumLang } from '../lib/datum';
import { losgelaten, successen } from '../lib/selectie';
import { DataStatus } from './DataStatus';

export function Successen() {
  const data = useData();
  const [losOpen, setLosOpen] = useState(false);
  const lijst = successen(data.manifestaties);
  const los = losgelaten(data.manifestaties);

  return (
    <main className="scherm met-tabbalk">
      <header className="kop-gewoon">
        <h1 className="titel">Successen</h1>
        {data.status === 'klaar' && (
          <p className="ondertitel ondertitel-dicht">
            {lijst.length === 0 ? 'Je eerste succes komt eraan' : `${lijst.length} gemanifesteerd sinds je begon`}
          </p>
        )}
      </header>
      <DataStatus />

      {data.status === 'klaar' && lijst.length === 0 && (
        <section className="leeg">
          <p>Als je een manifestatie afvinkt, verschijnt ze hier. Dan kun je teruglezen hoe het gekomen is.</p>
        </section>
      )}

      <ul className="kaartlijst">
        {lijst.map((m) => (
          <li key={m.id}>
            <Link to={`/m/${m.id}`} className="kaart kaart-wit kaart-link">
              <p className="succes-meta">
                <IcoonSter gevuld maat={20} className="icoon-goud" />
                {m.afgerond_op ? `${datumLang(m.afgerond_op)} · ` : ''}
                {m.categorie}
              </p>
              <h2 className="intentie">{m.intentie}</h2>
              {m.hoe_gekomen && <p className="lopende-tekst">{m.hoe_gekomen}</p>}
            </Link>
          </li>
        ))}
      </ul>

      {los.length > 0 && (
        <section className="losgelaten">
          <button type="button" className="uitklap" aria-expanded={losOpen} onClick={() => setLosOpen((o) => !o)}>
            <span>Losgelaten ({los.length})</span>
            <IcoonOmlaag className={losOpen ? 'draai' : ''} />
          </button>
          {losOpen && (
            <ul className="kaartlijst kaartlijst-dicht">
              {los.map((m) => (
                <li key={m.id}>
                  <Link to={`/m/${m.id}`} className="kaart kaart-link kaart-stil">
                    <p className="succes-meta">
                      {m.afgerond_op ? `${datumLang(m.afgerond_op)} · ` : ''}
                      {m.categorie}
                    </p>
                    <h2 className="intentie intentie-klein">{m.intentie}</h2>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
