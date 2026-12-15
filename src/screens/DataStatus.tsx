import { laad, useData } from '../lib/data';

/** Laad- en foutweergave, gedeeld door de schermen. */
export function DataStatus() {
  const data = useData();
  if (data.status === 'laden' || data.status === 'leeg') {
    return (
      <p className="hulptekst laadregel" aria-live="polite">
        Even ophalen…
      </p>
    );
  }
  if (data.fout) {
    return (
      <div className="melding melding-fout" role="alert">
        <p>{data.fout}</p>
        <button type="button" className="knop-tekst" onClick={() => void laad()}>
          Opnieuw proberen
        </button>
      </div>
    );
  }
  return null;
}
