// Apparaat-instellingen (niet gesynchroniseerd: horen bij dit toestel, geen data van Sham).
const SLEUTEL_ANIMATIE = 'manifestaties-animatie';

export function animatieAan(): boolean {
  try {
    return localStorage.getItem(SLEUTEL_ANIMATIE) !== 'uit';
  } catch {
    return true;
  }
}

export function zetAnimatie(aan: boolean) {
  try {
    localStorage.setItem(SLEUTEL_ANIMATIE, aan ? 'aan' : 'uit');
  } catch {
    /* privé-modus: dan geldt de standaard */
  }
}

export function bewegingToegestaan(): boolean {
  const verminderd = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return animatieAan() && !verminderd;
}
