import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, LayoutDashboard } from 'lucide-react';
import { img_bc39efbf, img_c43c287c, domix_logo_blanco } from '@domix/assets';
import { PanelVacio } from '../lib/PanelVacio';
import { panelActions, usePanelStore } from '../lib/panelStore';
import { NavBadge, SesionIniciales, SesionNombre, SesionRol } from '../lib/PanelShell';
import styles from './AdminSolicitudes.module.css';

function AdminSolicitudesConDatos() {
  const store = usePanelStore();
  const { openModal, toast } = useDomixFeedback();
  const active =
    store.applicants.find((a) => a.id === store.selectedApplicantId) ??
    (store.applicants[0] as NonNullable<(typeof store.applicants)[number]>);

  const handleReject = () => {
    openModal({
      badge: 'Revisión de documentos',
      title: `Rechazar solicitud · ${active.name}`,
      subtitle: 'Enviaremos este motivo por WhatsApp para que pueda corregir y reintentar.',
      fields: [
        {
          name: 'reason',
          label: 'Motivo para el conductor',
          type: 'textarea',
          defaultValue: 'Por favor sube fotografía legible de la tecnomecánica vigente.',
          required: true,
        },
      ],
      danger: true,
      confirmLabel: 'Enviar rechazo',
      onConfirm: async (v) => {
        const reason = (v.reason ?? 'Documentación pendiente').trim();
        await panelActions.decideApplicant(active.id, 'rechazado', reason);
        toast(`Solicitud de ${active.name} marcada como rechazada.`, 'warn');
      },
    });
  };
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
              <RouterLink to="/" className={styles.s8}>
                <LayoutDashboard
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Inicio</span>
              </RouterLink>
              <RouterLink to="/pedidos" className={styles.s8}>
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
                  className={styles.s10}
                >
                  <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
                  <path d="M12 22V12"></path>
                  <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
                  <path d="m7.5 4.27 9 5.15"></path>
                </svg>
                <span className={styles.s9}>Pedidos en vivo</span>
                <NavBadge tipo="pedidos" className={styles.s11} />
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
                  className={styles.s10}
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
                  className={styles.s10}
                >
                  <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
                </svg>
                <span className={styles.s9}>Bandeja WhatsApp</span>
                <NavBadge tipo="bandeja" className={styles.s11} />
              </RouterLink>
              <RouterLink to="/solicitudes" aria-current="page" className={styles.s12}>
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
                  className={styles.s10}
                >
                  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
                  <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                  <path d="m9 15 2 2 4-4"></path>
                </svg>
                <span className={styles.s9}>Solicitudes</span>
                <NavBadge tipo="solicitudes" className={styles.s11} />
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
                  className={styles.s10}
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
                  className={styles.s10}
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
                  className={styles.s10}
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
              <h1 className={styles.s20}>Solicitudes de conductores</h1>
              <span className={styles.s21}>
                {store.applicants.filter((a) => a.status === 'pendiente').length} por revisar
              </span>
            </header>
            <div className={styles.s22}>
              <section className={styles.s23}>
                {store.applicants.map((applicant) => {
                  const selected = applicant.id === active.id;
                  const isVan = applicant.vehicle.toLowerCase().includes('placa blanca');
                  return (
                    <button
                      key={applicant.id}
                      type="button"
                      onClick={() => panelActions.selectApplicant(applicant.id)}
                      className={selected ? styles.s24 : styles.s30}
                    >
                      <div
                        role="img"
                        aria-label={isVan ? 'van' : 'moto'}
                        className={isVan ? styles.s25 : styles.s31}
                      >
                        <img
                          src={isVan ? img_bc39efbf : img_c43c287c}
                          alt=""
                          className={isVan ? styles.s26 : styles.s32}
                        />
                      </div>
                      <span className={styles.s15}>
                        <span className={styles.s27}>{applicant.name}</span>
                        <span className={styles.s28}>
                          {applicant.vehicle} · {applicant.status}
                        </span>
                      </span>
                      <span className={styles.s29}>{applicant.submittedAt.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </section>
              <section className={styles.s33}>
                <div className={styles.s34}>
                  <div>
                    <h2 className={styles.s35}>{active.name}</h2>
                    <div className={styles.s36}>
                      {active.phone} · {active.submittedAt}
                    </div>
                  </div>
                  <div className={styles.s37}>
                    <div className={styles.s38}>{active.plate}</div>
                    <div className={styles.s39}>BUENAVENTURA</div>
                  </div>
                </div>
                <div className={styles.s40}>
                  <div className={styles.s41}>
                    <div className={styles.s42}>Vehículo</div>
                    <div className={styles.s43}>{active.vehicle}</div>
                  </div>
                  <div className={styles.s41}>
                    <div className={styles.s42}>Zona</div>
                    <div className={styles.s43}>{active.zone}</div>
                  </div>
                  <div className={styles.s41}>
                    <div className={styles.s42}>Estado</div>
                    <div className={styles.s43}>{active.status.toUpperCase()}</div>
                  </div>
                  <div className={styles.s41}>
                    <div className={styles.s42}>Docs OK</div>
                    <div className={styles.s43}>
                      {active.docs.filter((d) => d.verified).length} de {active.docs.length}
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className={styles.s44}>Documentos (clic para validar)</h3>
                  <div className={styles.s45}>
                    {active.docs.map((doc) => (
                      <button
                        key={doc.key}
                        type="button"
                        onClick={() => {
                          panelActions.toggleApplicantDoc(active.id, doc.key);
                          toast(
                            `${doc.label}: ${doc.verified ? 'marcado por revisar' : 'verificado'}.`,
                            'info',
                          );
                        }}
                        className={styles.s46}
                      >
                        {doc.verified ? (
                          <svg
                            aria-hidden="true"
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={styles.s47}
                          >
                            <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
                            <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                            <path d="m9 15 2 2 4-4"></path>
                          </svg>
                        ) : (
                          <svg
                            aria-hidden="true"
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={styles.s10}
                          >
                            <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                            <path d="M4.268 21a2 2 0 0 0 1.727 1H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3"></path>
                            <path d="m9 18-1.5-1.5"></path>
                            <circle cx="5" cy="14" r="3"></circle>
                          </svg>
                        )}
                        <span>
                          <span className={styles.s48}>{doc.label}</span>
                          <span className={doc.verified ? styles.s49 : styles.s50}>
                            {doc.verified
                              ? `Revisado · ${doc.detail}`
                              : `Por revisar · ${doc.detail}`}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className={styles.s51}>
                  <button
                    type="button"
                    onClick={async () => {
                      await panelActions.decideApplicant(active.id, 'aprobado');
                      toast(`${active.name} aprobado y notificado por WhatsApp.`, 'success');
                    }}
                    className={styles.s52}
                  >
                    {active.status === 'aprobado' ? 'Aprobado ✓' : 'Aprobar y avisar'}
                  </button>
                  <button type="button" onClick={handleReject} className={styles.s53}>
                    Rechazar con motivo
                  </button>
                </div>
                <p className={styles.s54}>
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
                    className={styles.s10}
                  >
                    <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"></path>
                    <path d="m21.854 2.147-10.94 10.939"></path>
                  </svg>
                  Al aprobar sale la bienvenida por WhatsApp y correo.
                </p>
              </section>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

export function AdminSolicitudes() {
  const store = usePanelStore();
  if (store.applicants.length === 0) {
    return (
      <PanelVacio
        titulo="Sin datos todavía"
        detalle="No hay solicitudes de conductores pendientes."
      />
    );
  }
  return <AdminSolicitudesConDatos />;
}
