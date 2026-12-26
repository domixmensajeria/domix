import type { ReactNode } from 'react';
import type { EQUIPAJE_CALI } from '@domix/core';

type Id = (typeof EQUIPAJE_CALI)[number]['id'];

/* Dibujos en los pasteles de la marca, con luz arriba a la izquierda como los íconos 3D. */
const DIBUJO: Record<Id, ReactNode> = {
  mochila: (
    <>
      <path d="M24 17c0-9 16-9 16 0" fill="none" stroke="#5f7f43" strokeWidth="4" />
      <rect x="13" y="14" width="38" height="42" rx="15" fill="#a9cf86" />
      <path d="M13 32c0-10 6-18 15-18-7 4-9 10-9 18v22c-4-2-6-6-6-10z" fill="#c4e3a6" />
      <rect x="20" y="35" width="24" height="16" rx="6" fill="#7da55b" />
      <path d="M20 41h24" stroke="#5f7f43" strokeWidth="2" />
      <rect x="29" y="38" width="6" height="7" rx="2" fill="#f6ecdd" />
      <path d="M22 26h20" stroke="#7da55b" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  mano: (
    <>
      <path
        d="M25 20v-7h14v7"
        fill="none"
        stroke="#7a5b3a"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <rect x="8" y="19" width="48" height="34" rx="9" fill="#d9b48a" />
      <path d="M8 34V28a9 9 0 0 1 9-9h24C24 20 15 25 13 45c-3-1-5-4-5-7z" fill="#ebcfae" />
      <path d="M8 34h48" stroke="#a87f55" strokeWidth="2.5" />
      <rect x="27" y="30" width="10" height="9" rx="3" fill="#111112" />
    </>
  ),
  maleta: (
    <>
      <path d="M25 13V6h14v7" fill="none" stroke="#7d8fa1" strokeWidth="3.5" />
      <rect x="15" y="12" width="34" height="43" rx="9" fill="#7ea3c4" />
      <path d="M15 21a9 9 0 0 1 9-9h7c-6 3-8 10-8 20v23h-1a7 7 0 0 1-7-7z" fill="#a9c7e0" />
      <path
        d="M25 19v29M32 19v29M39 19v29"
        stroke="#5d83a6"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="22" cy="58" r="3.5" fill="#111112" />
      <circle cx="42" cy="58" r="3.5" fill="#111112" />
    </>
  ),
  caja: (
    <>
      <path d="M32 9 56 20v25L32 57 8 45V20z" fill="#d8ae7c" />
      <path d="M32 9 56 20 32 32 8 20z" fill="#eccfa6" />
      <path d="M32 32v25l24-12V20z" fill="#c4975f" />
      <path d="m18 15.500 24 11.500v9l6-3v-9L25 12.500z" fill="#8fb972" />
    </>
  ),
  mascota: (
    <>
      <path
        d="M23 17v-5h18v5"
        fill="none"
        stroke="#b9775c"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <rect x="8" y="16" width="48" height="39" rx="12" fill="#eeb79c" />
      <path d="M8 28a12 12 0 0 1 12-12h14C20 19 15 28 14 52a12 12 0 0 1-6-9z" fill="#f8d2bf" />
      <circle cx="33" cy="37" r="13" fill="#3a3a3e" />
      <path d="M25 33l2-6 5 3h2l5-3 2 6c2 8-3 12-8 12s-10-4-8-12z" fill="#f6ecdd" />
      <circle cx="29.500" cy="36" r="1.600" fill="#111112" />
      <circle cx="36.500" cy="36" r="1.600" fill="#111112" />
      <path d="M31.500 40h3L33 42z" fill="#b9775c" />
    </>
  ),
};

export const Maleta = ({ id }: { id: Id }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    {DIBUJO[id]}
  </svg>
);
