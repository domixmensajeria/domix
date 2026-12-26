import { trackDomixEvent } from '@domix/ui';
import { recordarPedido } from './pedidoActivo';
import { crearSolicitud } from '@domix/api';
import { iniciarPagoServicioWompi } from '@domix/api/functions';
import { normTel, telefonoValido } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { AVISO_NECESIDAD, faltaNecesidad } from './necesita';
import { useClientSession } from './ClientSessionProvider';
import {
  paradasListas,
  reiniciarDraft,
  type CotizacionPedido,
  type PedidoDraft,
} from './pedidoDraft';

export interface DatosPedido {
  nombre: string;
  celular: string;
  metodo: 'wallet' | 'cash' | 'card';
  detalle: string;
}

/** Crea el pedido real y abre el cobro. Lo comparten la app y el sitio de escritorio. */
export function useConfirmarPedido(draft: PedidoDraft, cot: CotizacionPedido) {
  const { toast } = useDomixFeedback();
  const navigate = useNavigate();
  const session = useClientSession();
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);

  const confirmar = async ({ nombre, celular, metodo, detalle }: DatosPedido) => {
    if (ocupado.current) return;
    if (!cot.listo || !draft.pickup || !draft.dropoff) {
      toast('Faltan las direcciones del pedido.', 'warn');
      navigate('/pedir');
      return;
    }
    if (faltaNecesidad(draft)) {
      toast(AVISO_NECESIDAD, 'warn');
      navigate('/pedir/paquete');
      return;
    }
    const telefono = session.verified && session.phone ? session.phone : celular;
    if (nombre.trim().length < 2) {
      toast('Escribe tu nombre para el pedido.', 'warn');
      return;
    }
    if (telefono.trim().startsWith('+') && !/^\+57/.test(telefono.replace(/[\s()-]/g, ''))) {
      toast(
        'Para pedir necesitamos un celular colombiano (+57). Otros indicativos sirven para quien recibe.',
        'warn',
      );
      return;
    }
    if (!telefonoValido(telefono)) {
      toast('Escribe tu celular de 10 dígitos (empieza en 3).', 'warn');
      return;
    }
    if (metodo === 'wallet' && (!session.verified || (session.wallet?.saldo ?? 0) < cot.total)) {
      toast('Tu saldo no alcanza. Paga en línea.', 'warn');
      return;
    }
    localStorage.setItem('domix_cliente_nombre', nombre.trim());
    localStorage.setItem('domix_cliente_phone', normTel(telefono));
    ocupado.current = true;
    setEnviando(true);
    trackDomixEvent({
      eventName: 'InitiateCheckout',
      value: cot.total,
      metadata: { service: draft.svc, method: metodo },
    });
    const soltar = () => {
      ocupado.current = false;
      setEnviando(false);
    };
    const recibe = draft.receiverName
      ? `Recibe: ${draft.receiverName} (${draft.receiverPhone.startsWith('+') ? draft.receiverPhone : normTel(draft.receiverPhone)}). `
      : '';
    const camino = paradasListas(draft)
      .map((p, i) => `Parada ${i + 1}: ${p.label}. `)
      .join('');
    const { data, error } = await crearSolicitud({
      service_type: cot.serviceType,
      contact_name: nombre.trim(),
      contact_phone: normTel(telefono),
      description: [detalle.trim(), draft.necesita.trim()].filter(Boolean).join(': '),
      instrucciones_detalladas: `${camino}${recibe}${draft.notes}`.trim(),
      pickup_address: draft.pickup.label,
      dropoff_address: draft.dropoff.label,
      pickup_lat: draft.pickup.lat,
      pickup_lon: draft.pickup.lon,
      dropoff_lat: draft.dropoff.lat,
      dropoff_lon: draft.dropoff.lon,
      distance_km: cot.km,
      eta_minutes: cot.etaMin,
      price: cot.total,
      price_breakdown: cot.desglose,
      payment_method: metodo === 'card' ? 'transfer' : metodo,
      turbo: draft.turbo,
      // Con Wompi el pedido no se despacha hasta que el pago quede aprobado.
      pago_online: metodo === 'card',
      device_token: session.deviceToken,
      ...(draft.svc === 'mandado' ? { wait_minutes: draft.waitMinutes } : {}),
    });
    const pedido = data as { id?: string; tracking_code?: string } | null;
    if (error || !pedido?.id || !pedido.tracking_code) {
      soltar();
      toast(error?.message || 'No pudimos crear el pedido. Intenta de nuevo.', 'warn');
      return;
    }
    recordarPedido(pedido.tracking_code);
    // La compra en línea la mide el servidor cuando Wompi la aprueba.
    if (metodo !== 'card')
      trackDomixEvent({
        eventName: 'Purchase',
        value: cot.total,
        metadata: { service: draft.svc, method: metodo },
      });
    const resumen = {
      codigo: pedido.tracking_code,
      id: pedido.id,
      total: cot.total,
      metodo:
        metodo === 'wallet'
          ? 'Mi saldo Domix'
          : metodo === 'cash'
            ? 'Efectivo'
            : 'Pasarela de pagos',
      etaMin: cot.etaMin,
    };
    if (metodo === 'card') {
      const url = (
        await iniciarPagoServicioWompi(telefono, pedido.id, cot.total, pedido.tracking_code)
      ).data?.url;
      if (!url) {
        soltar();
        toast('Falta el pago y no pudimos abrirlo. Intenta desde tu pedido.', 'warn');
        navigate(`/seguimiento/${pedido.tracking_code}`);
        return;
      }
      reiniciarDraft({ ultimo: resumen });
      window.location.href = url;
      return;
    }
    reiniciarDraft({ ultimo: resumen });
    void session.refreshWallet();
    navigate('/pedir/listo');
  };

  return { confirmar, enviando };
}
