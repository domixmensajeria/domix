import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import { LogosPago } from './MediosPago';
import s from './Sitio.module.css';
import { trackWhatsAppClick } from './telemetry';
import { VideoAmbiente } from './VideoAmbiente';

/** `foto` sin extensión; en `hd/` está la misma a 1080 px para pantallas grandes. */
export interface Toma {
  foto: string;
  foco?: string;
  video?: string;
}
const partes = (ruta: string) => {
  const i = ruta.lastIndexOf('/');
  return [ruta.slice(0, i), ruta.slice(i + 1)] as const;
};
export function FotoHd({
  foto,
  foco,
  ancho = '100vw',
  alt = '',
  primera,
  className,
}: {
  foto: string;
  foco?: string;
  /** Cuánto ocupa en pantalla, para bajar solo el tamaño que hace falta. */
  ancho?: string;
  alt?: string;
  primera?: boolean;
  className?: string;
}) {
  const [carpeta, n] = partes(foto);
  return (
    <img
      src={`${foto}.webp`}
      srcSet={`${foto}.webp 731w, ${carpeta}/hd/${n}.webp 1080w`}
      sizes={ancho}
      alt={alt}
      className={className}
      loading={primera ? 'eager' : 'lazy'}
      fetchPriority={primera ? 'high' : 'auto'}
      decoding="async"
      style={{ objectPosition: foco }}
    />
  );
}

/**
 * Tres escenas que respiran: en ancho se ven juntas, cada una nítida en su franja; en angosto se
 * turnan. Es el fondo de las portadas.
 */
export function Triptico({ tomas, primera }: { tomas: readonly Toma[]; primera?: boolean }) {
  return (
    <div className={s.triptico} aria-hidden="true">
      <div>
        {tomas.map((t, i) => (
          <span key={t.foto + i}>
            {t.video ? (
              <VideoAmbiente src={t.video} foto={`${t.foto}.webp`} foco={t.foco} />
            ) : (
              <FotoHd
                foto={t.foto}
                {...(t.foco ? { foco: t.foco } : {})}
                ancho="(min-width: 700px) 34vw, 100vw"
                {...(primera && i === 0 ? { primera } : {})}
              />
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Invitación a trabajar con Domix, la misma en todas las páginas. */
export function BannerTrabaja({ href, carpeta }: { href: string; carpeta: string }) {
  return (
    <a href={href} className={s.trabaja} data-track-event="ViewContent" data-track-label="Trabaja">
      <Triptico
        tomas={[
          { foto: `${carpeta}/domi-moto`, foco: '50% 26%' },
          { foto: `${carpeta}/camioneta-via`, foco: '50% 62%' },
          { foto: `${carpeta}/entrega-sol`, foco: '50% 24%' },
        ]}
      />
      <span className={s.sobre}>
        <b>Gana con tu moto o tu carro</b>
        <span className={s.cifras}>
          <span>
            <strong>60%</strong> de cada entrega
          </span>
          <span>
            <strong>90%</strong> de cada pasajero
          </span>
        </span>
        <em>
          Trabaja con Domix <ArrowRight size={18} aria-hidden="true" />
        </em>
      </span>
    </a>
  );
}

const TEL = '573157924906';
export const whatsapp = (mensaje: string) =>
  `https://wa.me/${TEL}?text=${encodeURIComponent(mensaje)}`;

export function LogoWhatsApp({ lado = 24 }: { lado?: number }) {
  return (
    <svg width={lado} height={lado} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

/** WhatsApp siempre a la mano; el mensaje cuenta desde qué página escribe la persona. */
export function BotonWhatsApp({ desde }: { desde: string }) {
  const href = whatsapp(`Hola Domix, les escribo desde ${desde}. Quiero más información.`);
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Escríbenos por WhatsApp"
      className={s.whatsapp}
      onClick={() => trackWhatsAppClick({ href, label: desde, section: 'flotante' })}
    >
      <LogoWhatsApp lado={31} />
    </a>
  );
}

const Instagram = () => (
  <svg
    width="21"
    height="21"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    aria-hidden="true"
  >
    <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" strokeWidth="2" />
    <circle cx="12" cy="12" r="4.3" strokeWidth="2" />
    <circle cx="17.4" cy="6.6" r="1.3" fill="currentColor" stroke="none" />
  </svg>
);
const Facebook = () => (
  <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M14.2 22v-8.4h2.9l.5-3.6h-3.4V7.8c0-1 .3-1.8 1.8-1.8h1.8V2.8C17.500 2.700 16.500 2.600 15.300 2.600c-2.800 0-4.700 1.700-4.700 4.800V10H7.500v3.600h3.100V22z" />
  </svg>
);

export interface ColumnaPie {
  titulo: string;
  enlaces: ReadonlyArray<readonly [string, string]>;
}

/** Pie completo: contacto, enlaces, redes, medios de pago y datos de la empresa. */
export function PieDomix({
  logo,
  desde,
  columnas,
  ajustes,
}: {
  logo: string;
  desde: string;
  columnas: readonly ColumnaPie[];
  ajustes?: ReactNode;
}) {
  return (
    <footer className={s.pie}>
      <div className={s.arriba}>
        <div className={s.marca}>
          <img src={logo} alt="Domix Mensajería y Logística" loading="lazy" />
          <p>Domicilios, mandados, viajes y logística entre Buenaventura y Cali.</p>
          <div className={s.redes}>
            <a
              href={whatsapp(`Hola Domix, les escribo desde ${desde}.`)}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
            >
              <LogoWhatsApp lado={21} />
            </a>
            <a
              href="https://www.instagram.com/domixmensajeria"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              <Instagram />
            </a>
            <a
              href="https://www.facebook.com/domixmensajeria"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
            >
              <Facebook />
            </a>
          </div>
        </div>
        {columnas.map((c) => (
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
      <div className={s.contacto}>
        <a href={`tel:+${TEL}`}>
          <Phone size={18} aria-hidden="true" /> 315 792 4906
        </a>
        <a href="mailto:domixmensajeriasas@gmail.com">
          <Mail size={18} aria-hidden="true" /> domixmensajeriasas@gmail.com
        </a>
        <span>
          <MapPin size={18} aria-hidden="true" /> Buenaventura, Valle del Cauca
        </span>
        <LogosPago ancho={40} />
      </div>
      <div className={s.abajo}>
        <p>© {new Date().getFullYear()} Domix Mensajería &amp; Logística S.A.S.</p>
        {ajustes}
      </div>
    </footer>
  );
}
