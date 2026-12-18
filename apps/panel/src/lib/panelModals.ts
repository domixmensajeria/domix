import { copFormatter } from '@domix/core';
import type { DomixModalOptions } from '@domix/ui';
import { getPanelDrivers, panelActions, type PanelOrder } from './panelStore';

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
        defaultValue: defaults?.origin ?? 'Centro, Calle 2 #3-14',
        placeholder: 'Barrio y dirección exacta',
        required: true,
      },
      {
        name: 'destination',
        label: 'Dirección de entrega',
        defaultValue: defaults?.destination ?? 'Bellavista Mz 4',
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
        defaultValue: defaults?.phone ?? '3157924906',
        placeholder: '3XX XXX XXXX',
      },
      {
        name: 'total',
        label: 'Tarifa total (COP)',
        type: 'number',
        defaultValue: '9800',
        required: true,
      },
      {
        name: 'driver',
        label: 'Asignar repartidor ahora (opcional)',
        type: 'select',
        defaultValue: '',
        options: [
          { value: '', label: 'Dejar en cola sin asignar' },
          ...getPanelDrivers().map((name) => ({ value: name, label: name })),
        ],
      },
    ],
    confirmLabel: 'Crear pedido',
    onConfirm: async (v) => {
      const totalCop = Math.max(5000, Number(v.total) || 9800);
      const created = await panelActions.createOrder({
        origin: (v.origin ?? 'Centro').trim(),
        destination: (v.destination ?? 'Bellavista').trim(),
        service: (v.service as PanelOrder['service']) || 'mandado',
        zone: v.zone === 'Continente' ? 'Continente' : 'Isla',
        phone: (v.phone ?? '3157924906').trim(),
        totalCop,
        driver: v.driver || undefined,
      });
      toast(
        `${created.code} creado por ${copFormatter(created.totalCop)}${created.driver ? ` y asignado a ${created.driver}` : ''}.`,
        'success',
      );
    },
  });
}
