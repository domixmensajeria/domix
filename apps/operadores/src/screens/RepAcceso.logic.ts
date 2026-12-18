import { useState } from 'react';

export function useRepAccesoLogic(): Record<string, any> {
  const [w, setW] = useState(true);
  const on = '#F8F2E7';
  const off = 'transparent';
  const i = '#0E2238';
  const g = '#A9B5C3';
  return {
    w,
    k: !w,
    b1: w ? on : off,
    f1: w ? i : g,
    b2: w ? off : on,
    f2: w ? g : i,
    lbl: w ? 'Tu celular' : 'Tu clave',
    val: w ? '312 555 0186' : '••••••••',
    cta: w ? 'Recibir PIN por WhatsApp' : 'Entrar',
    aW: () => setW(true),
    aK: () => setW(false),
  };
}
