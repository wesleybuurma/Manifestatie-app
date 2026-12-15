import { UpdateBalk } from './components/UpdateBalk';
import { useSessie } from './lib/sessie';
import { Inloggen } from './screens/Inloggen';
import { Welkom } from './screens/Welkom';

export function App() {
  const sessie = useSessie();
  return (
    <>
      {sessie.soort === 'laden' && (
        <div className="laden" aria-busy="true">
          <span className="sr-only">Laden…</span>
        </div>
      )}
      {sessie.soort === 'uit' && <Inloggen />}
      {sessie.soort === 'in' && <Welkom email={sessie.email} />}
      <UpdateBalk />
    </>
  );
}
