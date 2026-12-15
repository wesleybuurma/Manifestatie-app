import { useId, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { FoutMelding } from '../components/Melding';
import { bewaarManifestatie, schoonOfNull, useData } from '../lib/data';
import { vandaag } from '../lib/datum';
import type { Manifestatie } from '../lib/types';
import { DataStatus } from './DataStatus';
import { NietGevonden } from './NietGevonden';

export function Afvinken() {
  const { id } = useParams();
  const data = useData();
  if (data.status !== 'klaar') {
    return (
      <main className="scherm">
        <DataStatus />
      </main>
    );
  }
  const m = data.manifestaties.find((x) => x.id === id && !x.verwijderd);
  if (!m) return <NietGevonden />;
  return <AfvinkFormulier key={m.id} m={m} />;
}

function AfvinkFormulier({ m }: { m: Manifestatie }) {
  const navigate = useNavigate();
  const ids = useId();
  const [hoe, setHoe] = useState(m.hoe_gekomen ?? '');
  const [datum, setDatum] = useState(vandaag());
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);

  async function bevestig(e: React.FormEvent) {
    e.preventDefault();
    if (bezig) return;
    setBezig(true);
    setFout(null);
    try {
      await bewaarManifestatie({ ...m, status: 'gemanifesteerd', hoe_gekomen: schoonOfNull(hoe), afgerond_op: datum || vandaag() });
      // replace: met "terug" kom je niet opnieuw in dit formulier.
      navigate(`/m/${m.id}/viering`, { replace: true });
    } catch (f) {
      setFout((f as Error).message);
      setBezig(false);
    }
  }

  return (
    <main className="scherm">
      <div className="bovenbalk">
        <button type="button" className="knop-tekst" onClick={() => navigate(-1)}>
          Annuleren
        </button>
      </div>
      <p className="bovenlabel">Afvinken</p>
      <h1 className="titel titel-detail">{m.intentie}</h1>

      <section className="kaart blok-weet blok-weet-klein">
        <div>
          <h2 className="kopje">Je zou het weten als…</h2>
          <p>{m.herkenningsteken}</p>
        </div>
      </section>

      <form onSubmit={bevestig} noValidate>
        <div className="veld">
          <label htmlFor={`${ids}-hoe`}>Hoe is het gekomen?</label>
          <textarea
            id={`${ids}-hoe`}
            className="invoer"
            rows={4}
            maxLength={2000}
            placeholder="Wat gebeurde er, wie hielp, wat deed jij?"
            value={hoe}
            onChange={(e) => setHoe(e.target.value)}
          />
          <p className="hulptekst">Mag ook leeg blijven. Fijn om later terug te lezen.</p>
        </div>
        <div className="veld">
          <label htmlFor={`${ids}-datum`}>Wanneer?</label>
          <input id={`${ids}-datum`} type="date" className="invoer" value={datum} max={vandaag()} onChange={(e) => setDatum(e.target.value)} />
        </div>
        <FoutMelding tekst={fout} />
        <div className="onderaan">
          <button type="submit" className="knop knop-primair" disabled={bezig}>
            {bezig ? 'Bewaren…' : 'Vier het'}
          </button>
        </div>
      </form>
    </main>
  );
}
