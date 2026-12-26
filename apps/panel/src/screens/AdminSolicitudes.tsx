import { useDomixFeedback } from '@domix/ui';

import { img_bc39efbf, img_c43c287c } from '@domix/assets';
import { PanelVacio } from '../lib/PanelVacio';
import { panelActions, usePanelStore } from '../lib/panelStore';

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
