import { domix_logo_blanco, img_d1b9d809 } from '@domix/assets';
import { appUrl } from '@domix/core/links';
import { Bandera } from '@domix/ui';
import { ponerIdioma, useIdioma } from '@domix/ui/idioma';
import { LogoWhatsApp, PieDomix, whatsapp } from '@domix/ui/sitio';
import { House, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import s from './screens/Landing.module.css';

export const ir = (ruta: string) => appUrl('cliente', ruta);
export const SITIO = 'negocios.domixmensajeria.com';

/** Bandera (idioma) y sol o luna (tema). */
export function Ajustes() {
  const en = useIdioma() === 'en';
  const [claro, setClaro] = useState(() => document.documentElement.dataset.tema === 'claro');
  return (
    <span className={s.ajustes}>
      <button
        type="button"
        translate="no"
        aria-label={en ? 'Cambiar a español' : 'Switch to English'}
        onClick={() => void ponerIdioma(en ? 'es' : 'en')}
      >
        <Bandera pais={en ? 'US' : 'CO'} />
      </button>
      <button
        type="button"
        aria-label={claro ? 'Usar modo oscuro' : 'Usar modo claro'}
        onClick={() => {
          // El pie también tiene estos botones: manda lo que diga la página, no cada copia.
          const t = document.documentElement.dataset.tema === 'claro' ? 'negro' : 'claro';
          document.documentElement.dataset.tema = t;
          localStorage.setItem('domix_tema_negocios', t);
          setClaro(t === 'claro');
        }}
      >
        <Sun size={18} className={s.sol} aria-hidden="true" />
        <Moon size={18} className={s.luna} aria-hidden="true" />
      </button>
    </span>
  );
}

/** Logo arriba a la izquierda, bandera y luna a la derecha: siempre a la vista. */
export function Tope() {
  return (
    <header className={s.tope}>
      <Link to="/" aria-label="Domix para negocios">
        <img src={img_d1b9d809} alt="Domix" className={s.logo} />
      </Link>
      <Ajustes />
    </header>
  );
}

export interface AccionBarra {
  texto: string;
  href: string;
  I: LucideIcon;
}
/** El mismo menú flotante de la app en todos los tamaños; el botón cambia según la página. */
export function Barra({
  enlaces,
  accion,
}: {
  enlaces: ReadonlyArray<{ a: string; n: string; I: LucideIcon }>;
  accion: AccionBarra;
}) {
  return (
    <nav className={s.barra} aria-label="Menú">
      <a href="#inicio" aria-label="Inicio">
        <House size={21} strokeWidth={1.8} aria-hidden="true" />
        <span>Inicio</span>
      </a>
      {enlaces.map(({ a, n, I }) =>
        a.startsWith('#') ? (
          <a key={a} href={a} aria-label={n}>
            <I size={21} strokeWidth={1.8} aria-hidden="true" />
            <span>{n}</span>
          </a>
        ) : (
          <Link key={a} to={a} aria-label={n}>
            <I size={21} strokeWidth={1.8} aria-hidden="true" />
            <span>{n}</span>
          </Link>
        ),
      )}
      <a href={accion.href} className={s.principal} data-track-event="InitiateCheckout">
        <span key={accion.texto}>{accion.texto}</span>
        <accion.I size={18} aria-hidden="true" />
      </a>
    </nav>
  );
}

const COLUMNAS = [
  {
    titulo: 'Servicios',
    enlaces: [
      ['Domicilios', ir('/pedir?tipo=domicilio')],
      ['Mandados', ir('/pedir?tipo=mandado')],
      ['Viajes a Cali', ir('/cali')],
      ['Paquetes a Cali', ir('/cali/encomienda')],
    ],
  },
  {
    titulo: 'Negocios',
    enlaces: [
      ['Domix para empresas', '/empresas'],
      ['Entrega masiva', ir('/masiva')],
      ['Bodega y logística', ir('/logistica')],
      ['Blog', '/blog'],
      ['Soporte', ir('/soporte')],
    ],
  },
  {
    titulo: 'Trabaja con Domix',
    enlaces: [
      ['Repartidor en moto', '/repartidores'],
      ['Conductor placa blanca', '/conductores'],
      ['Registrarme', appUrl('operadores', '/registro')],
      ['Entrar a mi panel', appUrl('operadores', '/')],
    ],
  },
  {
    titulo: 'Legal',
    enlaces: [
      ['Términos', ir('/terminos')],
      ['Privacidad', ir('/privacidad')],
      ['Devoluciones', ir('/legal/reembolsos')],
      ['Mis datos', ir('/legal/mis-datos')],
      ['Todo lo legal', ir('/legal')],
    ],
  },
] as const;

export const Pie = ({ desde }: { desde: string }) => (
  <PieDomix logo={domix_logo_blanco} desde={desde} columnas={COLUMNAS} ajustes={<Ajustes />} />
);

export function BotonAsesor({ mensaje }: { mensaje: string }) {
  return (
    <a href={whatsapp(mensaje)} target="_blank" rel="noreferrer">
      <LogoWhatsApp lado={20} /> Hablar con un asesor
    </a>
  );
}
