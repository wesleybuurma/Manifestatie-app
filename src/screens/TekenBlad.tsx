import { useEffect, useId, useState } from 'react';
import { Onderblad } from '../components/Dialoog';
import { FoutMelding } from '../components/Melding';
import { bewaarTeken, nieuwTeken, schoon } from '../lib/data';
import { vandaag } from '../lib/datum';
import type { Teken } from '../lib/types';

/** Onderblad om een teken toe te voegen (teken = null) of te bewerken/verwijderen. */
export function TekenBlad({
  open,
  manifestatieId,
  teken,
  onSluit,
}: {
  open: boolean;
  manifestatieId: string;
  teken: Teken | null;
  onSluit: () => void;
}) {
  const ids = useId();
  const [tekst, setTekst] = useState('');
  const [datum, setDatum] = useState(vandaag());
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [zekerVerwijderen, setZekerVerwijderen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTekst(teken?.tekst ?? '');
    setDatum(teken?.datum ?? vandaag());
    setFout(null);
    setBezig(false);
    setZekerVerwijderen(false);
  }, [open, teken]);

  async function bewaar(e: React.FormEvent) {
    e.preventDefault();
    if (bezig) return;
    if (schoon(tekst) === '') {
      setFout('Schrijf kort op wat je zag of merkte.');
      return;
    }
    if (!datum) {
      setFout('Kies een datum.');
      return;
    }
    setBezig(true);
    setFout(null);
    try {
      await bewaarTeken(teken ? { ...teken, tekst: schoon(tekst), datum } : nieuwTeken(manifestatieId, datum, tekst));
      onSluit();
    } catch (f) {
      setFout((f as Error).message);
      setBezig(false);
    }
  }

  async function verwijder() {
    if (!teken) return;
    if (!zekerVerwijderen) {
      setZekerVerwijderen(true);
      return;
    }
    setBezig(true);
    setFout(null);
    try {
      await bewaarTeken({ ...teken, verwijderd: true });
      onSluit();
    } catch (f) {
      setFout((f as Error).message);
      setBezig(false);
    }
  }

  return (
    <Onderblad titel={teken ? 'Teken bewerken' : 'Teken toevoegen'} open={open} onSluit={onSluit}>
      <form onSubmit={bewaar} noValidate>
        <div className="veld veld-compact">
          <label htmlFor={`${ids}-tekst`}>Wat zag of merkte je?</label>
          <textarea
            id={`${ids}-tekst`}
            className="invoer"
            rows={3}
            maxLength={2000}
            placeholder="Bv. een nieuwe aanmelding via de huisarts"
            value={tekst}
            onChange={(e) => setTekst(e.target.value)}
          />
        </div>
        <div className="veld">
          <label htmlFor={`${ids}-datum`}>Wanneer?</label>
          <input
            id={`${ids}-datum`}
            type="date"
            className="invoer"
            value={datum}
            max={vandaag()}
            onChange={(e) => setDatum(e.target.value)}
          />
        </div>
        <FoutMelding tekst={fout} />
        <div className="knoppen-stapel">
          <button type="submit" className="knop knop-primair" disabled={bezig}>
            {bezig ? 'Bewaren…' : 'Bewaren'}
          </button>
          {teken && (
            <button type="button" className={zekerVerwijderen ? 'knop knop-gevaar' : 'knop-stil'} onClick={() => void verwijder()} disabled={bezig}>
              {zekerVerwijderen ? 'Ja, verwijder dit teken' : 'Teken verwijderen'}
            </button>
          )}
        </div>
      </form>
    </Onderblad>
  );
}
