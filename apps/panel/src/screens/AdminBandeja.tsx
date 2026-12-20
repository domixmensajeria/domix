import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, Image, LayoutDashboard, MapPin } from 'lucide-react';
import { domix_logo_blanco } from '@domix/assets';
import { openNewOrderModal } from '../lib/panelModals';
import { PanelVacio } from '../lib/PanelVacio';
import { panelActions, usePanelStore } from '../lib/panelStore';
import { NavBadge, SesionIniciales, SesionNombre, SesionRol } from '../lib/PanelShell';
import styles from './AdminBandeja.module.css';

function AdminBandejaConDatos() {
  const store = usePanelStore();
  const { openModal, toast } = useDomixFeedback();
  const activeThread =
    store.threads.find((t) => t.id === store.selectedThreadId) ??
    (store.threads[0] as NonNullable<(typeof store.threads)[number]>);
  const [replyText, setReplyText] = useState(activeThread.aiDraft);

  const visibleThreads = store.onlyUnreadThreads
    ? store.threads.filter((t) => t.unread)
    : store.threads;

  const handleSendReply = () => {
    if (!replyText.trim()) return;
    panelActions.sendThreadReply(activeThread.id, replyText);
    toast(`Respuesta enviada por WhatsApp a ${activeThread.name}.`, 'success');
    setReplyText('');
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
              <RouterLink to="/bandeja" aria-current="page" className={styles.s12}>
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
              <h1 className={styles.s20}>Bandeja WhatsApp</h1>
              <button
                type="button"
                aria-pressed={store.onlyUnreadThreads}
                onClick={() => panelActions.toggleOnlyUnreadThreads()}
                className={styles.s21}
                style={
                  store.onlyUnreadThreads ? { background: '#7CC243', color: '#0B0B0C' } : undefined
                }
              >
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
                  <path d="M3 6h18"></path>
                  <path d="M7 12h10"></path>
                  <path d="M10 18h4"></path>
                </svg>
                <span>
                  {store.onlyUnreadThreads ? 'Viendo sin responder' : 'Solo sin responder'}
                </span>
              </button>
            </header>
            <div className={styles.s22}>
              <section aria-label="Chats" className={styles.s23}>
                {visibleThreads.map((thread) => {
                  const selected = thread.id === activeThread.id;
                  return (
                    <button
                      key={thread.id}
                      type="button"
                      aria-current={selected ? 'true' : undefined}
                      onClick={() => {
                        panelActions.selectThread(thread.id);
                        setReplyText(thread.aiDraft);
                      }}
                      className={selected ? styles.s24 : styles.s30}
                    >
                      <span className={selected ? styles.s25 : styles.s31}>{thread.initials}</span>
                      <span className={styles.s15}>
                        <span className={styles.s26}>
                          <span className={styles.s27}>{thread.name}</span>
                          <span className={styles.s28}>{thread.time}</span>
                        </span>
                        <span className={styles.s29}>
                          {thread.id === 'thr-wp' ? (
                            <MapPin
                              size={14}
                              strokeWidth={1.7}
                              aria-hidden="true"
                              style={{ flexShrink: '0' }}
                            />
                          ) : thread.id === 'thr-fc' ? (
                            <Image
                              size={14}
                              strokeWidth={1.7}
                              aria-hidden="true"
                              style={{ flexShrink: '0' }}
                            />
                          ) : null}
                          <span className={styles.s27}>
                            {thread.unread ? '● ' : ''}
                            {thread.preview}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </section>
              <section aria-label="Conversación" className={styles.s32}>
                <div className={styles.s33}>
                  <div className={styles.s34}>{activeThread.name}</div>
                  <span className={styles.s35}>{activeThread.phone}</span>
                </div>
                <div className={styles.s36}>
                  {activeThread.messages.map((m, idx) => (
                    <div
                      key={`${activeThread.id}-${idx}`}
                      className={styles.s37}
                      style={
                        m.from === 'agente'
                          ? { marginLeft: 'auto', background: '#7CC243', color: '#0B0B0C' }
                          : undefined
                      }
                    >
                      {m.text}
                      <div className={styles.s38}>{m.time}</div>
                    </div>
                  ))}
                  {activeThread.id === 'thr-lm' ? (
                    <div className={styles.s39}>
                      <div className={styles.s40}>
                        <span className={styles.s41}>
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
                            <polygon points="6 3 20 12 6 21 6 3"></polygon>
                          </svg>
                        </span>
                        <span aria-hidden="true" className={styles.s42}>
                          <span className={styles.s43}></span>
                          <span className={styles.s44}></span>
                          <span className={styles.s45}></span>
                          <span className={styles.s46}></span>
                          <span className={styles.s47}></span>
                          <span className={styles.s48}></span>
                          <span className={styles.s49}></span>
                          <span className={styles.s50}></span>
                          <span className={styles.s51}></span>
                          <span className={styles.s52}></span>
                          <span className={styles.s53}></span>
                          <span className={styles.s54}></span>
                          <span className={styles.s55}></span>
                          <span className={styles.s56}></span>
                        </span>
                        <span className={styles.s57}>0:21</span>
                      </div>
                      <div className={styles.s58}>
                        «Es una caja mediana, sale de Pueblo Nuevo, va para Bellavista, la recibe mi
                        hermana Paola.»
                      </div>
                      <div className={styles.s57}>12:01, transcrito</div>
                    </div>
                  ) : null}
                </div>
                <div className={styles.s59}>
                  <input
                    aria-label="Respuesta"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSendReply();
                      }
                    }}
                    placeholder={`Responder a ${activeThread.name}…`}
                    className={styles.s60}
                  />
                  <button
                    type="button"
                    onClick={handleSendReply}
                    aria-label="Enviar"
                    className={styles.s61}
                  >
                    <svg
                      aria-hidden="true"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={styles.s10}
                    >
                      <path d="M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z"></path>
                      <path d="M6 12h16"></path>
                    </svg>
                  </button>
                </div>
              </section>
              <section aria-label="Borrador IA" className={styles.s62}>
                <div className={styles.s63}>
                  <svg
                    aria-hidden="true"
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={styles.s10}
                  >
                    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"></path>
                    <path d="M20 3v4"></path>
                    <path d="M22 5h-4"></path>
                    <path d="M4 17v2"></path>
                    <path d="M5 18H3"></path>
                  </svg>
                  Borrador del pedido
                </div>
                <div className={styles.s64}>
                  <span className={styles.s65}>Servicio</span>
                  <span className={styles.s66}>{activeThread.parsedService}</span>
                </div>
                <div className={styles.s64}>
                  <span className={styles.s65}>Cliente</span>
                  <span className={styles.s66}>{activeThread.name}</span>
                </div>
                <div className={styles.s64}>
                  <span className={styles.s65}>Recogida</span>
                  <span className={styles.s66}>{activeThread.parsedPickup}</span>
                </div>
                <div className={styles.s64}>
                  <span className={styles.s65}>Entrega</span>
                  <span className={styles.s66}>{activeThread.parsedDropoff}</span>
                </div>
                <div className={styles.s64}>
                  <span className={styles.s65}>Urgencia</span>
                  <span className={styles.s66}>Turbo</span>
                </div>
                <div className={styles.s68}>
                  <span className={styles.s69}>Cotización</span>
                  <span className={styles.s70}>
                    {activeThread.parsedService === 'mandado' ? '$9.800' : '$13.700'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openNewOrderModal(openModal, toast, {
                      origin: activeThread.parsedPickup,
                      destination: activeThread.parsedDropoff,
                      phone: activeThread.phone,
                      service: activeThread.parsedService,
                    })
                  }
                  className={styles.s71}
                >
                  Crear pedido
                </button>
                <button
                  type="button"
                  onClick={() => {
                    panelActions.regenerateThreadDraft(activeThread.id);
                    setReplyText(
                      `Hola ${activeThread.name.split(' ')[0]}, confirmamos recogida en ${activeThread.parsedPickup} hacia ${activeThread.parsedDropoff}. ¿Lo despacho ahora?`,
                    );
                    toast('Borrador de respuesta IA actualizado con tarifas vigentes.', 'info');
                  }}
                  className={styles.s72}
                >
                  Volver a leer con IA
                </button>
              </section>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

export function AdminBandeja() {
  const store = usePanelStore();
  if (store.threads.length === 0) {
    return (
      <PanelVacio
        titulo="Sin datos todavía"
        detalle="Aún no hay conversaciones de clientes. Cuando lleguen mensajes de WhatsApp aparecerán aquí."
      />
    );
  }
  return <AdminBandejaConDatos />;
}
