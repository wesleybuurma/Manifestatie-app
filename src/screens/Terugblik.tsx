import { Link } from 'react-router';
import { IcoonSter } from '../components/Iconen';
import { useData } from '../lib/data';
import { datumKort, datumLang, maandNaam } from '../lib/datum';
import { meervoud, terugblik } from '../lib/selectie';
import { DataStatus } from './DataStatus';

export function Terugblik() {
  const data = useData();
  const nu = new Date();
  const { tekenenMaand, successenMaand, herinnering } = terugblik(data.manifestaties, data.tekenen, nu);
  const maand = maandNaam(nu);
  const leeg = tekenenMaand.length === 0 && successenMaand.length === 0;

  return (
    <main className="scherm met-tabbalk">
      <header className="kop-gewoon">
        <h1 className="titel">Terugblik</h1>
        <p className="ondertitel ondertitel-dicht">
          {maand.charAt(0).toUpperCase() + maand.slice(1)} {nu.getFullYear()}
        </p>
      </header>
      <DataStatus />

      {data.status === 'klaar' && (
        <>
          {successenMaand.length > 0 && (
            <section className="sectie">
              <h2 className="sectie-titel">Gemanifesteerd deze maand</h2>
              <ul className="kaartlijst kaartlijst-dicht">
                {successenMaand.map((m) => (
                  <li key={m.id}>
                    <Link to={`/m/${m.id}`} className="kaart kaart-wit kaart-link">
                      <p className="succes-meta">
                        <IcoonSter gevuld maat={20} className="icoon-goud" />
                        {m.afgerond_op ? datumLang(m.afgerond_op) : ''}
                      </p>
                      <h3 className="intentie intentie-klein">{m.intentie}</h3>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="sectie">
            <h2 className="sectie-titel">Tekenen in {maand}</h2>
            {tekenenMaand.length === 0 ? (
              <p className="hulptekst leeg-klein">
                Nog geen tekenen deze maand. Soms zit het in kleine dingen: een gesprek, een mail, een gevoel.
              </p>
            ) : (
              <>
                <p className="hulptekst">{meervoud(tekenenMaand.length, 'teken', 'tekenen')} opgemerkt.</p>
                <ul className="tekenlijst">
                  {tekenenMaand.map(({ teken, manifestatie }) => (
                    <li key={teken.id} className="teken">
                      <Link to={`/m/${manifestatie.id}`} className="teken-inhoud">
                        <span className="teken-datum">
                          {datumKort(teken.datum)} · {manifestatie.intentie}
                        </span>
                        <span className="teken-tekst">{teken.tekst}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          {herinnering && (
            <section className="sectie">
              <h2 className="sectie-titel">Uit je archief</h2>
              <Link to={`/m/${herinnering.id}`} className="kaart kaart-link herinnering">
                <p className="succes-meta">
                  <IcoonSter gevuld maat={20} className="icoon-goud" />
                  {herinnering.afgerond_op ? datumLang(herinnering.afgerond_op) : ''}
                </p>
                <h3 className="intentie intentie-klein">{herinnering.intentie}</h3>
                {herinnering.hoe_gekomen && <p className="lopende-tekst">{herinnering.hoe_gekomen}</p>}
              </Link>
            </section>
          )}

          {leeg && !herinnering && (
            <p className="hulptekst leeg-klein">Hier zie je straks wat er deze maand in beweging kwam.</p>
          )}
        </>
      )}
    </main>
  );
}
