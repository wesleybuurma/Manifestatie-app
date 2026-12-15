import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CategorieLabel } from '../components/Chip';
import { Bevestig } from '../components/Dialoog';
import { IcoonDelen, IcoonGlans, IcoonTerug, IcoonVinkRond } from '../components/Iconen';
import { FoutMelding, Toast } from '../components/Melding';
import { bewaarManifestatie, useData } from '../lib/data';
import { datumKort, datumLang, datumVanTijd, vandaag } from '../lib/datum';
import { deel, meldingVoorDelen } from '../lib/delen';
import { tekenenVan } from '../lib/selectie';
import type { Manifestatie, Teken } from '../lib/types';
import { DataStatus } from './DataStatus';
import { NietGevonden } from './NietGevonden';
import { TekenBlad } from './TekenBlad';

const EERST_ZICHTBAAR = 2;

export function Detail() {
  const { id } = useParams();
  const data = useData();
  if (data.status !== 'klaar') {
    return (
      <main className="scherm">
        <TerugLink />
        <DataStatus />
      </main>
    );
  }
  const m = data.manifestaties.find((x) => x.id === id && !x.verwijderd);
  if (!m) return <NietGevonden />;
  return <DetailInhoud key={m.id} m={m} tekenen={tekenenVan(data.tekenen, m.id)} />;
}

function TerugLink() {
  return (
    <Link to="/" className="terug">
      <IcoonTerug maat={22} />
      Overzicht
    </Link>
  );
}

function DetailInhoud({ m, tekenen }: { m: Manifestatie; tekenen: Teken[] }) {
  const navigate = useNavigate();
  const [alles, setAlles] = useState(false);
  const [blad, setBlad] = useState<{ open: boolean; teken: Teken | null }>({ open: false, teken: null });
  const [vraagLoslaten, setVraagLoslaten] = useState(false);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const sluitBlad = useCallback(() => setBlad((b) => ({ ...b, open: false })), []);
  const weg = useCallback(() => setToast(null), []);

  const zichtbaar = alles ? tekenen : tekenen.slice(0, EERST_ZICHTBAAR);

  async function zetStatus(status: Manifestatie['status']) {
    setBezig(true);
    setFout(null);
    try {
      await bewaarManifestatie({
        ...m,
        status,
        afgerond_op: status === 'actief' ? null : vandaag(),
      });
    } catch (f) {
      setFout((f as Error).message);
    } finally {
      setBezig(false);
    }
  }

  async function deelTeken(t: Teken) {
    const r = await deel(`Een teken voor "${m.intentie}" (${datumLang(t.datum)}):\n${t.tekst}`);
    setToast(meldingVoorDelen(r));
  }

  return (
    <main className="scherm">
      <div className="bovenbalk bovenbalk-tussen">
        <TerugLink />
        <Link to={`/m/${m.id}/bewerken`} className="knop-tekst knop-link">
          Bewerken
        </Link>
      </div>

      <div className="detail-meta">
        <CategorieLabel>{m.categorie}</CategorieLabel>
        <span>Sinds {datumLang(datumVanTijd(m.aangemaakt))}</span>
      </div>
      <h1 className="titel titel-detail">{m.intentie}</h1>
      {m.streefdatum && m.status === 'actief' && <p className="hulptekst">Streefdatum: {datumLang(m.streefdatum)}</p>}

      {m.status !== 'actief' && (
        <section className={`kaart status-blok status-${m.status}`}>
          <h2 className="kopje">
            {m.status === 'gemanifesteerd' ? 'Gemanifesteerd' : 'Losgelaten'}
            {m.afgerond_op ? ` · ${datumLang(m.afgerond_op)}` : ''}
          </h2>
          {m.status === 'gemanifesteerd' && m.hoe_gekomen && <p>{m.hoe_gekomen}</p>}
          {m.status === 'losgelaten' && <p>Je hebt dit losgelaten. Dat is ook een keuze.</p>}
        </section>
      )}

      {m.waarom && (
        <section className="sectie">
          <h2 className="kopje">Waarom</h2>
          <p className="lopende-tekst">{m.waarom}</p>
        </section>
      )}

      <section className="kaart blok-weet">
        <IcoonVinkRond maat={26} className="icoon-accent" />
        <div>
          <h2 className="kopje">Ik weet dat het er is als…</h2>
          <p>{m.herkenningsteken}</p>
        </div>
      </section>

      <section className="sectie">
        <div className="sectie-kop">
          <h2 className="sectie-titel">Tekenen onderweg</h2>
          <button type="button" className="knop-tekst" onClick={() => setBlad({ open: true, teken: null })}>
            + Teken toevoegen
          </button>
        </div>
        {tekenen.length === 0 ? (
          <p className="hulptekst leeg-klein">Nog geen tekenen. Zag je iets kleins dat in de goede richting wijst? Schrijf het op.</p>
        ) : (
          <ul className="tekenlijst">
            {zichtbaar.map((t) => (
              <li key={t.id} className="teken">
                <button type="button" className="teken-inhoud" onClick={() => setBlad({ open: true, teken: t })} aria-label={`Teken van ${datumLang(t.datum)} bewerken: ${t.tekst}`}>
                  <span className="teken-datum">{datumKort(t.datum)}</span>
                  <span className="teken-tekst">{t.tekst}</span>
                </button>
                <button type="button" className="icoonknop" onClick={() => void deelTeken(t)} aria-label="Teken delen">
                  <IcoonDelen />
                </button>
              </li>
            ))}
          </ul>
        )}
        {tekenen.length > EERST_ZICHTBAAR && (
          <button type="button" className="knop-tekst knop-licht" onClick={() => setAlles((a) => !a)} aria-expanded={alles}>
            {alles ? 'Minder tonen' : `Alle ${tekenen.length} tekenen bekijken`}
          </button>
        )}
      </section>

      <FoutMelding tekst={fout} />

      <div className="onderaan">
        {m.status === 'actief' ? (
          <>
            <button type="button" className="knop knop-primair" onClick={() => navigate(`/m/${m.id}/afvinken`)} disabled={bezig}>
              <IcoonGlans /> Gemanifesteerd
            </button>
            <button type="button" className="knop-stil" onClick={() => setVraagLoslaten(true)} disabled={bezig}>
              Loslaten
            </button>
          </>
        ) : (
          <button type="button" className="knop knop-secundair" onClick={() => void zetStatus('actief')} disabled={bezig}>
            {bezig ? 'Bewaren…' : 'Terugzetten naar actief'}
          </button>
        )}
      </div>

      <TekenBlad open={blad.open} teken={blad.teken} manifestatieId={m.id} onSluit={sluitBlad} />
      <Bevestig
        open={vraagLoslaten}
        titel="Loslaten?"
        tekst="Deze manifestatie gaat uit je overzicht naar ‘Losgelaten’ bij Successen. Je kunt haar later altijd terugzetten."
        jaLabel="Loslaten"
        onJa={() => {
          setVraagLoslaten(false);
          void zetStatus('losgelaten');
        }}
        onNee={() => setVraagLoslaten(false)}
      />
      <Toast tekst={toast} onWeg={weg} />
    </main>
  );
}
