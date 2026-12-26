import { useEffect, useState, useSyncExternalStore } from 'react';
import styles from './AvisoCookies.module.css';
import { decidirMedicion, permisoMedicion } from './telemetry';

const escuchar = (f: () => void) => {
  window.addEventListener('domix-cookies', f);
  return () => window.removeEventListener('domix-cookies', f);
};

const ESPERA_MS = 8_000;
/** Solo en pantallas tranquilas: nunca mientras alguien pide, paga o entrega. */
const CALMA = ['/', '/servicios', '/pedidos', '/cuenta', '/avisos', '/logistica', '/ganancias'];
const LANDING = /^\/(empresas|repartidores|conductores|blog)(\/|$)/;
const ocupado = () =>
  Boolean(
    document.querySelector('[role="dialog"],dialog[open]') ||
    document.activeElement?.matches('input,textarea,select'),
  );

/**
 * Permiso de cookies. Sale a los pocos segundos, en una línea sobre la barra. Los dos
 * botones pesan lo mismo y nada se mide antes de elegir.
 */
export function AvisoCookies({ ruta }: { ruta: string }) {
  const permiso = useSyncExternalStore(escuchar, permisoMedicion, () => 'no' as const);
  const [listo, setListo] = useState(false);
  const pendiente = permiso === null && !/^(panel)\./.test(window.location.hostname);

  useEffect(() => {
    if (!pendiente || listo) return;
    const desde = Date.now();
    const t = window.setInterval(() => {
      if (Date.now() - desde >= ESPERA_MS && !ocupado()) setListo(true);
    }, 2000);
    return () => window.clearInterval(t);
  }, [pendiente, listo]);

  if (!pendiente || !listo || !(CALMA.includes(ruta) || LANDING.test(ruta))) return null;
  return (
    <>
      <div className={styles.espacio} aria-hidden="true" />
      <section className={styles.aviso} aria-label="Permiso de cookies">
        <p>
          ¿Vemos cómo usas la página, para mejorarla?{' '}
          <a href="https://domixmensajeria.com/legal/cookies">Cookies</a>
        </p>
        <button type="button" onClick={() => decidirMedicion(false)}>
          No
        </button>
        <button type="button" onClick={() => decidirMedicion(true)}>
          Sí
        </button>
      </section>
    </>
  );
}
