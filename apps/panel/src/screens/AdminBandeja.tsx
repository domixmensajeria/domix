import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';

import { openNewOrderModal } from '../lib/panelModals';
import { PanelVacio } from '../lib/PanelVacio';
import { panelActions, usePanelStore } from '../lib/panelStore';

import styles from './AdminBandeja.module.css';

function AdminBandejaConDatos() {
  const store = usePanelStore();
  const { openModal, toast } = useDomixFeedback();
  const [enviando, setEnviando] = useState(false);
  const activeThread =
    store.threads.find((t) => t.id === store.selectedThreadId) ??
    (store.threads[0] as NonNullable<(typeof store.threads)[number]>);
  const [replyText, setReplyText] = useState('');

  const visibleThreads = store.onlyUnreadThreads
    ? store.threads.filter((t) => t.unread)
    : store.threads;

  const handleSendReply = async () => {
    if (!replyText.trim() || enviando) return;
    setEnviando(true);
    try {
      await panelActions.sendThreadReply(activeThread.id, replyText);
      setReplyText('');
      toast(`Enviado a ${activeThread.name}.`, 'success');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo enviar.', 'warn');
    } finally {
      setEnviando(false);
    }
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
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
                        setReplyText('');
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
                </div>
                <div className={styles.s59}>
                  <input
                    aria-label="Respuesta"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleSendReply();
                      }
                    }}
                    placeholder={`Responder a ${activeThread.name}…`}
                    className={styles.s60}
                  />
                  <button
                    type="button"
                    onClick={() => void handleSendReply()}
                    disabled={enviando}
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
              <section aria-label="Cliente" className={styles.s62}>
                <div className={styles.s63}>Cliente</div>
                <div className={styles.s64}>
                  <span className={styles.s65}>Nombre</span>
                  <span className={styles.s66}>{activeThread.name}</span>
                </div>
                <div className={styles.s64}>
                  <span className={styles.s65}>WhatsApp</span>
                  <span className={styles.s66}>{activeThread.phone}</span>
                </div>
                <button
                  type="button"
                  onClick={() => openNewOrderModal(openModal, toast, { phone: activeThread.phone })}
                  className={styles.s71}
                >
                  Crear pedido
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
