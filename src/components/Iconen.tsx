import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { maat?: number };

function Basis({ maat = 24, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={maat}
      height={maat}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IcoonHuis = (p: P) => (
  <Basis {...p}>
    <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
  </Basis>
);
export const IcoonSter = ({ gevuld, ...p }: P & { gevuld?: boolean }) => (
  <Basis {...p} fill={gevuld ? 'currentColor' : 'none'}>
    <path d="m12 3.2 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.2l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
  </Basis>
);
export const IcoonKalender = (p: P) => (
  <Basis {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Basis>
);
export const IcoonSchuifjes = (p: P) => (
  <Basis {...p}>
    <path d="M4 8h9M17 8h3M4 16h3M11 16h9" />
    <circle cx="15" cy="8" r="2" />
    <circle cx="9" cy="16" r="2" />
  </Basis>
);
export const IcoonPlus = (p: P) => (
  <Basis {...p} strokeWidth={2.2}>
    <path d="M12 5v14M5 12h14" />
  </Basis>
);
export const IcoonTerug = (p: P) => (
  <Basis {...p} strokeWidth={2.2}>
    <path d="m15 5-7 7 7 7" />
  </Basis>
);
export const IcoonOmlaag = (p: P) => (
  <Basis {...p} strokeWidth={2.2}>
    <path d="m6 9 6 6 6-6" />
  </Basis>
);
export const IcoonDelen = (p: P) => (
  <Basis {...p}>
    <path d="M12 15V3.5M8 7.5l4-4 4 4" />
    <path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v7A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16" />
  </Basis>
);
export const IcoonVinkRond = (p: P) => (
  <Basis {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m8.3 12.3 2.5 2.5 5-5.2" />
  </Basis>
);
export const IcoonGlans = (p: P) => (
  <Basis {...p} strokeWidth={2}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.6 2.6M15.8 15.8l2.6 2.6M18.4 5.6l-2.6 2.6M8.2 15.8l-2.6 2.6" />
  </Basis>
);
