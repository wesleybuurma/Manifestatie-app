import { useId } from 'react';

/**
 * Subtiel geometrisch blokdrukpatroon: ruit met stip. Geen spirituele symbolen.
 * Decoratief, dus verborgen voor schermlezers.
 */
export function Patroon({ sterkte = 1 }: { sterkte?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="patroon" aria-hidden="true" focusable="false" width="100%" height="100%">
      <defs>
        <pattern id={`ruit-${id}`} width="26" height="26" patternUnits="userSpaceOnUse">
          <path
            d="M13 3.5 L22.5 13 L13 22.5 L3.5 13 Z"
            fill="none"
            stroke="#d9c4a6"
            strokeWidth="1.1"
            opacity={0.5 * sterkte}
          />
          <circle cx="13" cy="13" r="1.7" fill="#e3cfae" opacity={0.6 * sterkte} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#ruit-${id})`} />
    </svg>
  );
}
