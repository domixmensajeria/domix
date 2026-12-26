import type { ReactNode } from 'react';
import s from './MediosPago.module.css';

export type Marca = 'visa' | 'mastercard' | 'amex' | 'nequi' | 'pse' | 'bancolombia' | 'daviplata';

const NOMBRE: Record<Marca, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  nequi: 'Nequi',
  pse: 'PSE',
  bancolombia: 'Bancolombia',
  daviplata: 'DaviPlata',
};
/** Lo que hoy acepta la pasarela de Domix. */
export const MEDIOS: readonly Marca[] = [
  'visa',
  'mastercard',
  'amex',
  'nequi',
  'pse',
  'bancolombia',
  'daviplata',
];
const letra = { fontFamily: 'Manrope, Arial, sans-serif', textAnchor: 'middle' } as const;
const DIBUJO: Record<Marca, [string, ReactNode]> = {
  visa: [
    '#fff',
    <path
      key="v"
      fill="#1434cb"
      transform="translate(8.4 3.6) scale(1.3)"
      d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z"
    />,
  ],
  mastercard: [
    '#fff',
    <g key="m">
      <circle cx="19" cy="16" r="9" fill="#eb001b" />
      <circle cx="29" cy="16" r="9" fill="#f79e1b" />
      <path d="M24 8.52a9 9 0 0 1 0 14.96 9 9 0 0 1 0-14.96z" fill="#ff5f00" />
    </g>,
  ],
  amex: [
    '#016fd0',
    <g key="a" fill="#fff" fontSize="7.6" fontWeight="800" style={letra}>
      <text x="24" y="14.8" textLength="36" lengthAdjust="spacingAndGlyphs">
        AMERICAN
      </text>
      <text x="24" y="23.2" textLength="36" lengthAdjust="spacingAndGlyphs">
        EXPRESS
      </text>
    </g>,
  ],
  nequi: [
    '#200020',
    <g key="n">
      <path d="M15 8h4.2v4.2H15z" fill="#da0081" />
      <path d="M21.5 8h4.3l5 9.4V8H35v16h-4.1l-5.2-9.7V24h-4.2z" fill="#fff" />
    </g>,
  ],
  pse: [
    '#fff',
    <g key="p">
      <circle cx="24" cy="16" r="12" fill="#0b5fa8" />
      <text x="24" y="19.4" fill="#fff" fontSize="10.5" fontWeight="800" style={letra}>
        pse
      </text>
    </g>,
  ],
  bancolombia: [
    '#fdda24',
    <g key="b" fill="none" stroke="#2c2a29" strokeWidth="4" strokeLinecap="butt">
      <path d="M17 11.4 27 8" />
      <path d="M15.5 18.4 32.5 12.6" />
      <path d="M22 23.8 32.5 20.2" />
    </g>,
  ],
  daviplata: [
    '#ed1c27',
    <g key="d" fill="#fff" fontWeight="800" style={letra}>
      <text x="24" y="15" fontSize="8.6">
        Davi
      </text>
      <text x="24" y="23.4" fontSize="8.6">
        Plata
      </text>
    </g>,
  ],
};

/** Logo de un medio de pago, siempre del mismo tamaño y nítido en cualquier pantalla. */
export function LogoPago({ marca, ancho = 42 }: { marca: Marca; ancho?: number }) {
  const [fondo, dibujo] = DIBUJO[marca];
  return (
    <svg
      className={s.logo}
      viewBox="0 0 48 32"
      width={ancho}
      height={(ancho * 2) / 3}
      role="img"
      aria-label={NOMBRE[marca]}
    >
      <rect width="48" height="32" rx="7" fill={fondo} />
      {dibujo}
    </svg>
  );
}

/** Fila de logos aceptados. */
export function LogosPago({
  marcas = MEDIOS,
  ancho = 38,
}: {
  marcas?: readonly Marca[];
  ancho?: number;
}) {
  return (
    <span className={s.fila}>
      {marcas.map((m) => (
        <LogoPago key={m} marca={m} ancho={ancho} />
      ))}
    </span>
  );
}

/** Reconoce la marca en un texto guardado, como «Nequi 300…». */
export const marcaDe = (t: string | null | undefined): Marca | null =>
  MEDIOS.find((m) => t?.toLowerCase().replace(/\s/g, '').includes(m)) ?? null;
