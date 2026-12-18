import { useState } from 'react';

export function useVerificarLogic(): Record<string, any> {
  const [m, setM] = useState<'w' | 'g'>('w');
  const w = m === 'w';
  return {
    w,
    g: !w,
    bW: w ? '#FFFFFF' : 'transparent',
    bG: w ? 'transparent' : '#FFFFFF',
    tit: w ? 'Revisa tu WhatsApp' : 'Entra con Google',
    sub: w ? 'Tu PIN ya llegó al 315 555 0149.' : 'Un toque y quedas verificada.',
    aW: () => setM('w'),
    aG: () => setM('g'),
  };
}
