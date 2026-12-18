import { useState } from 'react';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'] as const;

export function useRepPinLogic(): Record<string, any> {
  const [v, setV] = useState('72');
  const ok = v.length === 4;
  const add = (n: string) => () => setV((prev) => (prev + n).slice(0, 4));

  return {
    d: [0, 1, 2, 3].map((i) => ({
      v: v[i] || '',
      b: i === v.length ? '#E9DAC3' : i < v.length ? '#3A5068' : 'transparent',
    })),
    cb: ok ? '#F8F2E7' : '#1A2939',
    cc: ok ? '#0E2238' : '#A9B5C3',
    ct: ok ? 'Entregar' : `Faltan ${4 - v.length} números`,
    k: KEYS.map((n) => ({
      l: n,
      a: n === '⌫' ? 'Borrar' : n || 'vacío',
      bg: n && n !== '⌫' ? '#1A2939' : 'transparent',
      p: n === '⌫' ? () => setV((prev) => prev.slice(0, -1)) : n ? add(n) : () => {},
    })),
  };
}
