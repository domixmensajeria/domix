'use client';

import { Icon, Button } from './ui';
import { serviceLabel, SERVICE_ICON } from '../lib/serviceRequests';

const money = (n) => `$${Math.round(n || 0).toLocaleString('es-CO')}`;

/* Hoja con TODO lo que el repartidor necesita recordar de un servicio:
   qué recoger, dónde, cuánto y a quién avisar. Se abre al tocar el pedido
   en Entregas o en Inicio, porque la descripción no puede depender de que
   la haya leído justo al aceptar. */
export default function DetallePedido({ pedido, onClose }) {
  if (!pedido) return null;
  const detalle = pedido.instrucciones_detalladas || pedido.description;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.65)',
        backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        animation: 'dxFade .2s ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 480, maxHeight: '85vh', overflowY: 'auto',
          background: 'var(--surface)', borderRadius: '24px 24px 0 0', padding: '20px 20px 32px',
          animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 38, height: 38, borderRadius: 'var(--sh-sm)', background: 'var(--primary-container)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={SERVICE_ICON[pedido.service_type] || 'inventory_2'} size={20} color="var(--on-primary-container)" />
            </span>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{serviceLabel(pedido.service_type)}</div>
              <div style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>Código #{pedido.tracking_code}</div>
            </div>
          </div>
          <button
            aria-label="Cerrar"
            onClick={onClose}
            style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {pedido.servicio_especial && pedido.servicio_especial !== 'ninguno' && (
          <div style={{ padding: '10px 14px', borderRadius: 12, background: '#FFF3C4', color: '#795548', fontWeight: 700, fontSize: 12.5, marginBottom: 14 }}>
            ★ Servicio Especial Solicitado: {pedido.servicio_especial === 'polarizado' ? 'Vidrios polarizados' : pedido.servicio_especial === 'bodega' ? 'Con bodega' : pedido.servicio_especial}
          </div>
        )}

        <div style={{ background: 'var(--surface-container-high)', borderRadius: 16, padding: '14px 16px', marginBottom: 16, borderLeft: '4px solid var(--primary)' }}>
          <div style={{ font: '800 11.5px Manrope,sans-serif', letterSpacing: '.08em', color: 'var(--primary)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon name="description" size={16} /> QUÉ HAY QUE HACER / RECOGER
          </div>
          <div style={{ fontSize: 14, lineHeight: 1.5, color: detalle ? 'var(--on-surface)' : 'var(--on-surface-variant)', whiteSpace: 'pre-line' }}>
            {detalle || 'El cliente no dejó instrucciones adicionales. Si tienes dudas, escríbele por WhatsApp.'}
          </div>
        </div>

        <div style={{ background: 'var(--surface-container)', borderRadius: 16, padding: 14, marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 12 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', border: '2.5px solid var(--primary)', flex: 'none', marginTop: 4 }} />
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Recogida</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2 }}>{pedido.pickup_address}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--primary)', flex: 'none', marginTop: 4 }} />
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Entrega</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2 }}>{pedido.dropoff_address}</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
          <div style={{ flex: 1, padding: 12, borderRadius: 12, background: 'var(--surface-container)' }}>
            <div style={{ fontSize: 11, color: 'var(--on-surface-variant)', fontWeight: 600 }}>Tarifa Servicio</div>
            <div style={{ fontSize: 18, fontWeight: 800, marginTop: 3 }}>{money(pedido.price)}</div>
          </div>
          {pedido.contact_phone && (
            <a
              href={`https://wa.me/57${String(pedido.contact_phone).replace(/\D/g, '').slice(-10)}`}
              target="_blank"
              rel="noreferrer"
              style={{ flex: 1, padding: 12, borderRadius: 12, background: 'var(--secondary-container)', color: 'var(--on-secondary-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 700, fontSize: 13 }}
            >
              <Icon name="chat" size={18} fill /> {pedido.contact_name ? `Escribir a ${pedido.contact_name.split(' ')[0]}` : 'WhatsApp'}
            </a>
          )}
        </div>

        <Button full onClick={onClose}>Entendido / Cerrar</Button>
      </div>
    </div>
  );
}
