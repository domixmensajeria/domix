import { useState } from 'react';

export function useRepCabinaLogic(): Record<string, any> {
  const [on, setOn] = useState(true);
  return {
    on,
    t: on ? 'En línea' : 'Desconectado',
    bg: on ? '#B5CE9E' : '#2A3B4D',
    fg: on ? '#0E2238' : '#FFFFFF',
    h: on ? 'Buscando pedidos' : 'Descansa tranquilo',
    d: on ? 'Te avisamos con sonido y vibración.' : 'Conéctate cuando quieras recibir pedidos.',
    tg: () => setOn((prev) => !prev),
  };
}
