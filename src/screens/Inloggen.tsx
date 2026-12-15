import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Patroon } from '../components/Patroon';
import { CODE_LENGTE } from '../config';
import {
  OPNIEUW_NA_MS,
  controleerCode,
  laatsteEmail,
  leesWachtend,
  schoonCode,
  vergeetWachtend,
  vraagCode,
  type Wachtend,
} from '../lib/inloggen';

export function Inloggen() {
  const [wachtend, setWachtend] = useState<Wachtend | null>(() => leesWachtend());
  const [email, setEmail] = useState(() => leesWachtend()?.email ?? laatsteEmail());
  const [code, setCode] = useState('');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [nu, setNu] = useState(() => Date.now());
  const codeVeld = useRef<HTMLInputElement>(null);
  const laatstGeprobeerd = useRef('');

  // Teller voor "nieuwe code sturen"
  useEffect(() => {
    if (!wachtend) return;
    const t = window.setInterval(() => setNu(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [wachtend]);

  useEffect(() => {
    if (wachtend) codeVeld.current?.focus();
  }, [wachtend]);

  async function stuurCode(e?: FormEvent) {
    e?.preventDefault();
    if (bezig) return;
    setBezig(true);
    setFout(null);
    setInfo(null);
    const r = await vraagCode(email);
    setBezig(false);
    if (!r.ok) return setFout(r.fout);
    setCode('');
    laatstGeprobeerd.current = '';
    setWachtend(r.wachtend);
    setNu(Date.now());
  }

  async function opnieuw() {
    if (!wachtend) return;
    setEmail(wachtend.email);
    setBezig(true);
    setFout(null);
    const r = await vraagCode(wachtend.email);
    setBezig(false);
    if (!r.ok) return setFout(r.fout);
    setCode('');
    laatstGeprobeerd.current = '';
    setWachtend(r.wachtend);
    setNu(Date.now());
    setInfo('Er is een nieuwe code gestuurd. Gebruik de nieuwste mail.');
  }

  async function controleer(waarde: string) {
    if (!wachtend || bezig) return;
    const schoon = schoonCode(waarde);
    laatstGeprobeerd.current = schoon;
    setBezig(true);
    setFout(null);
    setInfo(null);
    const r = await controleerCode(wachtend.email, schoon);
    setBezig(false);
    if (!r.ok) setFout(r.fout);
    // Bij succes wisselt de app vanzelf naar het ingelogde scherm (via onAuthStateChange).
  }

  function wijzigCode(waarde: string) {
    const schoon = schoonCode(waarde).slice(0, 10);
    setCode(schoon);
    // iOS vult de code vaak automatisch in vanuit Mail: dan meteen controleren.
    if (schoon.length === CODE_LENGTE && schoon !== laatstGeprobeerd.current) void controleer(schoon);
  }

  function anderAdres() {
    vergeetWachtend();
    setWachtend(null);
    setCode('');
    setFout(null);
    setInfo(null);
  }

  const wachtSeconden = wachtend ? Math.max(0, Math.ceil((wachtend.verstuurdOp + OPNIEUW_NA_MS - nu) / 1000)) : 0;

  return (
    <main className="scherm">
      <header className="kop-patroon">
        <Patroon />
        <p className="begroeting">Welkom</p>
        <h1 className="titel">Mijn manifestaties</h1>
      </header>

      {!wachtend ? (
        <form onSubmit={stuurCode} noValidate>
          <p className="ondertitel">Log in met je e-mailadres. Je krijgt een code van {CODE_LENGTE} cijfers in je mail.</p>
          <div className="veld">
            <label htmlFor="email">E-mailadres</label>
            <input
              id="email"
              className="invoer"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="naam@voorbeeld.nl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          {fout && (
            <p className="melding melding-fout" role="alert">
              {fout}
            </p>
          )}
          <div className="onderaan">
            <button type="submit" className="knop knop-primair" disabled={bezig || email.trim() === ''}>
              {bezig ? 'Bezig…' : 'Stuur mij een code'}
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void controleer(code);
          }}
          noValidate
        >
          <p className="ondertitel">
            We hebben een code gestuurd naar <strong>{wachtend.email}</strong>. Kijk ook even in je spam.
          </p>
          <div className="veld">
            <label htmlFor="code">Code uit de mail</label>
            <input
              id="code"
              ref={codeVeld}
              className="invoer invoer-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={10}
              placeholder={'•'.repeat(CODE_LENGTE)}
              value={code}
              onChange={(e) => wijzigCode(e.target.value)}
              aria-describedby="code-hulp"
            />
            <p id="code-hulp" className="hulptekst">
              Je kunt de app gerust even verlaten om je mail te openen. Je komt hier vanzelf terug.
            </p>
          </div>
          {fout && (
            <p className="melding melding-fout" role="alert">
              {fout}
            </p>
          )}
          {info && !fout && (
            <p className="melding melding-info" role="status">
              {info}
            </p>
          )}
          <div className="rij-links">
            <button type="button" className="knop-tekst" onClick={opnieuw} disabled={bezig || wachtSeconden > 0}>
              {wachtSeconden > 0 ? `Nieuwe code over ${wachtSeconden} s` : 'Nieuwe code sturen'}
            </button>
            <button type="button" className="knop-stil" onClick={anderAdres} disabled={bezig}>
              Ander e-mailadres
            </button>
          </div>
          <div className="onderaan">
            <button type="submit" className="knop knop-primair" disabled={bezig || code.length < CODE_LENGTE}>
              {bezig ? 'Bezig…' : 'Inloggen'}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
