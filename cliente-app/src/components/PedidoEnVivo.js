'use client';

import { useRouter } from 'next/navigation';
import { Icon } from './ui';
import { useIdioma } from '../context/IdiomaProvider';
import { STATUS_STEPS } from '../lib/services';

/* La barra del pedido en curso.

   Va arriba de todo y ocupa lo que haga falta. Es la decisión que toman
   Uber, DiDi y Yango: cuando hay algo en marcha, esa es la pantalla, y
   lo demás pasa a segundo plano. Antes esta tarjeta estaba enterrada
   debajo del buscador y de tres píldoras de publicidad, que es donde
   nadie la busca cuando está esperando un envío.

   El punto que late no es adorno: dice que la información es de ahora,
   no de cuando se abrió la app. */

const ORDEN = ['requested', 'assigned', 'picked_up', 'in_progress', 'delivered'];

const CLAVE_ESTADO = {
  requested: 'buscando',
  assigned: 'asignado',
  picked_up: 'recogido',
  in_progress: 'enCamino',
  delivered: 'entregado',
  cancelled: 'cancelado',
};

export default function PedidoEnVivo({ pedido }) {
  const router = useRouter();
  const { t } = useIdioma();
  if (!pedido) return null;

  const paso = Math.max(0, ORDEN.indexOf(pedido.status));
  const clave0 = CLAVE_ESTADO[pedido.status] || 'buscando';
  const clave = pedido.service_type === 'taxi' && ['buscando', 'asignado', 'recogido', 'enCamino', 'entregado'].includes(clave0) ? `${clave0}Taxi` : clave0;
  const icono = STATUS_STEPS.find((s) => s.id === pedido.status)?.icon || 'moped';
  const eta = pedido.eta_minutes;

  return (
    <div style={{ padding: '0 16px 16px' }}>
      <button
        className="dx-toque"
        onClick={() => router.push(`/seguimiento/${pedido.tracking_code}`)}
        aria-label={`${t(`seguimiento.${clave}`)} · ${t('inicio.pedidoEnCurso')}`}
        style={{ width: '100%', padding: '13px 15px 12px', borderRadius: 18, textAlign: 'left', background: 'var(--sf)' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <span className="dx-vivo" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', flex: 'none' }} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', font: '800 15px Manrope,sans-serif', letterSpacing: '-.02em' }}>{t(`seguimiento.${clave}`)}</span>
            <span style={{ display: 'block', font: '500 12px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {t(`seguimiento.${clave}Desc`)}
            </span>
          </span>
          {eta > 0 && (
            <span className="num" style={{ flex: 'none', font: '700 12.5px Manrope,sans-serif', color: 'var(--mu)' }}>{eta} {t('comun.minutos')}</span>
          )}
          <Icon name="chevron_right" size={19} color="var(--mu)" style={{ flex: 'none' }} />
        </div>

        {/* Cuánto falta, de un vistazo */}
        <div style={{ display: 'flex', gap: 3, marginTop: 11 }}>
          {ORDEN.map((id, i) => (
            <span key={id} style={{ flex: 1, height: 2.5, borderRadius: 99, background: i <= paso ? 'var(--green)' : 'var(--sf2)', transition: 'background .4s var(--ease)' }} />
          ))}
        </div>
      </button>
    </div>
  );
}
