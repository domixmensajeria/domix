import { FotoHd } from '@domix/ui/sitio';
import { ArrowRight, BellRing, Headset, MapPinned, Plus, Star, Wallet } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router';
import { Carrusel } from './Carrusel';
import m from './Material.module.css';
import { deTema, TEMAS, type Articulo, type Tema } from '@domix/core/blog';
import s from './screens/Landing.module.css';

const TECNOLOGIA = [
  {
    tono: 'clientes',
    I: MapPinned,
    t: 'Mapa en vivo',
    x: 'Cada entrega y cada viaje, paso a paso.',
  },
  {
    tono: 'repartidores',
    I: Wallet,
    t: 'Pagos en línea',
    x: 'Tarjeta, Nequi, PSE, Bancolombia y DaviPlata.',
  },
  {
    tono: 'conductores',
    I: BellRing,
    t: 'Avisos al instante',
    x: 'Suena el celular apenas pasa algo.',
  },
  {
    tono: 'empresas',
    I: Headset,
    t: 'Soporte de aquí',
    x: 'Chat, voz y llamada con gente de Buenaventura.',
  },
] as const;

/** Lo que pone Domix además de clientes y trabajo. */
export function Tecnologia({ texto }: { texto: string }) {
  return (
    <section className={`${s.seccion} ${s.tecnologia}`}>
      <h2>Nosotros ponemos la tecnología</h2>
      <p>{texto}</p>
      <ul className={m.pilares}>
        {TECNOLOGIA.map(({ tono, I, t, x }) => (
          <li key={t} data-tono={tono}>
            <i>
              <I size={26} strokeWidth={1.9} aria-hidden="true" />
            </i>
            <b>{t}</b>
            <span>{x}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const SERVICIO: Record<string, string> = {
  domicilio: 'Pidió un domicilio',
  mandado: 'Pidió un mandado',
  mensajeria: 'Envió un sobre',
  encomienda: 'Envió un paquete',
};

interface OpinionPublica {
  nombre: string;
  servicio: string;
  estrellas: number;
  texto: string;
}
interface Resumen {
  total: number;
  promedio: number | null;
  opiniones: OpinionPublica[];
}
const API = 'https://api.domixmensajeria.com/api/opiniones';

/** Solo opiniones de entregas reales, publicadas con permiso. Sin ellas, la sección no aparece. */
export function Opiniones() {
  const [d, setD] = useState<Resumen | null>(null);
  useEffect(() => {
    const c = new AbortController();
    fetch(API, { signal: c.signal, credentials: 'omit' })
      .then((r) => (r.ok ? (r.json() as Promise<Resumen>) : null))
      .then(setD)
      .catch(() => undefined);
    return () => c.abort();
  }, []);
  // Una respuesta rara nunca debe tumbar la página.
  if (!Array.isArray(d?.opiniones) || d.opiniones.length < 3) return null;
  const estrellas = (n: number) => (
    <span className={s.estrellas} role="img" aria-label={`${n} de 5 estrellas`}>
      {Array.from({ length: n }, (_, i) => (
        <Star key={i} size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" />
      ))}
    </span>
  );
  return (
    <section className={`${s.seccion} ${s.opiniones}`}>
      <h2>Lo que dicen después de recibir</h2>
      <p>
        <strong>{d.promedio?.toLocaleString('es-CO')}</strong> de 5, con {d.total} entregas
        calificadas
      </p>
      <ul>
        {d.opiniones.map((o, i) => (
          <li key={i}>
            {estrellas(o.estrellas)}
            <q>{o.texto}</q>
            <span>
              <i aria-hidden="true">{o.nombre.slice(0, 1).toUpperCase()}</i>
              <span>
                <b translate="no">{o.nombre}</b>
                <small>{SERVICIO[o.servicio] ?? 'Cliente de Domix'}</small>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** La foto de la tarjeta se convierte en la portada del artículo, donde el navegador lo permite. */
export function useAbrirNota(slug: string) {
  const navegar = useNavigate();
  return (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !('startViewTransition' in document)) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    const foto = e.currentTarget.querySelector('img');
    if (foto) foto.style.viewTransitionName = 'nota-foto';
    document.startViewTransition(() => {
      if (foto) foto.style.viewTransitionName = '';
      flushSync(() => void navegar(`/blog/${slug}`));
    });
  };
}

export function TarjetaBlog({ a }: { a: Articulo }) {
  const abrir = useAbrirNota(a.slug);
  return (
    <Link
      to={`/blog/${a.slug}`}
      className={m.nota}
      data-tono={a.tema}
      data-onda
      onClick={abrir}
      draggable={false}
    >
      <span>
        <FotoHd foto={`/fotos/${a.foto}`} foco={a.foco} ancho="(min-width: 860px) 33vw, 90vw" />
      </span>
      <em>{TEMAS[a.tema].nombre}</em>
      <b>{a.titulo}</b>
      <div>
        {a.minutos} min
        <i>
          <ArrowRight size={20} aria-hidden="true" />
        </i>
      </div>
    </Link>
  );
}

/** Tres notas del tema de cada página. */
export function BlogDe({ tema, lista }: { tema?: Tema; lista?: readonly Articulo[] }) {
  const titulo = tema ? TEMAS[tema].titulo : 'Del blog';
  return (
    <section className={s.seccion}>
      <div className={s.titulado}>
        <h2>{titulo}</h2>
        <Link to={tema ? `/blog?tema=${tema}` : '/blog'} data-onda>
          Ver el blog <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <Carrusel nombre={titulo} cuadricula={3}>
        {(lista ?? deTema(tema!)).slice(0, 3).map((a) => (
          <TarjetaBlog key={a.slug} a={a} />
        ))}
      </Carrusel>
    </section>
  );
}

export function Preguntas({ lista }: { lista: ReadonlyArray<readonly [string, string]> }) {
  return (
    <section className={`${s.seccion} ${s.preguntas}`}>
      <h2>Antes de empezar</h2>
      <div className={m.preguntas}>
        {lista.map(([p, r]) => (
          <details key={p}>
            <summary data-onda>
              {p}
              <span>
                <Plus size={20} aria-hidden="true" />
              </span>
            </summary>
            <p>{r}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

const CAMINOS = [
  {
    a: '/empresas',
    foto: 'bodega',
    foco: '50% 12%',
    t: 'Tengo una empresa',
    x: 'Bodega, empaque y envíos',
  },
  {
    a: '/repartidores',
    foto: 'domi-moto',
    foco: '50% 24%',
    t: 'Tengo una moto',
    x: 'Gana el 60% de cada entrega',
  },
  {
    a: '/conductores',
    foto: 'camioneta-via',
    foco: '50% 62%',
    t: 'Tengo placa blanca',
    x: 'Gana el 90% de cada pasajero',
  },
] as const;
/** Cada persona escoge su camino. `menos` quita la página donde ya está. */
export function Caminos({ titulo, menos }: { titulo: string; menos?: string }) {
  return (
    <section className={s.seccion} id="caminos">
      <h2>{titulo}</h2>
      <Carrusel nombre={titulo} cuadricula={menos ? 2 : 3}>
        {CAMINOS.filter((c) => c.a !== menos).map((c) => (
          <Link key={c.a} to={c.a} className={s.camino} data-onda>
            <FotoHd
              foto={`/fotos/${c.foto}`}
              foco={c.foco}
              ancho="(min-width: 860px) 50vw, 100vw"
            />
            <span>
              <b>{c.t}</b>
              <small>{c.x}</small>
            </span>
            <i>
              <ArrowRight size={20} aria-hidden="true" />
            </i>
          </Link>
        ))}
      </Carrusel>
    </section>
  );
}
