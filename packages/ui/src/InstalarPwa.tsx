import { useEffect, useState } from 'react';
import styles from './InstalarPwa.module.css';

const IconDownload = () => (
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
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </svg>
);

const IconClose = () => (
  <svg
    width="15"
    height="15"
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

const IconShare = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
    <polyline points="16 6 12 2 8 6" />
    <line x1="12" x2="12" y1="2" y2="15" />
  </svg>
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'domix_pwa_dismissed';

function isStandalone(): boolean {
  if (typeof window === 'undefined') return true;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
}

export interface InstalarPwaProps {
  /** 'banner' = visible dentro de Inicio/Cuenta; 'prompt' = tarjeta flotante tras retrasoMs. */
  variante?: 'banner' | 'prompt';
  /** Tiempo de espera para el prompt automático (default 20 s). */
  retrasoMs?: number;
}

/**
 * Instalador PWA premium de Domix: limpio, corto, un toque y sin superponerse
 * a la barra flotante ni en desktop ni en mobile.
 */
export function InstalarPwa({ variante = 'banner', retrasoMs = 20000 }: InstalarPwaProps) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [instalada, setInstalada] = useState(() => isStandalone());
  const [mostrarGuia, setMostrarGuia] = useState(false);
  const [listoPrompt, setListoPrompt] = useState(variante === 'banner');
  const [descartado, setDescartado] = useState(() => {
    if (variante !== 'prompt' || typeof window === 'undefined') return false;
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalada(true);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (variante !== 'prompt' || instalada || descartado) return;
    const t = window.setTimeout(() => setListoPrompt(true), retrasoMs);
    return () => window.clearTimeout(t);
  }, [variante, instalada, descartado, retrasoMs]);

  if (instalada || descartado || !listoPrompt) return null;

  const cerrar = () => {
    setDescartado(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* sin almacenamiento */
    }
  };

  const instalar = async () => {
    if (deferred) {
      await deferred.prompt();
      const res = await deferred.userChoice;
      if (res.outcome === 'accepted') setInstalada(true);
      setDeferred(null);
      return;
    }
    setMostrarGuia((v) => !v);
  };

  const ios = isIosSafari();

  return (
    <aside
      aria-label="Instalar aplicación Domix"
      className={variante === 'prompt' ? styles.prompt : styles.banner}
    >
      <div className={styles.fila}>
        <span className={styles.marca} aria-hidden="true">
          D<span>X</span>
        </span>
        <div className={styles.texto}>
          <b>Instala Domix</b>
          <span>Un toque · avisos en vivo</span>
        </div>
        <button type="button" className={styles.cta} onClick={() => void instalar()}>
          <IconDownload />
          <span>{deferred ? 'Instalar' : 'Instalar'}</span>
        </button>
        {variante === 'prompt' ? (
          <button
            type="button"
            className={styles.cerrar}
            onClick={cerrar}
            aria-label="Cerrar"
          >
            <IconClose />
          </button>
        ) : null}
      </div>
      {mostrarGuia ? (
        <div className={styles.guia}>
          {ios ? (
            <p>
              Toca <IconShare /> <b>Compartir</b> → <b>Agregar a inicio</b>.
            </p>
          ) : (
            <p>
              Abre el menú <b>⋮</b> → <b>Instalar Domix</b>.
            </p>
          )}
        </div>
      ) : null}
    </aside>
  );
}
