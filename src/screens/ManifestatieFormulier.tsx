import { useId, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { KeuzeChip } from '../components/Chip';
import { Bevestig } from '../components/Dialoog';
import { IcoonVinkRond } from '../components/Iconen';
import { FoutMelding } from '../components/Melding';
import { bewaarManifestatie, nieuweManifestatie, schoon, schoonOfNull, useData } from '../lib/data';
import { CATEGORIEEN, type Categorie, type Manifestatie } from '../lib/types';
import { DataStatus } from './DataStatus';
import { NietGevonden } from './NietGevonden';

/** Nieuw (zonder :id) of Bewerken (met :id). */
export function ManifestatieFormulier() {
  const { id } = useParams();
  const data = useData();
  if (!id) return <Formulier bestaand={null} />;
  if (data.status !== 'klaar') {
    return (
      <main className="scherm">
        <DataStatus />
      </main>
    );
  }
  const m = data.manifestaties.find((x) => x.id === id && !x.verwijderd);
  if (!m) return <NietGevonden />;
  return <Formulier key={m.id} bestaand={m} />;
}

function Formulier({ bestaand }: { bestaand: Manifestatie | null }) {
  const navigate = useNavigate();
  const ids = useId();
  const [intentie, setIntentie] = useState(bestaand?.intentie ?? '');
  const [waarom, setWaarom] = useState(bestaand?.waarom ?? '');
  const [teken, setTeken] = useState(bestaand?.herkenningsteken ?? '');
  const [categorie, setCategorie] = useState<Categorie | null>(bestaand?.categorie ?? null);
  const [streefdatum, setStreefdatum] = useState(bestaand?.streefdatum ?? '');
  const [geprobeerd, setGeprobeerd] = useState(false);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [vraagVerwijderen, setVraagVerwijderen] = useState(false);

  const fouten = {
    intentie: schoon(intentie) === '' ? 'Schrijf je intentie op.' : null,
    teken: schoon(teken) === '' ? 'Beschrijf hoe je weet dat het er is.' : null,
    categorie: categorie === null ? 'Kies een categorie.' : null,
  };
  const geldig = !fouten.intentie && !fouten.teken && !fouten.categorie;

  const terug = () => (bestaand ? navigate(`/m/${bestaand.id}`, { replace: true }) : navigate('/', { replace: true }));

  async function opslaan(e: React.FormEvent) {
    e.preventDefault();
    setGeprobeerd(true);
    setFout(null);
    if (!geldig || bezig) {
      // Focus naar het eerste foute veld, zodat duidelijk is wat er mist.
      const eerste = fouten.intentie ? `${ids}-intentie` : fouten.teken ? `${ids}-teken` : `${ids}-cat`;
      document.getElementById(eerste)?.focus();
      return;
    }
    setBezig(true);
    try {
      const rij: Manifestatie = bestaand
        ? {
            ...bestaand,
            intentie: schoon(intentie),
            waarom: schoonOfNull(waarom),
            herkenningsteken: schoon(teken),
            categorie: categorie!,
            streefdatum: streefdatum || null,
          }
        : nieuweManifestatie({ intentie, waarom, herkenningsteken: teken, categorie: categorie!, streefdatum: streefdatum || null });
      await bewaarManifestatie(rij);
      navigate(`/m/${rij.id}`, { replace: true });
    } catch (f) {
      setFout((f as Error).message);
      setBezig(false);
    }
  }

  async function verwijderen() {
    if (!bestaand) return;
    setVraagVerwijderen(false);
    setBezig(true);
    setFout(null);
    try {
      await bewaarManifestatie({ ...bestaand, verwijderd: true });
      navigate('/', { replace: true });
    } catch (f) {
      setFout((f as Error).message);
      setBezig(false);
    }
  }

  return (
    <main className="scherm">
      <div className="bovenbalk">
        <button type="button" className="knop-tekst" onClick={terug}>
          Annuleren
        </button>
      </div>
      <h1 className="titel titel-scherm">{bestaand ? 'Manifestatie bewerken' : 'Nieuwe manifestatie'}</h1>

      <form onSubmit={opslaan} noValidate>
        <div className="veld">
          <label htmlFor={`${ids}-intentie`}>Intentie</label>
          <textarea
            id={`${ids}-intentie`}
            className="invoer invoer-intentie"
            rows={2}
            placeholder="Ik heb… / Ik ben… / Wij…"
            value={intentie}
            maxLength={500}
            aria-invalid={geprobeerd && !!fouten.intentie}
            aria-describedby={`${ids}-intentie-hulp`}
            onChange={(e) => setIntentie(e.target.value)}
          />
          <p id={`${ids}-intentie-hulp`} className={geprobeerd && fouten.intentie ? 'veldfout' : 'hulptekst'}>
            {geprobeerd && fouten.intentie ? fouten.intentie : 'Schrijf alsof het er al is.'}
          </p>
        </div>

        <div className="veld">
          <label htmlFor={`${ids}-waarom`}>Waarom, en welk gevoel hoort erbij?</label>
          <textarea
            id={`${ids}-waarom`}
            className="invoer"
            rows={3}
            placeholder="Rust, vrijheid, trots…"
            value={waarom}
            maxLength={2000}
            onChange={(e) => setWaarom(e.target.value)}
          />
        </div>

        <div className="kaart blok-teken">
          <label htmlFor={`${ids}-teken`} className="blok-teken-label">
            <IcoonVinkRond maat={24} className="icoon-accent" />
            Hoe weet ik dat het er is?
          </label>
          <input
            id={`${ids}-teken`}
            className="invoer"
            placeholder="Bv. drie weken op rij een volle agenda"
            value={teken}
            maxLength={500}
            aria-invalid={geprobeerd && !!fouten.teken}
            aria-describedby={`${ids}-teken-hulp`}
            onChange={(e) => setTeken(e.target.value)}
          />
          <p id={`${ids}-teken-hulp`} className={geprobeerd && fouten.teken ? 'veldfout' : 'hulptekst'}>
            {geprobeerd && fouten.teken ? fouten.teken : 'Hiermee weet je later wanneer je mag afvinken.'}
          </p>
        </div>

        <fieldset className="veld veld-groep" aria-describedby={geprobeerd && fouten.categorie ? `${ids}-cat-fout` : undefined}>
          <legend>Categorie</legend>
          <div className="chipwolk" id={`${ids}-cat`} tabIndex={-1}>
            {CATEGORIEEN.map((c) => (
              <KeuzeChip key={c} soort="categorie" gekozen={categorie === c} onKies={() => setCategorie(c)}>
                {c}
              </KeuzeChip>
            ))}
          </div>
          {geprobeerd && fouten.categorie && (
            <p id={`${ids}-cat-fout`} className="veldfout">
              {fouten.categorie}
            </p>
          )}
        </fieldset>

        <div className="veld">
          <label htmlFor={`${ids}-datum`}>
            Streefdatum <span className="optioneel">(optioneel)</span>
          </label>
          <div className="datumveld">
            <input
              id={`${ids}-datum`}
              type="date"
              className={`invoer${streefdatum ? '' : ' invoer-datum-leeg'}`}
              value={streefdatum}
              onChange={(e) => setStreefdatum(e.target.value)}
            />
            {!streefdatum && (
              <span className="datum-leeg" aria-hidden="true">
                Geen datum
              </span>
            )}
          </div>
          {streefdatum && (
            <div className="rij-links">
              <button type="button" className="knop-stil" onClick={() => setStreefdatum('')}>
                Datum wissen
              </button>
            </div>
          )}
        </div>

        <FoutMelding tekst={fout} />

        <div className="onderaan">
          <button type="submit" className="knop knop-primair" disabled={bezig}>
            {bezig ? 'Bewaren…' : 'Opslaan'}
          </button>
          {bestaand && (
            <button type="button" className="knop-stil" onClick={() => setVraagVerwijderen(true)} disabled={bezig}>
              Manifestatie verwijderen
            </button>
          )}
        </div>
      </form>

      <Bevestig
        open={vraagVerwijderen}
        titel="Manifestatie verwijderen?"
        tekst="Ze verdwijnt uit je overzicht, samen met haar tekenen. Helemaal weg is ze niet: op de server kan ze nog worden teruggehaald."
        jaLabel="Verwijderen"
        gevaarlijk
        onJa={() => void verwijderen()}
        onNee={() => setVraagVerwijderen(false)}
      />
    </main>
  );
}
