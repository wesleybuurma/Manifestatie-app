import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Meldt rustig dat er een nieuwe versie is. Pas na een tik wordt die geladen,
 * zodat een half ingevuld formulier nooit zomaar verdwijnt.
 */
export function UpdateBalk() {
  const {
    needRefresh: [nieuweVersie],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registratie) {
      if (!registratie) return;
      // Beginscherm-apps op iOS blijven lang open: kijk bij terugkeren naar de app of er een update is.
      const kijk = () => {
        if (document.visibilityState === 'visible' && navigator.onLine) registratie.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', kijk);
    },
  });

  if (!nieuweVersie) return null;
  return (
    <div className="updatebalk" role="status">
      <span>Er is een nieuwe versie van de app.</span>
      <button type="button" className="knop" onClick={() => updateServiceWorker(true)}>
        Vernieuwen
      </button>
    </div>
  );
}
