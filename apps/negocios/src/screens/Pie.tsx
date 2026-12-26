import { appUrl } from '@domix/core/links';
import { img_48c4a99e } from '@domix/assets';
import { trackWhatsAppClick } from '@domix/ui';
import styles from './Pie.module.css';

const WA = 'https://wa.me/573157924906?text=Hola%20Domix%2C%20quiero%20informaci%C3%B3n';

function IconoWhatsApp({ lado }: { lado: number }) {
  return (
    <svg width={lado} height={lado} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15L2 22l5.13-1.5A9.9 9.9 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 1 1-4.13 15.07l-.3-.18-3.04.89.9-2.96-.2-.31a8.1 8.1 0 0 1 6.77-12.51Zm-3.6 4.1c-.17 0-.45.06-.69.32-.23.26-.9.88-.9 2.15s.92 2.5 1.05 2.67c.13.17 1.8 2.88 4.45 3.93 2.2.87 2.65.7 3.13.65.48-.04 1.54-.63 1.76-1.24.22-.6.22-1.12.15-1.23-.07-.11-.24-.17-.5-.3l-1.76-.86c-.24-.09-.41-.13-.59.13-.17.26-.67.86-.82 1.03-.15.18-.3.2-.56.07-.26-.13-1.1-.4-2.09-1.29a7.8 7.8 0 0 1-1.45-1.8c-.15-.26-.02-.4.11-.53.12-.12.26-.3.39-.46.13-.15.17-.26.26-.43.09-.18.04-.33-.02-.46-.07-.13-.58-1.43-.81-1.95-.21-.5-.43-.43-.59-.44l-.5-.01Z" />
    </svg>
  );
}

const COLUMNAS = [
  {
    titulo: 'Servicios',
    enlaces: [
      ['Domicilios', appUrl('cliente', '/pedir?tipo=domicilio')],
      ['Mandados', appUrl('cliente', '/pedir?tipo=mandado')],
      ['Viajes a Cali', appUrl('cliente', '/cali')],
      ['Encomiendas', appUrl('cliente', '/cali/encomienda')],
    ],
  },
  {
    titulo: 'Negocios',
    enlaces: [
      ['Entrega masiva', appUrl('cliente', '/masiva')],
      ['Bodega y logística', appUrl('cliente', '/logistica')],
      ['Abrir la app', appUrl('cliente', '/')],
    ],
  },
  {
    titulo: 'Trabaja con Domix',
    enlaces: [
      ['Registrarme', appUrl('operadores', '/registro')],
      ['Entrar como conductor', appUrl('operadores', '/')],
    ],
  },
  {
    titulo: 'Legal',
    enlaces: [
      ['Términos', appUrl('cliente', '/terminos')],
      ['Privacidad', appUrl('cliente', '/privacidad')],
      ['Devoluciones', appUrl('cliente', '/legal/reembolsos')],
      ['Mis datos', appUrl('cliente', '/legal/mis-datos')],
      ['Todo lo legal', appUrl('cliente', '/legal')],
    ],
  },
] as const;

export function Pie() {
  return (
    <footer className={styles.pie}>
      <div className={styles.rejilla}>
        <div className={styles.marca}>
          <img src={img_48c4a99e} alt="Domix Mensajería y Logística" loading="lazy" />
          <p>Domicilios, mandados, viajes y logística entre Buenaventura y Cali.</p>
          <a href={WA} target="_blank" rel="noreferrer">
            <IconoWhatsApp lado={18} /> 315 792 4906
          </a>
          <a href="mailto:domixmensajeriasas@gmail.com">domixmensajeriasas@gmail.com</a>
          <div className={styles.redes}>
            <a href="https://www.instagram.com/domixmensajeria" target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href="https://www.facebook.com/domixmensajeria" target="_blank" rel="noreferrer">
              Facebook
            </a>
          </div>
        </div>
        {COLUMNAS.map((c) => (
          <nav key={c.titulo} aria-label={c.titulo}>
            <b>{c.titulo}</b>
            {c.enlaces.map(([t, h]) => (
              <a key={t} href={h}>
                {t}
              </a>
            ))}
          </nav>
        ))}
      </div>
      <p className={styles.legal}>
        © {new Date().getFullYear()} Domix Mensajería &amp; Logística S.A.S. · Buenaventura, Valle
        del Cauca, Colombia
      </p>
    </footer>
  );
}

export function BotonWhatsApp() {
  return (
    <a
      href={WA}
      target="_blank"
      rel="noreferrer"
      aria-label="Escríbenos por WhatsApp"
      className={styles.flotante}
      onClick={() => trackWhatsAppClick({ href: WA, label: 'Botón flotante', section: 'flotante' })}
    >
      <IconoWhatsApp lado={32} />
    </a>
  );
}
