import type { ReactNode } from 'react';

const franjasH = (colores: string[], pesos?: number[]) => {
  const total = (pesos ?? colores.map(() => 1)).reduce((a, b) => a + b, 0);
  let y = 0;
  return colores.map((c, i) => {
    const h = (20 * (pesos?.[i] ?? 1)) / total;
    const r = <rect key={i} y={y} width="30" height={h + 0.05} fill={c} />;
    y += h;
    return r;
  });
};
const franjasV = (colores: string[]) =>
  colores.map((c, i) => (
    <rect
      key={i}
      x={(i * 30) / colores.length}
      width={30 / colores.length + 0.05}
      height="20"
      fill={c}
    />
  ));

/* Banderas dibujadas: Windows no muestra los emojis de bandera. */
const DIBUJOS: Record<string, ReactNode> = {
  CO: franjasH(['#fcd116', '#003893', '#ce1126'], [2, 1, 1]),
  US: (
    <>
      {franjasH(['#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234'])}
      <rect width="14" height="11" fill="#3c3b6e" />
    </>
  ),
  ES: franjasH(['#aa151b', '#f1bf00', '#aa151b'], [1, 2, 1]),
  MX: (
    <>
      {franjasV(['#006847', '#fff', '#ce1126'])}
      <circle cx="15" cy="10" r="2.6" fill="#8a6d3b" />
    </>
  ),
  EC: (
    <>
      {franjasH(['#ffdd00', '#034ea2', '#ed1c24'], [2, 1, 1])}
      <circle cx="15" cy="10" r="3" fill="#6b7f3a" />
    </>
  ),
  PA: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect x="15" width="15" height="10" fill="#da121a" />
      <rect y="10" width="15" height="10" fill="#072357" />
      <circle cx="7.5" cy="5" r="2.4" fill="#072357" />
      <circle cx="22.5" cy="15" r="2.4" fill="#da121a" />
    </>
  ),
  VE: (
    <>
      {franjasH(['#ffcc00', '#00247d', '#cf142b'])}
      <path
        d="M9 11.5Q15 7 21 11.5"
        stroke="#fff"
        strokeWidth="1.2"
        strokeDasharray="1 1.4"
        fill="none"
      />
    </>
  ),
  PE: franjasV(['#d91023', '#fff', '#d91023']),
  CL: (
    <>
      {franjasH(['#fff', '#d52b1e'])}
      <rect width="10" height="10" fill="#0039a6" />
      <circle cx="5" cy="5" r="2.2" fill="#fff" />
    </>
  ),
  AR: (
    <>
      {franjasH(['#74acdf', '#fff', '#74acdf'])}
      <circle cx="15" cy="10" r="2.4" fill="#f6b40e" />
    </>
  ),
  BR: (
    <>
      <rect width="30" height="20" fill="#009c3b" />
      <path d="M15 2 28 10 15 18 2 10Z" fill="#ffdf00" />
      <circle cx="15" cy="10" r="4.6" fill="#002776" />
    </>
  ),
  CR: franjasH(['#002b7f', '#fff', '#ce1126', '#fff', '#002b7f'], [1, 1, 2, 1, 1]),
  GB: (
    <>
      <rect width="30" height="20" fill="#012169" />
      <path d="M0 0 30 20M30 0 0 20" stroke="#fff" strokeWidth="4" />
      <path d="M0 0 30 20M30 0 0 20" stroke="#c8102e" strokeWidth="1.6" />
      <path d="M15 0V20M0 10H30" stroke="#fff" strokeWidth="6" />
      <path d="M15 0V20M0 10H30" stroke="#c8102e" strokeWidth="3.4" />
    </>
  ),
  FR: franjasV(['#0055a4', '#fff', '#ef4135']),
  DE: franjasH(['#000', '#dd0000', '#ffce00']),
  IT: franjasV(['#009246', '#fff', '#ce2b37']),
};

export function Bandera({ pais }: { pais: string }) {
  return (
    <svg
      viewBox="0 0 30 20"
      width="24"
      height="16"
      aria-hidden="true"
      style={{ flexShrink: 0, borderRadius: 3, boxShadow: '0 0 0 1px rgba(0,0,0,.12)' }}
    >
      {DIBUJOS[pais]}
    </svg>
  );
}
