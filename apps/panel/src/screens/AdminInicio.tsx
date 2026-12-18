import { copFormatter } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, ChevronRight, Eye, LayoutDashboard, Plus } from 'lucide-react';
import {
  img_25ed5b68,
  img_48eacd18,
  img_49809b3d,
  img_c26a806b,
  img_c2a83ac9,
  img_c43c287c,
  img_d1b9d809,
} from '@domix/assets';
import { openNewOrderModal } from '../lib/panelModals';
import { getPanelBadges, panelActions, usePanelStore } from '../lib/panelStore';
import styles from './AdminInicio.module.css';
import { useAdminInicioLogic } from './AdminInicio.logic';

export function AdminInicio() {
  const { admin, cambia, ini, otro, quien, rol } = useAdminInicioLogic();
  const store = usePanelStore();
  const badges = getPanelBadges(store);
  const { openModal, toast } = useDomixFeedback();
  const totalOrdersCount = 52 + store.orders.length - 3;
  const urgentPayout = store.payouts.find((p) => !p.dispersado);
  const activeOrdersPreview = store.orders.filter((o) => o.status !== 'Entregado').slice(0, 3);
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
                <span className={styles.s12}>5</span>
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
                <span className={styles.s12}>3</span>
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
                <span className={styles.s12}>4</span>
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
              <span className={styles.s14}>{ini}</span>
              <div className={styles.s15}>
                <div className={styles.s16}>{quien}</div>
                <div className={styles.s17}>{rol}</div>
              </div>
            </div>
          </aside>
          <main className={styles.s18}>
            <header className={styles.s19}>
              <h1 className={styles.s20}>
                {'Hola, '}
                {quien}
              </h1>
              <button type="button" onClick={cambia} className={styles.s21}>
                <Eye size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
                <span>
                  {'Ver como '}
                  {otro}
                </span>
              </button>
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
                <h2 className={styles.s28}>Va buen día: {totalOrdersCount} pedidos</h2>
                <p className={styles.s29}>
                  {badges.unassignedOrders > 0
                    ? `${badges.unassignedOrders} en espera de repartidor. Kevin está a 4 minutos.`
                    : 'Todos los pedidos actuales ya cuentan con repartidor asignado.'}
                </p>
              </div>
              {badges.unassignedOrders > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    panelActions.assignAllUnassigned('Kevin Riascos');
                    toast(
                      `${badges.unassignedOrders} pedido(s) asignados a Kevin Riascos.`,
                      'success',
                    );
                  }}
                  className={styles.s30}
                >
                  Asignarlos a Kevin
                </button>
              ) : (
                <RouterLink to="/pedidos" className={styles.s30}>
                  Ver despacho en vivo
                </RouterLink>
              )}
            </section>
            <section className={styles.s31}>
              {admin ? (
                <>
                  <div className={styles.s32}>
                    <div className={styles.s33}>
                      <div className={styles.s34}>Ingresos</div>
                      <div className={styles.s35}>$2.237.000</div>
                      <div className={styles.s36}>$1.845.900 para conductores</div>
                    </div>
                    <div className={styles.s33}>
                      <div className={styles.s34}>Margen Domix</div>
                      <div className={styles.s35}>$391.100</div>
                      <div className={styles.s36}>17,5% del ingreso</div>
                    </div>
                  </div>
                </>
              ) : null}
              <div className={styles.s32}>
                <div className={styles.s33}>
                  <div className={styles.s34}>Pedidos urbanos</div>
                  <div className={styles.s35}>57</div>
                  <div className={styles.s36}>Esperan 6 min en promedio</div>
                </div>
                <div className={styles.s33}>
                  <div className={styles.s34}>En línea</div>
                  <div className={styles.s35}>14</div>
                  <div className={styles.s36}>11 motos, 3 placas blancas</div>
                </div>
              </div>
            </section>
            <div className={styles.s37}>
              <section className={styles.s38}>
                <div className={styles.s39}>
                  <img
                    src={img_c2a83ac9}
                    alt="Vista 3D real de Buenaventura"
                    className={styles.s40}
                  />
                  <div className={styles.s41}>
                    <span className={styles.s42}>
                      <svg
                        aria-hidden="true"
                        width="15"
                        height="15"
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
                  <div className={styles.s43}>
                    <span className={styles.s42}>
                      <svg
                        aria-hidden="true"
                        width="15"
                        height="15"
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
                  <div className={styles.s44}>
                    <span className={styles.s45}>
                      <svg
                        aria-hidden="true"
                        width="15"
                        height="15"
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
                  <div className={styles.s46}>
                    <span className={styles.s42}>
                      <svg
                        aria-hidden="true"
                        width="15"
                        height="15"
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
                  <div className={styles.s47}>
                    <span className={styles.s45}>
                      <svg
                        aria-hidden="true"
                        width="15"
                        height="15"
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
                  <div className={styles.s48}>
                    <span className={styles.s49}>
                      <svg
                        aria-hidden="true"
                        width="15"
                        height="15"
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
                  <div className={styles.s50}>
                    <span className={styles.s42}>
                      <svg
                        aria-hidden="true"
                        width="15"
                        height="15"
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
                  <div className={styles.s51}>
                    <span className={styles.s49}>
                      <svg
                        aria-hidden="true"
                        width="15"
                        height="15"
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
                  <span className={styles.s52}>© OpenStreetMap</span>
                </div>
                <span className={styles.s53}>© OpenStreetMap</span>
                <div className={styles.s54}>
                  <span className={styles.s55}>
                    <span className={styles.s56}></span>En ruta
                  </span>
                  <span className={styles.s55}>
                    <span className={styles.s57}></span>Turbo
                  </span>
                  <span className={styles.s55}>
                    <span className={styles.s58}></span>Por recoger
                  </span>
                </div>
              </section>
              <section className={styles.s59}>
                <h2 className={styles.s60}>Para hoy</h2>
                <RouterLink to="/pedidos" className={styles.s61}>
                  <span className={styles.s62}>
                    <img src={img_49809b3d} alt="" className={styles.s63} />
                  </span>
                  <span className={styles.s15}>
                    <span className={styles.s64}>
                      {badges.unassignedOrders > 0
                        ? `${badges.unassignedOrders} pedidos sin repartidor`
                        : `${activeOrdersPreview.length} pedidos en ruta activa`}
                    </span>
                    <span className={styles.s65}>
                      {badges.unassignedOrders > 0
                        ? 'El más antiguo lleva 9 min'
                        : 'Cola sin demoras en despacho'}
                    </span>
                  </span>
                  <ChevronRight
                    size={17}
                    strokeWidth={1.7}
                    aria-hidden="true"
                    style={{ flexShrink: '0', color: '#616E80' }}
                  />
                </RouterLink>
                <RouterLink to="/bandeja" className={styles.s61}>
                  <span className={styles.s62}>
                    <img src={img_25ed5b68} alt="" className={styles.s63} />
                  </span>
                  <span className={styles.s15}>
                    <span className={styles.s64}>{badges.unreadInbox} chats por responder</span>
                    <span className={styles.s65}>Ya tienen borrador</span>
                  </span>
                  <ChevronRight
                    size={17}
                    strokeWidth={1.7}
                    aria-hidden="true"
                    style={{ flexShrink: '0', color: '#616E80' }}
                  />
                </RouterLink>
                <RouterLink to="/solicitudes" className={styles.s61}>
                  <span className={styles.s62}>
                    <img src={img_48eacd18} alt="" className={styles.s63} />
                  </span>
                  <span className={styles.s15}>
                    <span className={styles.s64}>
                      {badges.pendingApplicants} solicitudes de conductor
                    </span>
                    <span className={styles.s65}>2 motos, 2 placas blancas</span>
                  </span>
                  <ChevronRight
                    size={17}
                    strokeWidth={1.7}
                    aria-hidden="true"
                    style={{ flexShrink: '0', color: '#616E80' }}
                  />
                </RouterLink>
                <RouterLink to="/pagos" className={styles.s61}>
                  <span className={styles.s62}>
                    <img src={img_c26a806b} alt="" className={styles.s63} />
                  </span>
                  <span className={styles.s15}>
                    <span className={styles.s64}>
                      {urgentPayout ? `Pagarle a ${urgentPayout.conductor}` : 'Pagos 48h al día'}
                    </span>
                    <span className={styles.s65}>
                      {urgentPayout
                        ? `${copFormatter(urgentPayout.monto)}, ${urgentPayout.vence.toLowerCase()}`
                        : 'Sin giros pendientes'}
                    </span>
                  </span>
                  <ChevronRight
                    size={17}
                    strokeWidth={1.7}
                    aria-hidden="true"
                    style={{ flexShrink: '0', color: '#616E80' }}
                  />
                </RouterLink>
              </section>
            </div>
            <div className={styles.s66}>
              <section className={styles.s67}>
                <h2 className={styles.s68}>Pedidos por hora</h2>
                <div
                  role="img"
                  aria-label="Pedidos urbanos por hora hasta el mediodía: 4, 9, 12, 11, 14 y 7"
                  className={styles.s69}
                >
                  <div title="7:00, 4 pedidos" className={styles.s70}>
                    <span className={styles.s71}>4</span>
                    <span className={styles.s72}></span>
                    <span className={styles.s73}>7</span>
                  </div>
                  <div title="8:00, 9 pedidos" className={styles.s70}>
                    <span className={styles.s71}>9</span>
                    <span className={styles.s74}></span>
                    <span className={styles.s73}>8</span>
                  </div>
                  <div title="9:00, 12 pedidos" className={styles.s70}>
                    <span className={styles.s71}>12</span>
                    <span className={styles.s75}></span>
                    <span className={styles.s73}>9</span>
                  </div>
                  <div title="10:00, 11 pedidos" className={styles.s70}>
                    <span className={styles.s71}>11</span>
                    <span className={styles.s76}></span>
                    <span className={styles.s73}>10</span>
                  </div>
                  <div title="11:00, 14 pedidos" className={styles.s70}>
                    <span className={styles.s71}>14</span>
                    <span className={styles.s77}></span>
                    <span className={styles.s73}>11</span>
                  </div>
                  <div title="12:00, 7 pedidos" className={styles.s70}>
                    <span className={styles.s71}>7</span>
                    <span className={styles.s78}></span>
                    <span className={styles.s73}>12</span>
                  </div>
                  <div title="13:00, 0 pedidos" className={styles.s70}>
                    <span className={styles.s71}></span>
                    <span className={styles.s79}></span>
                    <span className={styles.s73}>13</span>
                  </div>
                  <div title="14:00, 0 pedidos" className={styles.s70}>
                    <span className={styles.s71}></span>
                    <span className={styles.s79}></span>
                    <span className={styles.s73}>14</span>
                  </div>
                  <div title="15:00, 0 pedidos" className={styles.s70}>
                    <span className={styles.s71}></span>
                    <span className={styles.s79}></span>
                    <span className={styles.s73}>15</span>
                  </div>
                  <div title="16:00, 0 pedidos" className={styles.s70}>
                    <span className={styles.s71}></span>
                    <span className={styles.s79}></span>
                    <span className={styles.s73}>16</span>
                  </div>
                  <div title="17:00, 0 pedidos" className={styles.s70}>
                    <span className={styles.s71}></span>
                    <span className={styles.s79}></span>
                    <span className={styles.s73}>17</span>
                  </div>
                  <div title="18:00, 0 pedidos" className={styles.s70}>
                    <span className={styles.s71}></span>
                    <span className={styles.s79}></span>
                    <span className={styles.s73}>18</span>
                  </div>
                  <div title="19:00, 0 pedidos" className={styles.s70}>
                    <span className={styles.s71}></span>
                    <span className={styles.s79}></span>
                    <span className={styles.s73}>19</span>
                  </div>
                  <div title="20:00, 0 pedidos" className={styles.s70}>
                    <span className={styles.s71}></span>
                    <span className={styles.s79}></span>
                    <span className={styles.s73}>20</span>
                  </div>
                </div>
              </section>
              {admin ? (
                <>
                  <section className={styles.s80}>
                    <h2 className={styles.s81}>Ingresos por línea</h2>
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
                              Ingreso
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
                          <tr>
                            <th scope="row" className={styles.s88}>
                              Urbano
                            </th>
                            <td className={styles.s89}>57</td>
                            <td className={styles.s89}>$489.000</td>
                            <td className={styles.s89}>$342.300</td>
                            <td className={styles.s89}>$146.700</td>
                          </tr>
                          <tr>
                            <th scope="row" className={styles.s88}>
                              Pasajes a Cali
                            </th>
                            <td className={styles.s89}>20</td>
                            <td className={styles.s89}>$1.400.000</td>
                            <td className={styles.s89}>$1.260.000</td>
                            <td className={styles.s89}>$140.000</td>
                          </tr>
                          <tr>
                            <th scope="row" className={styles.s88}>
                              Encomiendas a Cali
                            </th>
                            <td className={styles.s89}>6</td>
                            <td className={styles.s89}>$198.000</td>
                            <td className={styles.s89}>$138.600</td>
                            <td className={styles.s89}>$59.400</td>
                          </tr>
                          <tr>
                            <th scope="row" className={styles.s88}>
                              Entrega masiva
                            </th>
                            <td className={styles.s89}>2 lotes</td>
                            <td className={styles.s89}>$150.000</td>
                            <td className={styles.s89}>$105.000</td>
                            <td className={styles.s89}>$45.000</td>
                          </tr>
                        </tbody>
                        <tfoot>
                          <tr>
                            <th scope="row" className={styles.s90}>
                              Total
                            </th>
                            <td className={styles.s91}>
                              <br />
                            </td>
                            <td className={styles.s91}>$2.237.000</td>
                            <td className={styles.s91}>$1.845.900</td>
                            <td className={styles.s91}>$391.100</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </section>
                </>
              ) : null}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
