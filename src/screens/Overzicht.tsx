import { useState } from 'react';
import { Link } from 'react-router';
import { CategorieLabel, KeuzeChip } from '../components/Chip';
import { IcoonPlus } from '../components/Iconen';
import { Patroon } from '../components/Patroon';
import { NAAM } from '../config';
import { begroeting } from '../lib/begroeting';
import { useData } from '../lib/data';
import { relatief } from '../lib/datum';
import { actieve, meervoud, telregel, tekenenVan, zichtbaar } from '../lib/selectie';
import { CATEGORIEEN, type Categorie } from '../lib/types';
import { DataStatus } from './DataStatus';

export function Overzicht() {
  const data = useData();
  const [filter, setFilter] = useState<Categorie | null>(null);
  const alle = actieve(data.manifestaties, data.tekenen);
  const lijst = filter ? alle.filter((m) => m.categorie === filter) : alle;
  const tel = telregel(data.manifestaties, data.tekenen);
  const ooitIets = tel.gemanifesteerd > 0 || zichtbaar(data.manifestaties).some((m) => m.status === 'losgelaten');

  return (
    <main className="scherm met-tabbalk met-fab">
      <header className="kop-patroon">
        <Patroon />
        <p className="begroeting">
          {begroeting()}, {NAAM}
        </p>
        <h1 className="titel">Mijn manifestaties</h1>
        {data.status === 'klaar' && (
          <p className="telregel">
            {tel.actief} actief · {meervoud(tel.tekenenDezeMaand, 'teken', 'tekenen')} deze maand · {tel.gemanifesteerd} gemanifesteerd
          </p>
        )}
      </header>

      <DataStatus />

      {data.status === 'klaar' && alle.length > 0 && (
        <div className="chiprij" role="group" aria-label="Filter op categorie">
          <KeuzeChip gekozen={filter === null} onKies={() => setFilter(null)}>
            Alles
          </KeuzeChip>
          {CATEGORIEEN.map((c) => (
            <KeuzeChip key={c} gekozen={filter === c} onKies={() => setFilter(c)}>
              {c}
            </KeuzeChip>
          ))}
        </div>
      )}

      {data.status === 'klaar' && alle.length === 0 && (
        <section className="leeg">
          {ooitIets ? (
            <>
              <h2>Ruimte voor iets nieuws</h2>
              <p>Er staat nu niets open. Je successen vind je bij Successen.</p>
              <Link to="/nieuw" className="knop knop-primair">
                Nieuwe manifestatie
              </Link>
            </>
          ) : (
            <>
              <h2>Hier begint het</h2>
              <p>Schrijf je eerste manifestatie op. Klein of groot, alles mag.</p>
              <Link to="/nieuw" className="knop knop-primair">
                Eerste manifestatie
              </Link>
            </>
          )}
        </section>
      )}

      {data.status === 'klaar' && alle.length > 0 && lijst.length === 0 && (
        <section className="leeg">
          <p>Nog niets in {filter}. Misschien is dit het moment?</p>
        </section>
      )}

      <ul className="kaartlijst">
        {lijst.map((m) => {
          const tekenen = tekenenVan(data.tekenen, m.id);
          return (
            <li key={m.id}>
              <Link to={`/m/${m.id}`} className="kaart kaart-link">
                <CategorieLabel>{m.categorie}</CategorieLabel>
                <h2 className="intentie">{m.intentie}</h2>
                <p className="meta">
                  {tekenen.length === 0
                    ? 'nog geen tekenen'
                    : `${meervoud(tekenen.length, 'teken', 'tekenen')} · laatste ${relatief(tekenen[0]!.datum)}`}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>

      {data.status === 'klaar' && (
        <Link to="/nieuw" className="fab" aria-label="Nieuwe manifestatie">
          <IcoonPlus maat={30} />
        </Link>
      )}
    </main>
  );
}
