import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { TabBalk } from './components/TabBalk';
import { UpdateBalk } from './components/UpdateBalk';
import { laad, wisData } from './lib/data';
import { useSessie } from './lib/sessie';
import { Afvinken } from './screens/Afvinken';
import { Detail } from './screens/Detail';
import { Inloggen } from './screens/Inloggen';
import { Instellingen } from './screens/Instellingen';
import { ManifestatieFormulier } from './screens/ManifestatieFormulier';
import { Overzicht } from './screens/Overzicht';
import { Successen } from './screens/Successen';
import { Terugblik } from './screens/Terugblik';
import { Viering } from './screens/Viering';

const MET_TABBALK = new Set(['/', '/successen', '/terugblik', '/instellingen']);

function NaarBoven() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Ingelogd({ email, userId }: { email: string | null; userId: string }) {
  const { pathname } = useLocation();

  useEffect(() => {
    void laad();
    // Bij terugkeren naar de app opnieuw ophalen: wat op een ander toestel veranderde komt dan binnen.
    const zichtbaar = () => document.visibilityState === 'visible' && void laad();
    document.addEventListener('visibilitychange', zichtbaar);
    window.addEventListener('online', zichtbaar);
    return () => {
      document.removeEventListener('visibilitychange', zichtbaar);
      window.removeEventListener('online', zichtbaar);
      wisData();
    };
  }, [userId]);

  return (
    <>
      <NaarBoven />
      <Routes>
        <Route path="/" element={<Overzicht />} />
        <Route path="/nieuw" element={<ManifestatieFormulier />} />
        <Route path="/m/:id" element={<Detail />} />
        <Route path="/m/:id/bewerken" element={<ManifestatieFormulier />} />
        <Route path="/m/:id/afvinken" element={<Afvinken />} />
        <Route path="/m/:id/viering" element={<Viering />} />
        <Route path="/successen" element={<Successen />} />
        <Route path="/terugblik" element={<Terugblik />} />
        <Route path="/instellingen" element={<Instellingen email={email} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {MET_TABBALK.has(pathname) && <TabBalk />}
    </>
  );
}

export function App() {
  const sessie = useSessie();
  return (
    <BrowserRouter>
      {sessie.soort === 'laden' && (
        <div className="laden" aria-busy="true">
          <span className="sr-only">Laden…</span>
        </div>
      )}
      {sessie.soort === 'uit' && <Inloggen />}
      {sessie.soort === 'in' && <Ingelogd email={sessie.email} userId={sessie.userId} />}
      <UpdateBalk />
    </BrowserRouter>
  );
}
