import { copFormatter } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, LayoutDashboard, Plus, ShieldCheck, UserPlus } from 'lucide-react';
import {
  img_36b4c297,
  img_49809b3d,
  img_ba504eb2,
  img_c2a83ac9,
  img_d1b9d809,
  img_f2f43f45,
} from '@domix/assets';
import { openNewOrderModal } from '../lib/panelModals';
import {
  getPanelBadges,
  getPanelDrivers,
  panelActions,
  usePanelStore,
  type PanelOrder,
} from '../lib/panelStore';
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
  const badges = getPanelBadges(store);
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

  const unassigned = store.orders.filter((o) => o.status === 'Sin repartidor' && matchesFilter(o));
  const assigned = store.orders.filter(
    (o) => (o.status === 'Buscando' || o.status === 'Recogiendo') && matchesFilter(o),
  );
  const inTransit = store.orders.filter((o) => o.status === 'En camino' && matchesFilter(o));
  const delivered = store.orders.filter((o) => o.status === 'Entregado' && matchesFilter(o));

  const openAssignDriverModal = (order: PanelOrder) => {
    openModal({
      badge: `Asignación ${order.code}`,
      title: 'Asignar repartidor',
      subtitle: `${order.route} · ${order.zone}`,
      summaryRows: [
        { label: 'Servicio', value: SERVICE_LABEL[order.service] },
        { label: 'Pago', value: order.payment },
        { label: 'PIN de entrega', value: order.pin },
      ],
      fields: [
        {
          name: 'driver',
          label: 'Selecciona repartidor disponible',
          type: 'select',
          defaultValue: getPanelDrivers()[0],
          options: getPanelDrivers().map((name) => ({ value: name, label: name })),
        },
      ],
      confirmLabel: 'Confirmar asignación',
      onConfirm: (v) => {
        const chosen = v.driver ?? getPanelDrivers()[0] ?? 'Kevin Riascos';
        panelActions.assignOrder(order.code, chosen);
        toast(`${order.code} asignado a ${chosen}. PIN ${order.pin}.`, 'success');
      },
    });
  };

  const openOrderDetailModal = (order: PanelOrder) => {
    openModal({
      badge: `${SERVICE_LABEL[order.service]} · ${order.status}`,
      title: order.code,
      subtitle: order.route,
      summaryRows: [
        { label: 'Detalle', value: order.meta },
        { label: 'Zona', value: order.zone },
        { label: 'Pago', value: `${copFormatter(order.totalCop)} · ${order.payment}` },
        { label: 'Conductor', value: order.driver ?? 'Sin asignar' },
        { label: 'PIN entrega', value: order.pin },
      ],
      confirmLabel: order.status === 'Entregado' ? 'Cerrar' : 'Avanzar estado',
      cancelLabel: order.status === 'Entregado' ? 'Listo' : 'Cerrar',
      onConfirm:
        order.status === 'Entregado'
          ? undefined
          : () => {
              panelActions.advanceOrder(order.code);
              toast(`${order.code} avanzó al siguiente estado.`, 'success');
            },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <aside className={styles.s3}>
            <div className={styles.s4}>
              <img src={img_d1b9d809} alt="Domix" className={styles.s5} />
            </div>
            <div className={styles.s6}>
              <div className={styles.s7}>Operación</div>
              <RouterLink to="/" className={styles.s8}>
                <LayoutDashboard
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Inicio</span>
              </RouterLink>
              <RouterLink to="/pedidos" aria-current="page" className={styles.s10}>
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
                  <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
                  <path d="M12 22V12"></path>
                  <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
                  <path d="m7.5 4.27 9 5.15"></path>
                </svg>
                <span className={styles.s9}>Pedidos en vivo</span>
                <span className={styles.s12}>5</span>
              </RouterLink>
              <RouterLink to="/cali" className={styles.s8}>
                <BusFront
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Viajes a Cali</span>
              </RouterLink>
              <RouterLink to="/masiva" className={styles.s8}>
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
                  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z"></path>
                  <path d="m7 16.5-4.74-2.85"></path>
                  <path d="m7 16.5 5-3"></path>
                  <path d="M7 16.5v5.17"></path>
                  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z"></path>
                  <path d="m17 16.5-5-3"></path>
                  <path d="m17 16.5 4.74-2.85"></path>
                  <path d="M17 16.5v5.17"></path>
                  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z"></path>
                  <path d="M12 8 7.26 5.15"></path>
                  <path d="m12 8 4.74-2.85"></path>
                  <path d="M12 13.5V8"></path>
                </svg>
                <span className={styles.s9}>Entrega masiva</span>
              </RouterLink>
              <RouterLink to="/bandeja" className={styles.s8}>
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
                  <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
                </svg>
                <span className={styles.s9}>Bandeja WhatsApp</span>
                <span className={styles.s12}>3</span>
              </RouterLink>
              <RouterLink to="/solicitudes" className={styles.s8}>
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
                  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
                  <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                  <path d="m9 15 2 2 4-4"></path>
                </svg>
                <span className={styles.s9}>Solicitudes</span>
                <span className={styles.s12}>4</span>
              </RouterLink>
            </div>
            <div className={styles.s6}>
              <div className={styles.s7}>Dinero</div>
              <RouterLink to="/pagos" className={styles.s8}>
                <Banknote
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Pagos y 48 h</span>
              </RouterLink>
              <RouterLink to="/despacho" className={styles.s8}>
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
                  <line x1="21" x2="14" y1="4" y2="4"></line>
                  <line x1="10" x2="3" y1="4" y2="4"></line>
                  <line x1="21" x2="12" y1="12" y2="12"></line>
                  <line x1="8" x2="3" y1="12" y2="12"></line>
                  <line x1="21" x2="16" y1="20" y2="20"></line>
                  <line x1="12" x2="3" y1="20" y2="20"></line>
                  <line x1="14" x2="14" y1="2" y2="6"></line>
                  <line x1="8" x2="8" y1="10" y2="14"></line>
                  <line x1="16" x2="16" y1="18" y2="22"></line>
                </svg>
                <span className={styles.s9}>Tarifas y Turbo</span>
              </RouterLink>
            </div>
            <div className={styles.s6}>
              <div className={styles.s7}>Sistema</div>
              <RouterLink to="/avisos" className={styles.s8}>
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
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
                  <path d="M4 2C2.8 3.7 2 5.7 2 8"></path>
                  <path d="M22 8c0-2.3-.8-4.3-2-6"></path>
                </svg>
                <span className={styles.s9}>Avisos y PIN</span>
              </RouterLink>
              <RouterLink to="/equipo" className={styles.s8}>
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
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
                <span className={styles.s9}>Equipo y roles</span>
              </RouterLink>
            </div>
            <div className={styles.s13}>
              <span className={styles.s14}>MA</span>
              <div className={styles.s15}>
                <div className={styles.s16}>Manuelle</div>
                <div className={styles.s17}>Super admin</div>
              </div>
            </div>
          </aside>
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
              <div className={styles.s26}>
                <img
                  src={img_c2a83ac9}
                  alt="Vista 3D real de Buenaventura"
                  className={styles.s27}
                />
                <div className={styles.s28}>
                  <span className={styles.s29}>
                    <svg
                      aria-hidden="true"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={styles.s11}
                    >
                      <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
                      <path d="M12 22V12"></path>
                      <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
                      <path d="m7.5 4.27 9 5.15"></path>
                    </svg>
                  </span>
                </div>
                <div className={styles.s30}>
                  <span className={styles.s31}>
                    <svg
                      aria-hidden="true"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={styles.s11}
                    >
                      <circle cx="18.5" cy="17.5" r="3.5"></circle>
                      <circle cx="5.5" cy="17.5" r="3.5"></circle>
                      <circle cx="15" cy="5" r="1"></circle>
                      <path d="M12 17.5V14l-3-3 4-3 2 3h2"></path>
                    </svg>
                  </span>
                </div>
                <div className={styles.s32}>
                  <span className={styles.s29}>
                    <svg
                      aria-hidden="true"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={styles.s11}
                    >
                      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
                      <path d="M3 6h18"></path>
                      <path d="M16 10a4 4 0 0 1-8 0"></path>
                    </svg>
                  </span>
                </div>
                <div className={styles.s33}>
                  <span className={styles.s34}>
                    <svg
                      aria-hidden="true"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={styles.s11}
                    >
                      <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"></path>
                    </svg>
                  </span>
                </div>
                <div className={styles.s35}>
                  <span className={styles.s31}>
                    <svg
                      aria-hidden="true"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={styles.s11}
                    >
                      <circle cx="18.5" cy="17.5" r="3.5"></circle>
                      <circle cx="5.5" cy="17.5" r="3.5"></circle>
                      <circle cx="15" cy="5" r="1"></circle>
                      <path d="M12 17.5V14l-3-3 4-3 2 3h2"></path>
                    </svg>
                  </span>
                </div>
                <span className={styles.s36}>© OpenStreetMap</span>
              </div>
              <span className={styles.s37}>© OpenStreetMap</span>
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
              <section className={styles.s41}>
                <h2 className={styles.s42}>
                  Recibidos<span className={styles.s43}>{unassigned.length}</span>
                </h2>
                {unassigned.map((order, index) => (
                  <article key={order.code} className={index === 0 ? styles.s44 : styles.s55}>
                    <div className={styles.s45}>
                      <span className={styles.s46}>
                        <img src={SERVICE_IMG[order.service]} alt="" className={styles.s47} />
                        {order.code}
                      </span>
                      <span className={index === 0 ? styles.s48 : styles.s56}>{order.age}</span>
                    </div>
                    <div>
                      <div className={styles.s49}>{order.route.split('→')[0]?.trim()}</div>
                      <div className={styles.s50}>
                        {order.route.includes('→')
                          ? `a ${order.route.split('→')[1]?.trim()}`
                          : order.meta}
                      </div>
                    </div>
                    <div className={styles.s51}>
                      <span className={styles.s52}>{SERVICE_LABEL[order.service]}</span>
                      {order.turbo ? <span className={styles.s53}>Turbo</span> : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => openAssignDriverModal(order)}
                      className={styles.s54}
                    >
                      <UserPlus
                        size={18}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0' }}
                      />
                      <span>Asignar repartidor</span>
                    </button>
                  </article>
                ))}
              </section>
              <section className={styles.s41}>
                <h2 className={styles.s42}>
                  Asignados<span className={styles.s43}>{assigned.length}</span>
                </h2>
                {assigned.map((order) => (
                  <article
                    key={order.code}
                    onClick={() => openOrderDetailModal(order)}
                    style={{ cursor: 'pointer' }}
                    className={styles.s55}
                  >
                    <div className={styles.s45}>
                      <span className={styles.s46}>
                        <img src={SERVICE_IMG[order.service]} alt="" className={styles.s47} />
                        {order.code}
                      </span>
                      <span className={styles.s56}>{order.age}</span>
                    </div>
                    <div>
                      <div className={styles.s49}>{order.route.split('→')[0]?.trim()}</div>
                      <div className={styles.s50}>
                        {order.route.includes('→')
                          ? `a ${order.route.split('→')[1]?.trim()}`
                          : order.meta}
                      </div>
                    </div>
                    <div className={styles.s51}>
                      <span className={styles.s52}>{SERVICE_LABEL[order.service]}</span>
                      {order.turbo ? <span className={styles.s53}>Turbo</span> : null}
                    </div>
                    <div className={styles.s57}>
                      <svg
                        aria-hidden="true"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={styles.s11}
                      >
                        <circle cx="18.5" cy="17.5" r="3.5"></circle>
                        <circle cx="5.5" cy="17.5" r="3.5"></circle>
                        <circle cx="15" cy="5" r="1"></circle>
                        <path d="M12 17.5V14l-3-3 4-3 2 3h2"></path>
                      </svg>
                      {order.driver} · Avanzar
                    </div>
                  </article>
                ))}
              </section>
              <section className={styles.s41}>
                <h2 className={styles.s42}>
                  En camino<span className={styles.s43}>{inTransit.length}</span>
                </h2>
                {inTransit.map((order) => (
                  <article
                    key={order.code}
                    onClick={() => openOrderDetailModal(order)}
                    style={{ cursor: 'pointer' }}
                    className={styles.s55}
                  >
                    <div className={styles.s45}>
                      <span className={styles.s46}>
                        <img src={SERVICE_IMG[order.service]} alt="" className={styles.s47} />
                        {order.code}
                      </span>
                      <span className={styles.s56}>{order.age}</span>
                    </div>
                    <div>
                      <div className={styles.s49}>{order.route.split('→')[0]?.trim()}</div>
                      <div className={styles.s50}>
                        {order.route.includes('→')
                          ? `a ${order.route.split('→')[1]?.trim()}`
                          : order.meta}
                      </div>
                    </div>
                    <div className={styles.s51}>
                      <span className={styles.s52}>{SERVICE_LABEL[order.service]}</span>
                      {order.turbo ? <span className={styles.s53}>Turbo</span> : null}
                    </div>
                    <div className={styles.s57}>
                      <svg
                        aria-hidden="true"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={styles.s11}
                      >
                        <circle cx="18.5" cy="17.5" r="3.5"></circle>
                        <circle cx="5.5" cy="17.5" r="3.5"></circle>
                        <circle cx="15" cy="5" r="1"></circle>
                        <path d="M12 17.5V14l-3-3 4-3 2 3h2"></path>
                      </svg>
                      {order.driver} · Avanzar
                    </div>
                  </article>
                ))}
              </section>
              <section className={styles.s41}>
                <h2 className={styles.s42}>
                  Entregados<span className={styles.s43}>{49 + delivered.length}</span>
                </h2>
                {delivered.map((order) => (
                  <article
                    key={order.code}
                    onClick={() => openOrderDetailModal(order)}
                    style={{ cursor: 'pointer' }}
                    className={styles.s55}
                  >
                    <div className={styles.s45}>
                      <span className={styles.s46}>
                        <img src={SERVICE_IMG[order.service]} alt="" className={styles.s47} />
                        {order.code}
                      </span>
                      <span className={styles.s56}>{order.age}</span>
                    </div>
                    <div>
                      <div className={styles.s49}>{order.route.split('→')[0]?.trim()}</div>
                      <div className={styles.s50}>
                        {order.route.includes('→')
                          ? `a ${order.route.split('→')[1]?.trim()}`
                          : order.meta}
                      </div>
                    </div>
                    <div className={styles.s51}>
                      <span className={styles.s52}>{SERVICE_LABEL[order.service]}</span>
                    </div>
                    <div className={styles.s57}>
                      <ShieldCheck
                        size={16}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0' }}
                      />
                      PIN confirmado ({order.pin})
                    </div>
                  </article>
                ))}
              </section>
            </div>
            <span style={{ display: 'none' }}>{badges.liveOrders}</span>
          </main>
        </div>
      </div>
    </>
  );
}
