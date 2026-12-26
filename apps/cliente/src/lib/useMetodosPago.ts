import { copFormatter } from '@domix/core';
import { MEDIOS } from '@domix/ui/medios';
import { Banknote, CreditCard, Wallet } from 'lucide-react';
import { useEffect } from 'react';
import { useClientSession } from './ClientSessionProvider';
import type { MetodoPago } from './MetodosPago';
import type { PedidoDraft } from './pedidoDraft';

export type Metodo = 'wallet' | 'card' | 'cash';

/** Formas de pago de un pedido, iguales en celular y computador. */
export function useMetodosPago(
  draft: PedidoDraft,
  update: (p: Partial<PedidoDraft>) => void,
  total: number,
) {
  const session = useClientSession();
  const saldo = session.wallet?.saldo ?? 0;
  const conSaldo = session.verified && saldo >= total;
  const mandado = draft.svc === 'mandado';
  const valor: Metodo =
    draft.pago === 'cash' && !mandado
      ? 'cash'
      : draft.pago === 'wallet' && conSaldo
        ? 'wallet'
        : 'card';

  // Si el saldo no sirve se pasa a la pasarela; el mandado no se paga en efectivo.
  const sesionLista = !session.verified || session.wallet !== null;
  useEffect(() => {
    if (sesionLista && draft.pago !== valor) update({ pago: valor });
  }, [sesionLista, draft.pago, valor, update]);

  const metodos: Array<MetodoPago<Metodo>> = [
    {
      id: 'card',
      titulo: 'Pago en línea',
      detalle: 'Tarjeta, billetera o banco',
      marcas: MEDIOS,
      Icono: CreditCard,
    },
    {
      id: 'wallet',
      titulo: 'Saldo Domix',
      detalle: !session.verified
        ? 'Verifica tu celular para usarlo'
        : conSaldo
          ? `Tienes ${copFormatter(saldo)}`
          : `Tienes ${copFormatter(saldo)}, no alcanza`,
      Icono: Wallet,
      apagado: !conSaldo,
    },
  ];
  if (!mandado)
    metodos.push({
      id: 'cash',
      titulo: 'Efectivo',
      detalle: 'Le pagas al domiciliario al recibir',
      Icono: Banknote,
    });
  return { metodos, valor, elegir: (id: Metodo) => update({ pago: id }) };
}
