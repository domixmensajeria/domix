import { SUPABASE_URL } from '@domix/api';
import { useSyncExternalStore } from 'react';
import { useIdioma } from './idioma';

/** Tasa oficial del día (TRM). Solo orienta a quien usa la app en inglés: siempre se cobra en pesos. */
let trm: number | null = null;
let pedida = false;
const oyentes = new Set<() => void>();
const suscribir = (f: () => void) => {
  oyentes.add(f);
  return () => oyentes.delete(f);
};

function pedir() {
  if (pedida) return;
  pedida = true;
  void fetch(`${SUPABASE_URL}/api/trm`)
    .then((r) => (r.ok ? (r.json() as Promise<{ trm?: number }>) : null))
    .then((d) => {
      if (!d?.trm) return;
      trm = d.trm;
      oyentes.forEach((f) => f());
    })
    .catch(() => {
      pedida = false;
    });
}

export function useTrm(): number | null {
  const en = useIdioma() === 'en';
  if (en) pedir();
  const valor = useSyncExternalStore(suscribir, () => trm);
  return en ? valor : null;
}

export const enDolares = (cop: number, tasa: number) => {
  const usd = cop / tasa;
  return `≈ US$${usd < 10 ? usd.toFixed(2) : Math.round(usd).toLocaleString('en-US')}`;
};

/** Valor aproximado en dólares junto a un precio. En español no aparece nada. */
export function Usd({ cop }: { cop: number }) {
  const tasa = useTrm();
  if (!tasa || !(cop > 0)) return null;
  return (
    <small className="usd" translate="no">
      {enDolares(cop, tasa)}
    </small>
  );
}

/** Una sola aclaración por pantalla de pago. */
export function NotaUsd() {
  const tasa = useTrm();
  if (!tasa) return null;
  return (
    <p className="usd-nota" translate="no">
      You pay in Colombian pesos. Dollars are approximate, at today’s official rate ($
      {Math.round(tasa).toLocaleString('en-US')} COP).
    </p>
  );
}
