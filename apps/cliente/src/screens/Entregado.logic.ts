import { useState } from 'react';

const TIPS = ['Sin propina', '$1.000', '$2.000', '$3.000'] as const;
const RATING_TEXT = [
  '',
  'Cuéntanos qué pasó',
  'Podemos mejorar',
  'Estuvo bien',
  'Muy bien',
  'Jhon la rompió',
] as const;

export function useEntregadoLogic(): Record<string, any> {
  const [state, setRawState] = useState({ n: 5, t: 1 });
  const setState = (patch: Partial<typeof state>) => setRawState((prev) => ({ ...prev, ...patch }));

  return {
    st: [1, 2, 3, 4, 5].map((i) => ({
      a: `${i} estrellas`,
      c: i <= state.n ? '#DDBF8B' : '#E9E5DD',
      p: () => setState({ n: i }),
    })),
    txt: RATING_TEXT[state.n] ?? '',
    tp: TIPS.map((n, i) => ({
      n: i ? n : 'No',
      on: state.t === i,
      bg: state.t === i ? '#0E2238' : '#F7F5F1',
      fg: state.t === i ? '#FFFFFF' : '#0E2238',
      p: () => setState({ t: i }),
    })),
    cta: state.t ? `Enviar con ${TIPS[state.t]}` : 'Enviar',
  };
}
