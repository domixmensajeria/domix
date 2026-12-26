import { FotoHd } from '@domix/ui/sitio';
import { ArrowRight, BellRing, Headset, MapPinned, Plus, Star, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { deTema, TEMAS, type Articulo, type Tema } from '@domix/core/blog';
import s from './screens/Landing.module.css';

const TECNOLOGIA = [
  { I: MapPinned, t: 'Mapa en vivo', x: 'Cada entrega y cada viaje, paso a paso.' },
  { I: Wallet, t: 'Pagos en línea', x: 'Tarjeta, Nequi, PSE, Bancolombia y DaviPlata.' },
  { I: BellRing, t: 'Avisos al instante', x: 'Suena el celular apenas pasa algo.' },
  { I: Headset, t: 'Soporte de aquí', x: 'Chat, voz y llamada con gente de Buenaventura.' },
] as const;

/** Lo que pone Domix además de clientes y trabajo. */
export function Tecnologia({ texto }: { texto: string }) {
  return (
    <section className={`${s.seccion} ${s.tecnologia}`}>
      <h2>Nosotros ponemos la tecnología</h2>
      <p>{texto}</p>
      <ul>
        {TECNOLOGIA.map(({ I, t, x }) => (
          <li key={t}>
            <I size={26} strokeWidth={1.7} aria-hidden="true" />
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

export function TarjetaBlog({ a }: { a: Articulo }) {
  return (
    <Link to={`/blog/${a.slug}`} className={s.nota}>
      <span>
        <FotoHd foto={`/fotos/${a.foto}`} foco={a.foco} ancho="(min-width: 860px) 33vw, 100vw" />
      </span>
      <small>
        {TEMAS[a.tema].nombre}, {a.minutos} min
      </small>
      <b>{a.titulo}</b>
      <p>{a.resumen}</p>
    </Link>
  );
}

/** Tres notas del tema de cada página. */
export function BlogDe({ tema, lista }: { tema?: Tema; lista?: readonly Articulo[] }) {
  return (
    <section className={s.seccion}>
      <div className={s.titulado}>
        <h2>{tema ? TEMAS[tema].titulo : 'Del blog'}</h2>
        <Link to={tema ? `/blog?tema=${tema}` : '/blog'}>
          Ver el blog <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className={s.notas}>
        {(lista ?? deTema(tema!)).slice(0, 3).map((a) => (
          <TarjetaBlog key={a.slug} a={a} />
        ))}
      </div>
    </section>
  );
}

export function Preguntas({ lista }: { lista: ReadonlyArray<readonly [string, string]> }) {
  return (
    <section className={`${s.seccion} ${s.preguntas}`}>
      <h2>Antes de empezar</h2>
      <div>
        {lista.map(([p, r]) => (
          <details key={p}>
            <summary>
              {p} <Plus size={20} aria-hidden="true" />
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
      <div className={s.caminos}>
        {CAMINOS.filter((c) => c.a !== menos).map((c) => (
          <Link key={c.a} to={c.a}>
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
      </div>
    </section>
  );
}
