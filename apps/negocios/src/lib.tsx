import { domix_logo_blanco, img_d1b9d809 } from '@domix/assets';
import { appUrl } from '@domix/core/links';
import { Bandera } from '@domix/ui';
import { ponerIdioma, useIdioma } from '@domix/ui/idioma';
import { LogoWhatsApp, PieDomix, whatsapp } from '@domix/ui/sitio';
import { House, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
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
export interface EnlaceBarra {
  a: string;
  n: string;
  I: LucideIcon;
}

/** Parte de la página que se está leyendo: la última cuyo inicio ya pasó la mitad de la pantalla. */
function useSeccion(anclas: string) {
  const [aqui, setAqui] = useState('#inicio');
  useEffect(() => {
    let cuadro = 0;
    const medir = () => {
      cuadro = 0;
      let actual = '#inicio';
      for (const a of anclas.split(' ')) {
        const c = a && document.querySelector(a)?.getBoundingClientRect();
        if (c && c.top < innerHeight * 0.5 && c.bottom > innerHeight * 0.3) actual = a;
      }
      setAqui(actual);
    };
    const alMover = () => (cuadro ||= requestAnimationFrame(medir));
    addEventListener('scroll', alMover, { passive: true });
    alMover();
    return () => {
      removeEventListener('scroll', alMover);
      cancelAnimationFrame(cuadro);
    };
  }, [anclas]);
  return aqui;
}

/** El mismo menú flotante de la app en todos los tamaños: tres opciones y el botón de cada página. */
export function Barra({
  enlaces,
  accion,
}: {
  enlaces: readonly [EnlaceBarra, EnlaceBarra];
  accion: AccionBarra;
}) {
  const aqui = useSeccion(
    enlaces
      .map((e) => e.a)
      .filter((a) => a.startsWith('#'))
      .join(' '),
  );
  const { pathname } = useLocation();
  const opcion = ({ a, n, I }: EnlaceBarra) => {
    const actual = a.startsWith('#') ? a === aqui : a === pathname;
    const comun = {
      'aria-label': n,
      title: n,
      'data-onda': true,
      'aria-current': actual ? ('true' as const) : undefined,
      children: (
        <>
          <I size={21} strokeWidth={actual ? 2.2 : 1.8} aria-hidden="true" />
          <span>{n}</span>
        </>
      ),
    };
    return a.startsWith('#') ? (
      <a key={a} href={a} {...comun} />
    ) : (
      <Link key={a} to={a} {...comun} />
    );
  };
  return (
    <nav className={s.barra} aria-label="Menú">
      {opcion({ a: '#inicio', n: 'Inicio', I: House })}
      {enlaces.map(opcion)}
      <a href={accion.href} className={s.principal} data-onda data-track-event="InitiateCheckout">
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
