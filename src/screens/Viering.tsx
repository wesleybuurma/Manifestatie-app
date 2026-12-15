import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { IcoonDelen, IcoonSter } from '../components/Iconen';
import { Toast } from '../components/Melding';
import { Patroon } from '../components/Patroon';
import { PARTNER } from '../config';
import { useData } from '../lib/data';
import { datumLang } from '../lib/datum';
import { deel, meldingVoorDelen } from '../lib/delen';
import { bewegingToegestaan } from '../lib/voorkeuren';
import { DataStatus } from './DataStatus';
import { NietGevonden } from './NietGevonden';

const KLEUREN = ['#c9973f', '#a0533a', '#8c9a7e', '#d9a99a', '#e3c48f'];

/** Deeltjes: vaste set per keer, CSS-animatie van ~2 s die eindigt (geen oneindige lus). */
function Deeltjes() {
  const deeltjes = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        links: Math.round(Math.random() * 100),
        start: 55 + Math.round(Math.random() * 40),
        afstand: 35 + Math.round(Math.random() * 45),
        maat: 6 + Math.round(Math.random() * 10),
        vertraging: Math.round(Math.random() * 350),
        kleur: KLEUREN[i % KLEUREN.length]!,
      })),
    [],
  );
  return (
    <div className="deeltjes" aria-hidden="true">
      {deeltjes.map((d, i) => (
        <span
          key={i}
          style={
            {
              left: `${d.links}%`,
              top: `${d.start}%`,
              width: d.maat,
              height: d.maat,
              background: d.kleur,
              animationDelay: `${d.vertraging}ms`,
              '--afstand': `-${d.afstand}vh`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function Viering() {
  const { id } = useParams();
  const data = useData();
  const navigate = useNavigate();
  const [toast, setToast] = useState<string | null>(null);
  const weg = useCallback(() => setToast(null), []);
  const [beweging] = useState(bewegingToegestaan);

  if (data.status !== 'klaar') {
    return (
      <main className="scherm">
        <DataStatus />
      </main>
    );
  }
  const m = data.manifestaties.find((x) => x.id === id && !x.verwijderd);
  if (!m) return <NietGevonden />;

  async function delen() {
    const regels = [`Het is gelukt! ✨`, `"${m!.intentie}"`];
    if (m!.hoe_gekomen) regels.push('', `Zo is het gekomen: ${m!.hoe_gekomen}`);
    setToast(meldingVoorDelen(await deel(regels.join('\n'))));
  }

  return (
    <main className="scherm viering">
      <div className="viering-patroon">
        <Patroon sterkte={1.5} />
      </div>
      {beweging && <Deeltjes />}
      <div className="viering-inhoud">
        <div className="ster-cirkel">
          <IcoonSter maat={44} className="icoon-goud" />
        </div>
        <p className="bovenlabel bovenlabel-accent">Gemanifesteerd</p>
        <h1 className="titel titel-viering">{m.intentie}</h1>
        {m.hoe_gekomen && (
          <section className="kaart kaart-wit">
            <h2 className="kopje">Zo is het gekomen{m.afgerond_op ? ` · ${datumLang(m.afgerond_op)}` : ''}</h2>
            <p>{m.hoe_gekomen}</p>
          </section>
        )}
      </div>
      <div className="onderaan viering-knoppen">
        <button type="button" className="knop knop-primair" onClick={() => void delen()}>
          <IcoonDelen /> Deel met {PARTNER}
        </button>
        <button type="button" className="knop knop-secundair" onClick={() => navigate('/', { replace: true })}>
          Klaar
        </button>
      </div>
      <Toast tekst={toast} onWeg={weg} />
    </main>
  );
}
