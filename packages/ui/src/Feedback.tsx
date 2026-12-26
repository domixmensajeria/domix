import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import styles from './Feedback.module.css';

function IconCheck() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function IconWarn() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function IconInfo() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function IconClose({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export type ToastTone = 'info' | 'success' | 'warn';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

export interface ModalFieldOption {
  value: string;
  label: string;
}

export interface ModalField {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'password' | 'number' | 'date' | 'textarea' | 'select';
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  options?: ModalFieldOption[];
}

export interface DomixModalOptions {
  badge?: string;
  title: string;
  subtitle?: string;
  summaryRows?: Array<{ label: string; value: string }>;
  fields?: ModalField[];
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm?: (values: Record<string, string>) => void | Promise<void>;
}

export interface DomixFeedbackContextValue {
  toast: (message: string, tone?: ToastTone) => void;
  openModal: (options: DomixModalOptions) => void;
  closeModal: () => void;
}

const FeedbackContext = createContext<DomixFeedbackContextValue | null>(null);

const DEFAULT_FEEDBACK: DomixFeedbackContextValue = {
  toast: () => {},
  openModal: () => {},
  closeModal: () => {},
};

export function DomixFeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [modal, setModal] = useState<DomixModalOptions | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [fallo, setFallo] = useState('');
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const nextId = useRef(1);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = nextId.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast],
  );

  const closeModal = useCallback(() => {
    setBusy(false);
    setModal(null);
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, []);

  const openModal = useCallback((options: DomixModalOptions) => {
    const initial: Record<string, string> = {};
    for (const f of options.fields ?? []) {
      initial[f.name] = f.defaultValue ?? f.options?.[0]?.value ?? '';
    }
    setValues(initial);
    setBusy(false);
    setFallo('');
    setModal(options);
  }, []);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el || !modal) return;
    if (!el.open && typeof el.showModal === 'function') {
      el.showModal();
    }
  }, [modal]);

  // Acciones lanzadas desde botones sueltos: si fallan, el motivo se muestra al usuario.
  useEffect(() => {
    const alFallar = (ev: PromiseRejectionEvent) => {
      const motivo = ev.reason as { name?: string; message?: string } | null;
      if (motivo?.name !== 'ErrorVisible') return;
      ev.preventDefault();
      toast(motivo.message ?? 'No se pudo completar la acción.', 'warn');
    };
    window.addEventListener('unhandledrejection', alFallar);
    return () => window.removeEventListener('unhandledrejection', alFallar);
  }, [toast]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!modal || busy) return;
    try {
      setBusy(true);
      setFallo('');
      await modal.onConfirm?.(values);
      closeModal();
    } catch (err) {
      // La ventana sigue abierta para corregir y el motivo se lee dentro: un aviso quedaría detrás.
      setFallo(err instanceof Error ? err.message : 'No se pudo completar la acción.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <FeedbackContext.Provider value={{ toast, openModal, closeModal }}>
      {children}

      <div
        role="region"
        aria-label="Notificaciones"
        aria-live="polite"
        className={styles.toastRegion}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`${styles.toast} ${
              t.tone === 'success' ? styles.toastSuccess : t.tone === 'warn' ? styles.toastWarn : ''
            }`}
          >
            <span className={styles.toastIcon} aria-hidden="true">
              {t.tone === 'success' ? (
                <IconCheck />
              ) : t.tone === 'warn' ? (
                <IconWarn />
              ) : (
                <IconInfo />
              )}
            </span>
            <span className={styles.toastMsg}>{t.message}</span>
            <button
              type="button"
              aria-label="Cerrar aviso"
              className={styles.toastClose}
              onClick={() => dismissToast(t.id)}
            >
              <IconClose size={14} />
            </button>
          </div>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className={styles.dialog}
        onCancel={(e) => {
          e.preventDefault();
          closeModal();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeModal();
        }}
      >
        {modal ? (
          <form onSubmit={handleSubmit}>
            <div className={styles.dialogHeader}>
              <div>
                {modal.badge ? <div className={styles.badge}>{modal.badge}</div> : null}
                <h2 id={titleId} className={styles.dialogTitle}>
                  {modal.title}
                </h2>
                {modal.subtitle ? <p className={styles.dialogSubtitle}>{modal.subtitle}</p> : null}
              </div>
              <button
                type="button"
                aria-label="Cerrar diálogo"
                className={styles.closeBtn}
                onClick={closeModal}
              >
                <IconClose size={18} />
              </button>
            </div>

            <div
              className={styles.dialogBody}
              hidden={!modal.summaryRows?.length && !modal.fields?.length}
            >
              {modal.summaryRows && modal.summaryRows.length > 0 ? (
                <div className={styles.summaryBox}>
                  {modal.summaryRows.map((row) => (
                    <div key={row.label} className={styles.summaryRow}>
                      <span className={styles.summaryLabel}>{row.label}</span>
                      <span className={styles.summaryValue}>{row.value}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              {(modal.fields ?? []).map((f, idx) => (
                <label key={f.name} className={styles.field}>
                  <span className={styles.fieldLabel}>{f.label}</span>
                  {f.type === 'select' ? (
                    <select
                      className={styles.select}
                      value={values[f.name] ?? ''}
                      onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                      required={f.required}
                      autoFocus={idx === 0}
                    >
                      {(f.options ?? []).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea
                      className={styles.textarea}
                      value={values[f.name] ?? ''}
                      placeholder={f.placeholder}
                      required={f.required}
                      autoFocus={idx === 0}
                      onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                    />
                  ) : (
                    <input
                      className={styles.input}
                      type={f.type ?? 'text'}
                      value={values[f.name] ?? ''}
                      placeholder={f.placeholder}
                      required={f.required}
                      autoFocus={idx === 0}
                      onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                    />
                  )}
                </label>
              ))}
            </div>

            {fallo ? (
              <p role="alert" className={styles.fallo}>
                {fallo}
              </p>
            ) : null}

            <div className={styles.dialogFooter}>
              <button type="button" className={styles.btnSecondary} onClick={closeModal}>
                {modal.cancelLabel ?? (modal.danger ? 'Volver' : 'Cancelar')}
              </button>
              <button
                type="submit"
                disabled={busy}
                className={`${styles.btnPrimary} ${modal.danger ? styles.btnDanger : ''}`}
              >
                {busy ? 'Procesando...' : (modal.confirmLabel ?? 'Confirmar')}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>
    </FeedbackContext.Provider>
  );
}

export function useDomixFeedback(): DomixFeedbackContextValue {
  return useContext(FeedbackContext) ?? DEFAULT_FEEDBACK;
}
