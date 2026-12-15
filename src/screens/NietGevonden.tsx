import { Link } from 'react-router';

export function NietGevonden() {
  return (
    <main className="scherm">
      <section className="leeg">
        <h1 className="titel titel-scherm">Niet gevonden</h1>
        <p>Deze manifestatie bestaat niet (meer) op dit toestel.</p>
        <Link to="/" className="knop knop-secundair">
          Naar overzicht
        </Link>
      </section>
    </main>
  );
}
