import { useSyncExternalStore } from 'react';

export type Tema = 'claro' | 'noche';
const CLAVE = 'domix_tema';
const oyentes = new Set<() => void>();
const leer = (): Tema => (document.documentElement.dataset.tema === 'noche' ? 'noche' : 'claro');

export function ponerTema(t: Tema) {
  const raiz = document.documentElement;
  // Todo cambia en el mismo cuadro: sin esto los botones pasan por un color intermedio.
  raiz.dataset.cambiando = '1';
  requestAnimationFrame(() => requestAnimationFrame(() => delete raiz.dataset.cambiando));
  if (t === 'noche') raiz.dataset.tema = 'noche';
  else delete raiz.dataset.tema;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', t === 'noche' ? '#0B0B0C' : '#f7f7f5');
  try {
    localStorage.setItem(CLAVE, t);
  } catch {
    /* sin almacenamiento */
  }
  oyentes.forEach((f) => f());
}

export const useTema = () =>
  useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
    leer,
    leer,
  );
