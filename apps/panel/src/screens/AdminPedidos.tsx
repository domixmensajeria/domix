import { BUENAVENTURA, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { copFormatter } from '@domix/core';
import { useMemo } from 'react';
import { MapaDomix, useDomixFeedback } from '@domix/ui';

import { MessageCircle, Plus, UserPlus } from 'lucide-react';
import { Link } from 'react-router';
import { img_36b4c297, img_49809b3d, img_ba504eb2, img_f2f43f45 } from '@domix/assets';
import { openNewOrderModal } from '../lib/panelModals';
import { panelActions, usePanelStore, type PanelOrder } from '../lib/panelStore';

import styles from './AdminPedidos.module.css';

const SERVICE_LABEL: Record<PanelOrder['service'], string> = {
  domicilio: 'Domicilio',
  mensajeria: 'Mensajería',
  mandado: 'Mandado',
  encomienda: 'Encomienda',
};

const SERVICE_IMG: Record<PanelOrder['service'], string> = {
  encomienda: img_49809b3d,
  mandado: img_f2f43f45,
  mensajeria: img_36b4c297,
  domicilio: img_ba504eb2,
};

export function AdminPedidos() {
  const store = usePanelStore();
  const { openModal, toast } = useDomixFeedback();

  const q = store.orderSearch.trim().toLowerCase();
  const matchesFilter = (o: PanelOrder) => {
    const zoneOk = store.zoneFilter === 'Todas' || o.zone === store.zoneFilter;
    if (!zoneOk) return false;
    if (!q) return true;
    return (
      o.code.toLowerCase().includes(q) ||
      o.route.toLowerCase().includes(q) ||
      (o.driver ?? '').toLowerCase().includes(q) ||
      o.payment.toLowerCase().includes(q)
    );
  };

  const columnas = (
    [
      ['Por pagar', ['Por pagar', 'Por verificar']],
      ['Recibidos', ['Sin repartidor']],
      ['Asignados', ['Buscando', 'Recogiendo']],
      ['En camino', ['En camino']],
      ['Entregados', ['Entregado']],
    ] as [string, PanelOrder['status'][]][]
  )
    .map(([n, estados], i) => ({
      n,
      espera: i === 0,
      lista: store.orders.filter((o) => estados.includes(o.status) && matchesFilter(o)),
    }))
    .filter((c) => !c.espera || c.lista.length);

  const puntos = useMemo(
    () => [
      ...store.orders
        .filter((o) => o.status !== 'Entregado' && o.lat != null && o.lon != null)
        .map((o) => ({
          lat: o.lat as number,
          lon: o.lon as number,
          titulo: `${o.code} · ${o.status}`,
          color: o.status === 'Sin repartidor' ? '#E0A077' : '#F5F5F4',
        })),
      ...store.drivers
        .filter((d) => d.lat != null && d.lon != null)
        .map((d) => ({
          lat: d.lat as number,
          lon: d.lon as number,
          titulo: d.name,
          color: '#7CC243',
        })),
    ],
    [store.orders, store.drivers],
  );

  const openAssignDriverModal = (order: PanelOrder) => {
    const opciones = store.drivers.map((d) => ({
      value: d.id,
      label: d.lat != null ? `${d.name} (en línea)` : d.name,
    }));
    if (!opciones.length) {
      toast('No hay repartidores activos. Aprueba una solicitud primero.', 'warn');
      return;
    }
    openModal({
      badge: `Asignación ${order.code}`,
      title: 'Asignar repartidor',
      subtitle: `${order.route} · ${order.zone}`,
      summaryRows: [
        { label: 'Servicio', value: SERVICE_LABEL[order.service] },
        { label: 'Pago', value: order.payment },
        { label: 'PIN de entrega', value: order.pin || 'Lo ve el cliente en su app' },
      ],
      fields: [
        {
          name: 'driver',
          label: 'Selecciona repartidor',
          type: 'select',
          defaultValue: opciones[0]?.value ?? '',
          options: opciones,
        },
      ],
      confirmLabel: 'Confirmar asignación',
      onConfirm: async (v) => {
        const id = v.driver ?? opciones[0]?.value ?? '';
        await panelActions.assignOrder(order.code, id);
        const nombre = store.drivers.find((d) => d.id === id)?.name ?? 'el repartidor';
        toast(`${order.code} asignado a ${nombre}.`, 'success');
      },
    });
  };

  const openOrderDetailModal = (order: PanelOrder) => {
    const cerrado = ['Entregado', 'Por pagar', 'Por verificar'].includes(order.status);
    openModal({
      badge: `${SERVICE_LABEL[order.service]} · ${order.status}`,
      title: order.code,
      subtitle: order.route,
      summaryRows: [
        { label: 'Detalle', value: order.meta },
        { label: 'Zona', value: order.zone },
        { label: 'Pago', value: `${copFormatter(order.totalCop)} · ${order.payment}` },
        { label: 'Conductor', value: order.driver ?? 'Sin asignar' },
        { label: 'PIN entrega', value: order.pin || 'Lo ve el cliente en su app' },
      ],
      confirmLabel: cerrado
        ? 'Cerrar'
        : order.status === 'En camino'
          ? 'Marcar entregado sin PIN'
          : order.courierId
            ? 'Marcar recogido'
            : 'Asignar repartidor',
      cancelLabel: cerrado ? 'Listo' : 'Cerrar',
      onConfirm: cerrado
        ? undefined
        : async () => {
            if (!order.courierId) {
              window.setTimeout(() => openAssignDriverModal(order), 0);
              return;
            }
            await panelActions.advanceOrder(order.code);
            toast(`${order.code} avanzó al siguiente estado.`, 'success');
          },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <main className={styles.s18}>
            <header className={styles.s19}>
              <h1 className={styles.s20}>Pedidos en vivo</h1>
              <label className={styles.s21}>
                <span className={styles.s22}>
                  <svg
                    aria-hidden="true"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={styles.s11}
                  >
                    <circle cx="11" cy="11" r="8"></circle>
                    <path d="m21 21-4.3-4.3"></path>
                  </svg>
                </span>
                <input
                  value={store.orderSearch}
                  onChange={(e) => panelActions.setOrderSearch(e.target.value)}
                  placeholder="Código, celular o barrio"
                  aria-label="Buscar pedido"
                  className={styles.s23}
                />
              </label>
              <button
                type="button"
                onClick={() => openNewOrderModal(openModal, toast)}
                className={styles.s24}
              >
                <Plus size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
                <span>Nuevo pedido</span>
              </button>
            </header>
            <div className={styles.s25}>
              <MapaDomix
                tileUrl={TILE_URL}
                center={BUENAVENTURA}
                zoom={14}
                bounds={COBERTURA_BOUNDS}
                puntos={puntos}
                ariaLabel="Pedidos abiertos y repartidores en línea"
              />
            </div>
            <div role="group" aria-label="Zona" className={styles.s38}>
              {(['Todas', 'Isla', 'Continente'] as const).map((zone) => {
                const label = zone === 'Todas' ? 'Todas las áreas' : zone;
                const active = store.zoneFilter === zone;
                return (
                  <button
                    key={zone}
                    type="button"
                    aria-pressed={active}
                    onClick={() => panelActions.setZoneFilter(zone)}
                    className={active ? styles.s24 : styles.s39}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            <div className={styles.s40}>
              {columnas.map((col) => (
                <section key={col.n} className={styles.s41}>
                  <h2 className={styles.s42}>
                    {col.n}
                    <span className={styles.s43}>{col.lista.length}</span>
                  </h2>
                  {col.lista.map((order) => (
                    <article key={order.code} className={styles.s55}>
                      <button
                        type="button"
                        className={styles.abrir}
                        onClick={() => openOrderDetailModal(order)}
                      >
                        <span className={styles.s45}>
                          <span className={styles.s46}>
                            <img src={SERVICE_IMG[order.service]} alt="" className={styles.s47} />
                            {order.code}
                          </span>
                          <span className={styles.s56}>{order.age}</span>
                        </span>
                        <span className={styles.s49}>{order.route.split('→')[0]?.trim()}</span>
                        <span className={styles.s50}>
                          {order.route.includes('→')
                            ? `a ${order.route.split('→')[1]?.trim()}`
                            : order.meta}
                        </span>
                        <span className={styles.s51}>
                          <span className={styles.s52}>{SERVICE_LABEL[order.service]}</span>
                          {order.turbo ? <span className={styles.s53}>Turbo</span> : null}
                          {order.driver ? (
                            <span className={styles.s52}>{order.driver}</span>
                          ) : col.espera ? (
                            <span className={styles.s52}>{order.status}</span>
                          ) : null}
                        </span>
                      </button>
                      {order.status === 'Sin repartidor' ? (
                        <button
                          type="button"
                          onClick={() => openAssignDriverModal(order)}
                          className={styles.s54}
                        >
                          <UserPlus size={18} strokeWidth={1.7} aria-hidden="true" />
                          <span>Asignar repartidor</span>
                        </button>
                      ) : null}
                      {!col.espera && order.status !== 'Entregado' ? (
                        <Link
                          to={`/chat/P:${order.code.toLowerCase()}`}
                          className={styles.escribir}
                        >
                          <MessageCircle size={17} strokeWidth={1.7} aria-hidden="true" /> Chat
                        </Link>
                      ) : null}
                    </article>
                  ))}
                </section>
              ))}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
