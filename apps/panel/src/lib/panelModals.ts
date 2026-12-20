import { copFormatter } from '@domix/core';
import type { DomixModalOptions } from '@domix/ui';
import { getPanelState, panelActions, type PanelOrder } from './panelStore';

export function openNewOrderModal(
  openModal: (opts: DomixModalOptions) => void,
  toast: (msg: string, tone?: 'info' | 'success' | 'warn') => void,
  defaults?: {
    origin?: string;
    destination?: string;
    phone?: string;
    service?: PanelOrder['service'];
  },
) {
  openModal({
    badge: 'Despacho inmediato',
    title: 'Crear pedido en vivo',
    subtitle: 'Se publica de una vez en la cola de Pedidos y notifica al repartidor asignado.',
    fields: [
      {
        name: 'origin',
        label: 'Dirección de recogida',
        defaultValue: defaults?.origin ?? '',
        placeholder: 'Barrio y dirección exacta',
        required: true,
      },
      {
        name: 'destination',
        label: 'Dirección de entrega',
        defaultValue: defaults?.destination ?? '',
        placeholder: 'Barrio y dirección de destino',
        required: true,
      },
      {
        name: 'service',
        label: 'Servicio',
        type: 'select',
        defaultValue: defaults?.service ?? 'mandado',
        options: [
          { value: 'domicilio', label: 'Domicilio ($6.000 base)' },
          { value: 'mandado', label: 'Mandado / Compras ($5.000 base · 15 min)' },
          { value: 'mensajeria', label: 'Mensajería ($6.000 base)' },
          { value: 'encomienda', label: 'Encomienda urbana ($8.000 base)' },
        ],
      },
      {
        name: 'zone',
        label: 'Zona',
        type: 'select',
        defaultValue: 'Isla',
        options: [
          { value: 'Isla', label: 'Isla (Centro, Bellavista, Piñal)' },
          { value: 'Continente', label: 'Continente (Independencia, El Faro)' },
        ],
      },
      {
        name: 'phone',
        label: 'Celular del cliente',
        type: 'tel',
        defaultValue: defaults?.phone ?? '',
        placeholder: '3XX XXX XXXX',
      },
      {
        name: 'total',
        label: 'Tarifa total (COP) · vacío = automática por distancia',
        type: 'number',
        defaultValue: '',
      },
      {
        name: 'driver',
        label: 'Asignar repartidor ahora (opcional)',
        type: 'select',
        defaultValue: '',
        options: [
          { value: '', label: 'Dejar en cola sin asignar' },
          ...getPanelState().drivers.map((d) => ({ value: d.id, label: d.name })),
        ],
      },
    ],
    confirmLabel: 'Crear pedido',
    onConfirm: async (v) => {
      const totalCop = Math.max(0, Number(v.total) || 0);
      const created = await panelActions.createOrder({
        origin: (v.origin ?? 'Centro').trim(),
        destination: (v.destination ?? 'Bellavista').trim(),
        service: (v.service as PanelOrder['service']) || 'mandado',
        zone: v.zone === 'Continente' ? 'Continente' : 'Isla',
        phone: (v.phone ?? '').trim(),
        totalCop,
      });
      if (v.driver) await panelActions.assignOrder(created.code, v.driver);
      toast(
        `${created.code} creado por ${copFormatter(created.totalCop)}${v.driver ? ' y asignado' : ''}.`,
        'success',
      );
    },
  });
}
