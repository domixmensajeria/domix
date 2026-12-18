import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, LayoutDashboard, Plus } from 'lucide-react';
import {
  img_2016ced8,
  img_57f7058d,
  img_87a3fe6c,
  img_a59af661,
  img_ba504eb2,
  img_c26a806b,
  img_c43c287c,
  img_d1b9d809,
} from '@domix/assets';
import { panelActions, usePanelStore, type PanelTriggerNotice } from '../lib/panelStore';
import styles from './AdminAvisos.module.css';
import { useAdminAvisosLogic } from './AdminAvisos.logic';

const NOTICE_ICONS = [img_ba504eb2, img_57f7058d, img_c26a806b, img_2016ced8, img_87a3fe6c];

export function AdminAvisos() {
  const { a, b, c, c_a, c_b, c_c, c_d, d, t_a, t_b, t_c, t_d, x_a, x_b, x_c, x_d } =
    useAdminAvisosLogic();
  const store = usePanelStore();
  const { openModal, toast } = useDomixFeedback();
  const selectedNotice =
    store.notices.find((n) => n.id === store.selectedNoticeId) ?? store.notices[0]!;

  const handleInsertVariable = (token: string) => {
    const varToken = `{${token}}`;
    const next = selectedNotice.template.includes(varToken)
      ? selectedNotice.template
      : `${selectedNotice.template.trim()} ${varToken}`;
    panelActions.updateNoticeTemplate(selectedNotice.id, next);
    toast(`Variable ${varToken} insertada en "${selectedNotice.title}".`, 'info');
  };

  const openNewNoticeModal = () => {
    openModal({
      badge: 'Automatización WhatsApp & SMS',
      title: 'Nuevo aviso automático',
      subtitle: 'Define cuándo se envía y usa variables dinámicas como {Nombre} o {PIN}.',
      fields: [
        {
          name: 'title',
          label: 'Nombre del disparador',
          placeholder: 'Ej. Llegada a Muelle El Piñal',
          required: true,
        },
        {
          name: 'channel',
          label: 'Canal principal',
          type: 'select',
          defaultValue: 'WhatsApp',
          options: [
            { value: 'WhatsApp', label: 'WhatsApp Cloud' },
            { value: 'SMS', label: 'SMS Inalambria' },
            { value: 'Push', label: 'Notificación Push' },
          ],
        },
        {
          name: 'template',
          label: 'Plantilla del mensaje',
          type: 'textarea',
          defaultValue:
            'Hola {Nombre}, tu conductor {Repartidor} llega en {Minutos} min. PIN {PIN}.',
          required: true,
        },
      ],
      confirmLabel: 'Guardar aviso',
      onConfirm: (v) => {
        const created = panelActions.addNotice(
          (v.title ?? 'Nuevo aviso').trim(),
          (v.channel as PanelTriggerNotice['channel']) || 'WhatsApp',
          (v.template ?? '').trim(),
        );
        toast(`Aviso "${created.title}" activado.`, 'success');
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
                <span className={styles.s11}>5</span>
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
                <span className={styles.s11}>3</span>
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
                  className={styles.s10}
                >
                  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
                  <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                  <path d="m9 15 2 2 4-4"></path>
                </svg>
                <span className={styles.s9}>Solicitudes</span>
                <span className={styles.s11}>4</span>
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
              <RouterLink to="/avisos" aria-current="page" className={styles.s12}>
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
              <span className={styles.s14}>MA</span>
              <div className={styles.s15}>
                <div className={styles.s16}>Manuelle</div>
                <div className={styles.s17}>Super admin</div>
              </div>
            </div>
          </aside>
          <main className={styles.s18}>
            <header className={styles.s19}>
              <h1 className={styles.s20}>Avisos y PIN</h1>
              <button type="button" onClick={openNewNoticeModal} className={styles.s21}>
                <Plus size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
                <span>Nuevo aviso</span>
              </button>
            </header>
            <div className={styles.s22}>
              <section className={styles.s23}>
                {store.notices.map((notice, idx) => {
                  const selected = notice.id === selectedNotice.id;
                  const icon = NOTICE_ICONS[idx % NOTICE_ICONS.length];
                  return (
                    <button
                      key={notice.id}
                      type="button"
                      aria-current={selected ? 'true' : undefined}
                      onClick={() => panelActions.selectNotice(notice.id)}
                      className={selected ? styles.s24 : styles.s29}
                    >
                      <span className={styles.s25}>
                        <img src={icon} alt="" className={styles.s26} />
                      </span>
                      <span className={styles.s15}>
                        <span className={styles.s27}>{notice.title}</span>
                        <span className={styles.s28}>
                          {notice.channel} · {notice.active ? 'Activo' : 'Pausado'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </section>
              <section className={styles.s30}>
                <label className={styles.s31}>
                  <span className={styles.s32}>Título</span>
                  <input value={selectedNotice.title} readOnly className={styles.s33} />
                </label>
                <label className={styles.s31}>
                  <span className={styles.s32}>Mensaje</span>
                  <textarea
                    rows={3}
                    value={selectedNotice.template}
                    onChange={(e) =>
                      panelActions.updateNoticeTemplate(selectedNotice.id, e.target.value)
                    }
                    className={styles.s34}
                  />
                </label>
                <div className={styles.s35}>
                  {['Nombre', 'Repartidor', 'Minutos', 'PIN', 'Placa'].map((token) => (
                    <button
                      key={token}
                      type="button"
                      onClick={() => handleInsertVariable(token)}
                      className={styles.s36}
                    >
                      {token}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      panelActions.toggleNoticeActive(selectedNotice.id);
                      toast(
                        `Aviso ${selectedNotice.active ? 'pausado' : 'activado'} y sincronizado.`,
                        'success',
                      );
                    }}
                    className={styles.s36}
                    style={{ background: '#0E2238', color: '#FFFFFF', marginLeft: 'auto' }}
                  >
                    {selectedNotice.active ? 'Pausar aviso' : 'Activar aviso'}
                  </button>
                </div>
                <div>
                  <div className={styles.s37}>
                    <span className={styles.s38}>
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
                        <rect width="14" height="20" x="5" y="2" rx="2" ry="2"></rect>
                        <path d="M12 18h.01"></path>
                      </svg>
                    </span>
                    <div className={styles.s15}>
                      <div className={styles.s39}>Aviso en el celular</div>
                      <div className={styles.s40}>Se actualiza solo, sin llenar la pantalla</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-label="Aviso en el celular"
                      aria-checked={a}
                      onClick={t_a}
                      style={{
                        border: '0',
                        font: 'inherit',
                        cursor: 'pointer',
                        textDecoration: 'none',
                        boxSizing: 'border-box',
                        position: 'relative',
                        width: '50px',
                        height: '30px',
                        borderRadius: '15px',
                        flexShrink: '0',
                        padding: '0',
                        background: `${c_a}`,
                        transition: 'background .2s',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          width: '26px',
                          height: '26px',
                          borderRadius: '13px',
                          background: '#FFFFFF',
                          left: `${x_a}`,
                          transition: 'left .2s',
                        }}
                      ></span>
                    </button>
                  </div>
                  <div className={styles.s37}>
                    <span className={styles.s38}>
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
                    </span>
                    <div className={styles.s15}>
                      <div className={styles.s39}>WhatsApp</div>
                      <div className={styles.s40}>Si no abre el aviso en 2 minutos</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-label="WhatsApp"
                      aria-checked={b}
                      onClick={t_b}
                      style={{
                        border: '0',
                        font: 'inherit',
                        cursor: 'pointer',
                        textDecoration: 'none',
                        boxSizing: 'border-box',
                        position: 'relative',
                        width: '50px',
                        height: '30px',
                        borderRadius: '15px',
                        flexShrink: '0',
                        padding: '0',
                        background: `${c_b}`,
                        transition: 'background .2s',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          width: '26px',
                          height: '26px',
                          borderRadius: '13px',
                          background: '#FFFFFF',
                          left: `${x_b}`,
                          transition: 'left .2s',
                        }}
                      ></span>
                    </button>
                  </div>
                  <div className={styles.s37}>
                    <span className={styles.s38}>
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
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                        <path d="M13 8H7"></path>
                        <path d="M17 12H7"></path>
                      </svg>
                    </span>
                    <div className={styles.s15}>
                      <div className={styles.s39}>Mensaje de texto</div>
                      <div className={styles.s40}>Solo cuando falla WhatsApp</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-label="Mensaje de texto"
                      aria-checked={c}
                      onClick={t_c}
                      style={{
                        border: '0',
                        font: 'inherit',
                        cursor: 'pointer',
                        textDecoration: 'none',
                        boxSizing: 'border-box',
                        position: 'relative',
                        width: '50px',
                        height: '30px',
                        borderRadius: '15px',
                        flexShrink: '0',
                        padding: '0',
                        background: `${c_c}`,
                        transition: 'background .2s',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          width: '26px',
                          height: '26px',
                          borderRadius: '13px',
                          background: '#FFFFFF',
                          left: `${x_c}`,
                          transition: 'left .2s',
                        }}
                      ></span>
                    </button>
                  </div>
                  <div className={styles.s37}>
                    <span className={styles.s38}>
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
                        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
                      </svg>
                    </span>
                    <div className={styles.s15}>
                      <div className={styles.s39}>Respetar la noche</div>
                      <div className={styles.s40}>Nada entre 10 p. m. y 6 a. m.</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-label="Respetar la noche"
                      aria-checked={d}
                      onClick={t_d}
                      style={{
                        border: '0',
                        font: 'inherit',
                        cursor: 'pointer',
                        textDecoration: 'none',
                        boxSizing: 'border-box',
                        position: 'relative',
                        width: '50px',
                        height: '30px',
                        borderRadius: '15px',
                        flexShrink: '0',
                        padding: '0',
                        background: `${c_d}`,
                        transition: 'background .2s',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          width: '26px',
                          height: '26px',
                          borderRadius: '13px',
                          background: '#FFFFFF',
                          left: `${x_d}`,
                          transition: 'left .2s',
                        }}
                      ></span>
                    </button>
                  </div>
                </div>
              </section>
              <section className={styles.s41}>
                <div className={styles.s42}>
                  <img
                    src={img_a59af661}
                    alt="Vista 3D real de Buenaventura"
                    className={styles.s43}
                  />
                  <span className={styles.s44}>© OpenStreetMap</span>
                </div>
                <div className={styles.s45}>
                  <div className={styles.s46}>12:48</div>
                </div>
                <div className={styles.s47}>
                  <div className={styles.s48}>
                    <div role="img" aria-label="Moto" className={styles.s49}>
                      <img src={img_c43c287c} alt="" className={styles.s50} />
                    </div>
                    <div className={styles.s15}>
                      <div className={styles.s39}>{selectedNotice.title}</div>
                      <div className={styles.s51}>{selectedNotice.template}</div>
                    </div>
                  </div>
                  <div className={styles.s52}>
                    <span className={styles.s53}></span>
                  </div>
                  <div className={styles.s54}>
                    <span className={styles.s55}>Ver en el mapa</span>
                    <span className={styles.s56}>Escribirle</span>
                  </div>
                </div>
                <div className={styles.s57}>Así lo ve Yuli</div>
              </section>
            </div>
            <section>
              <h2 className={styles.s58}>Cómo entró la gente esta semana</h2>
              <div className={styles.s59}>
                <table className={['t', styles.s60].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s61}>
                        Forma
                      </th>
                      <th scope="col" className={styles.s62}>
                        Intentos
                      </th>
                      <th scope="col" className={styles.s62}>
                        Entraron
                      </th>
                      <th scope="col" className={styles.s62}>
                        Tardan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className={styles.s63}>
                        PIN por WhatsApp
                      </th>
                      <td className={styles.s64}>312</td>
                      <td className={styles.s64}>301</td>
                      <td className={styles.s64}>14 s</td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s63}>
                        Google
                      </th>
                      <td className={styles.s64}>126</td>
                      <td className={styles.s64}>125</td>
                      <td className={styles.s64}>5 s</td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s63}>
                        Mensaje de texto
                      </th>
                      <td className={styles.s64}>21</td>
                      <td className={styles.s64}>17</td>
                      <td className={styles.s64}>38 s</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row" className={styles.s65}>
                        Total
                      </th>
                      <td className={styles.s66}>459</td>
                      <td className={styles.s66}>443</td>
                      <td className={styles.s66}>
                        <br />
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          </main>
        </div>
      </div>
    </>
  );
}
