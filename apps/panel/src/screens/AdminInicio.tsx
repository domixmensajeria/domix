import { BUENAVENTURA, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { copFormatter } from '@domix/core';
import { MapaDomix, useDomixFeedback } from '@domix/ui';
import { useMemo } from 'react';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, ChevronRight, LayoutDashboard, Plus, ShieldCheck } from 'lucide-react';
import {
  img_25ed5b68,
  img_48eacd18,
  img_49809b3d,
  img_c26a806b,
  img_c43c287c,
  domix_logo_blanco,
} from '@domix/assets';
import { openNewOrderModal } from '../lib/panelModals';
import { getPanelBadges, usePanelStore, type PanelOrder } from '../lib/panelStore';
import { usePanelAuth } from '../lib/PanelAuthProvider';
import { NavBadge, SesionIniciales, SesionNombre, SesionRol } from '../lib/PanelShell';
import styles from './AdminInicio.module.css';

const LINEAS: Array<[PanelOrder['service'], string]> = [
  ['domicilio', 'Domicilios'],
  ['mensajeria', 'Mensajería'],
  ['mandado', 'Mandados'],
  ['encomienda', 'Encomiendas'],
];
const HORAS = Array.from({ length: 14 }, (_, i) => i + 7);

export function AdminInicio() {
  const { isAdmin: admin, session } = usePanelAuth();
  const store = usePanelStore();
  const badges = getPanelBadges(store);
  const { openModal, toast } = useDomixFeedback();

  // Todas las cifras salen de los pedidos y salidas reales que ya cargó el panel.
  const hoy = new Date().toDateString();
  const deHoy = store.orders.filter((o) => new Date(o.createdAt).toDateString() === hoy);
  const lineas = LINEAS.map(([servicio, etiqueta]) => {
    const filas = deHoy.filter((o) => o.service === servicio);
    const ingreso = filas.reduce((acc, o) => acc + o.totalCop, 0);
    const pct = store.rates.find((r) => r.key === servicio)?.courierPct ?? 60;
    const conductores = Math.round((ingreso * pct) / 100);
    return { etiqueta, n: filas.length, ingreso, conductores, domix: ingreso - conductores };
  });
  const cali = store.caliDepartures.reduce(
    (acc, d) => ({
      n: acc.n + Number.parseInt(d.ocupacion, 10),
      ingreso: acc.ingreso + d.venta,
      conductores: acc.conductores + d.netoConductor,
      domix: acc.domix + d.comisionDomix,
    }),
    { n: 0, ingreso: 0, conductores: 0, domix: 0 },
  );
  const tabla = [...lineas, { etiqueta: 'Pasajes a Cali', ...cali }];
  const total = tabla.reduce(
    (acc, f) => ({
      ingreso: acc.ingreso + f.ingreso,
      conductores: acc.conductores + f.conductores,
      domix: acc.domix + f.domix,
    }),
    { ingreso: 0, conductores: 0, domix: 0 },
  );
  const porHora = HORAS.map(
    (h) => deHoy.filter((o) => new Date(o.createdAt).getHours() === h).length,
  );
  const maxHora = Math.max(1, ...porHora);
  const enLinea = store.drivers.filter((d) => d.lat != null).length;
  const urgentPayout = store.payouts.find((p) => !p.dispersado);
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
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <aside className={styles.s3}>
            <div className={styles.s4}>
              <img src={domix_logo_blanco} alt="Domix" className={styles.s5} />
            </div>
            <div className={styles.s6}>
              <div className={styles.s7}>Operación</div>
              <RouterLink to="/" aria-current="page" className={styles.s8}>
                <LayoutDashboard
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Inicio</span>
              </RouterLink>
              <RouterLink to="/pedidos" className={styles.s10}>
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
                <NavBadge tipo="pedidos" className={styles.s12} />
              </RouterLink>
              <RouterLink to="/cali" className={styles.s10}>
                <BusFront
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Viajes a Cali</span>
              </RouterLink>
              <RouterLink to="/masiva" className={styles.s10}>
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
              <RouterLink to="/bandeja" className={styles.s10}>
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
                <NavBadge tipo="bandeja" className={styles.s12} />
              </RouterLink>
              <RouterLink to="/solicitudes" className={styles.s10}>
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
                <NavBadge tipo="solicitudes" className={styles.s12} />
              </RouterLink>
            </div>
            {admin ? (
              <>
                <div className={styles.s6}>
                  <div className={styles.s7}>Dinero</div>
                  <RouterLink to="/pagos" className={styles.s10}>
                    <Banknote
                      size={18}
                      strokeWidth={1.7}
                      aria-hidden="true"
                      style={{ flexShrink: '0' }}
                    />
                    <span className={styles.s9}>Pagos y 48 h</span>
                  </RouterLink>
                  <RouterLink to="/datos" className={styles.s10}>
                    <ShieldCheck
                      size={18}
                      strokeWidth={1.7}
                      aria-hidden="true"
                      style={{ flexShrink: '0' }}
                    />
                    <span className={styles.s9}>Datos personales</span>
                  </RouterLink>
                  <RouterLink to="/despacho" className={styles.s10}>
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
              </>
            ) : null}
            {admin ? (
              <>
                <div className={styles.s6}>
                  <div className={styles.s7}>Sistema</div>
                  <RouterLink to="/avisos" className={styles.s10}>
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
                  <RouterLink to="/equipo" className={styles.s10}>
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
              </>
            ) : null}
            <div className={styles.s13}>
              <span className={styles.s14}>
                <SesionIniciales />
              </span>
              <div className={styles.s15}>
                <div className={styles.s16}>
                  <SesionNombre />
                </div>
                <div className={styles.s17}>
                  <SesionRol />
                </div>
              </div>
            </div>
          </aside>
          <main className={styles.s18}>
            <header className={styles.s19}>
              <h1 className={styles.s20}>Hola, {session?.firstName ?? 'equipo'}</h1>
              <button
                type="button"
                onClick={() => openNewOrderModal(openModal, toast)}
                className={styles.s22}
              >
                <Plus size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
                <span>Nuevo pedido</span>
              </button>
            </header>
            <section className={styles.s23}>
              <div className={styles.s24}>
                <div role="img" aria-label="Moto Domix" className={styles.s25}>
                  <img src={img_c43c287c} alt="" className={styles.s26} />
                </div>
              </div>
              <div className={styles.s27}>
                <h2 className={styles.s28}>
                  {deHoy.length === 1 ? '1 pedido hoy' : `${deHoy.length} pedidos hoy`}
                </h2>
                <p className={styles.s29}>
                  {badges.unassignedOrders > 0
                    ? `${badges.unassignedOrders} en espera de repartidor.`
                    : 'No hay pedidos esperando repartidor.'}
                </p>
              </div>
              <RouterLink to="/pedidos" className={styles.s30}>
                Ver despacho en vivo
              </RouterLink>
            </section>
            <section className={styles.s31}>
              {admin ? (
                <div className={styles.s32}>
                  <div className={styles.s33}>
                    <div className={styles.s34}>Ventas</div>
                    <div className={styles.s35}>{copFormatter(total.ingreso)}</div>
                    <div className={styles.s36}>
                      {copFormatter(total.conductores)} para conductores
                    </div>
                  </div>
                  <div className={styles.s33}>
                    <div className={styles.s34}>Margen Domix estimado</div>
                    <div className={styles.s35}>{copFormatter(total.domix)}</div>
                    <div className={styles.s36}>
                      {total.ingreso
                        ? `${Math.round((total.domix / total.ingreso) * 100)}% de las ventas`
                        : 'Sin ventas aún'}
                    </div>
                  </div>
                </div>
              ) : null}
              <div className={styles.s32}>
                <div className={styles.s33}>
                  <div className={styles.s34}>Pedidos abiertos</div>
                  <div className={styles.s35}>{badges.liveOrders}</div>
                  <div className={styles.s36}>{badges.unassignedOrders} sin repartidor</div>
                </div>
                <div className={styles.s33}>
                  <div className={styles.s34}>En línea</div>
                  <div className={styles.s35}>{enLinea}</div>
                  <div className={styles.s36}>de {store.drivers.length} repartidores activos</div>
                </div>
              </div>
            </section>
            <div className={styles.s37}>
              <section className={styles.s38}>
                <div style={{ position: 'absolute', inset: 0 }}>
                  <MapaDomix
                    tileUrl={TILE_URL}
                    center={BUENAVENTURA}
                    zoom={14}
                    bounds={COBERTURA_BOUNDS}
                    puntos={puntos}
                    ariaLabel="Pedidos abiertos y repartidores en línea"
                  />
                </div>
              </section>
              <section className={styles.s59}>
                <h2 className={styles.s60}>Para hoy</h2>
                {[
                  {
                    to: '/pedidos',
                    img: img_49809b3d,
                    titulo: `${badges.unassignedOrders} pedidos sin repartidor`,
                    detalle: `${badges.liveOrders} abiertos en total`,
                  },
                  {
                    to: '/bandeja',
                    img: img_25ed5b68,
                    titulo: `${badges.unreadInbox} chats por responder`,
                    detalle: 'Mensajes de clientes',
                  },
                  {
                    to: '/solicitudes',
                    img: img_48eacd18,
                    titulo: `${badges.pendingApplicants} solicitudes de conductor`,
                    detalle: 'Por revisar',
                  },
                  ...(admin
                    ? [
                        {
                          to: '/pagos',
                          img: img_c26a806b,
                          titulo: urgentPayout
                            ? `Pagarle a ${urgentPayout.conductor}`
                            : 'Pagos 48 h al día',
                          detalle: urgentPayout
                            ? `${copFormatter(urgentPayout.monto)} · ${urgentPayout.vence.toLowerCase()}`
                            : 'Sin giros pendientes',
                        },
                      ]
                    : []),
                ].map((f) => (
                  <RouterLink key={f.to} to={f.to} className={styles.s61}>
                    <span className={styles.s62}>
                      <img src={f.img} alt="" className={styles.s63} />
                    </span>
                    <span className={styles.s15}>
                      <span className={styles.s64}>{f.titulo}</span>
                      <span className={styles.s65}>{f.detalle}</span>
                    </span>
                    <ChevronRight
                      size={17}
                      strokeWidth={1.7}
                      aria-hidden="true"
                      style={{ flexShrink: '0', color: '#A3A3A6' }}
                    />
                  </RouterLink>
                ))}
              </section>
            </div>
            <div className={styles.s66}>
              <section className={styles.s67}>
                <h2 className={styles.s68}>Pedidos por hora, hoy</h2>
                <div
                  role="img"
                  aria-label={`Pedidos por hora: ${HORAS.map((h, i) => `${h}:00, ${porHora[i]}`).join('; ')}`}
                  className={styles.s69}
                >
                  {HORAS.map((h, i) => {
                    const n = porHora[i] ?? 0;
                    return (
                      <div key={h} title={`${h}:00, ${n} pedidos`} className={styles.s70}>
                        <span className={styles.s71}>{n || ''}</span>
                        <span
                          className={n ? styles.s72 : styles.s79}
                          style={n ? { height: Math.round((n / maxHora) * 110) + 4 } : undefined}
                        ></span>
                        <span className={styles.s73}>{h}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
              {admin ? (
                <section className={styles.s80}>
                  <h2 className={styles.s81}>Ventas de hoy por línea</h2>
                  <div className={styles.s82}>
                    <table className={['t', styles.s83].join(' ')}>
                      <thead>
                        <tr>
                          <th scope="col" className={styles.s84}>
                            Línea
                          </th>
                          <th scope="col" className={styles.s85}>
                            Servicios
                          </th>
                          <th scope="col" className={styles.s86}>
                            Ventas
                          </th>
                          <th scope="col" className={styles.s86}>
                            Conductores
                          </th>
                          <th scope="col" className={styles.s87}>
                            Domix
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {tabla.map((f) => (
                          <tr key={f.etiqueta}>
                            <th scope="row" className={styles.s88}>
                              {f.etiqueta}
                            </th>
                            <td className={styles.s89}>{f.n}</td>
                            <td className={styles.s89}>{copFormatter(f.ingreso)}</td>
                            <td className={styles.s89}>{copFormatter(f.conductores)}</td>
                            <td className={styles.s89}>{copFormatter(f.domix)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <th scope="row" className={styles.s90}>
                            Total
                          </th>
                          <td className={styles.s91}>
                            <br />
                          </td>
                          <td className={styles.s91}>{copFormatter(total.ingreso)}</td>
                          <td className={styles.s91}>{copFormatter(total.conductores)}</td>
                          <td className={styles.s91}>{copFormatter(total.domix)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </section>
              ) : null}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
