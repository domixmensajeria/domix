import { FotoHd } from '@domix/ui/sitio';
import { ArrowRight, Star } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router';
import { Carrusel } from './Carrusel';
import m from './Material.module.css';
import { deTema, TEMAS, type Articulo, type Tema } from '@domix/core/blog';
import { ir, llamado } from './lib';
import s from './screens/Landing.module.css';

const TECNOLOGIA = [
  { tono: 'mapa', t: 'Mapa en vivo', x: 'Cada entrega, paso a paso.' },
  { tono: 'pago', t: 'Pagos en línea', x: 'Tarjeta, Nequi, PSE y más.' },
  { tono: 'campana', t: 'Avisos al instante', x: 'Suena apenas pasa algo.' },
  { tono: 'soporte', t: 'Soporte de aquí', x: 'Chat, voz y llamada.' },
] as const;

/** Pieza 3D que se mueve solo mientras se ve; la foto queda si el celular ahorra datos. */
function Pieza({ cual }: { cual: string }) {
  const caja = useRef<HTMLSpanElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const [cerca, setCerca] = useState(false);
  const [viva, setViva] = useState(false);
  useEffect(() => {
    const red = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (red?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ojo = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setCerca(true);
          video.current?.play().catch(() => undefined);
        } else video.current?.pause();
      },
      { rootMargin: '120px' },
    );
    if (caja.current) ojo.observe(caja.current);
    return () => ojo.disconnect();
  }, []);
  return (
    <span ref={caja} className={m.pieza} data-viva={viva || undefined}>
      <img src={`/piezas/${cual}.webp`} alt="" width="420" height="420" loading="lazy" />
      {cerca ? (
        <video
          ref={video}
          src={`/piezas/${cual}.mp4`}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setViva(true)}
          onError={() => setViva(false)}
        />
      ) : null}
    </span>
  );
}

/** Lo que pone Domix además de clientes y trabajo. */
export function Tecnologia({ accion }: { accion: ReturnType<typeof llamado> }) {
  return (
    <section className={s.seccion} {...accion}>
      <h2>Nosotros ponemos la tecnología</h2>
      <ul className={m.pilares}>
        {TECNOLOGIA.map(({ tono, t, x }) => (
          <li key={t} data-pieza={tono}>
            <Pieza cual={tono} />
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
      {...llamado('Leer artículo', `/blog/${a.slug}`)}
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
    <section className={s.seccion} {...llamado('Ver el blog', tema ? `/blog/${tema}` : '/blog')}>
      <div className={s.titulado}>
        <h2>{titulo}</h2>
        <Link to={tema ? `/blog/${tema}` : '/blog'} data-onda>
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

/** Solo líneas y texto; la pregunta abierta se resalta con el color de su página. */
export function Preguntas({
  lista,
  tono,
}: {
  lista: ReadonlyArray<readonly [string, string]>;
  tono: Tema;
}) {
  return (
    <section
      className={`${s.seccion} ${s.preguntas}`}
      data-tono={tono}
      {...llamado('Hablar con soporte', ir('/soporte'))}
    >
      <h2>Antes de empezar</h2>
      <div className={m.preguntas}>
        {lista.map(([p, r], i) => (
          <details key={p} name="preguntas" open={i === 0}>
            <summary>
              <span>{p}</span>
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
    accion: 'Soy empresa',
    t: 'Tengo una empresa',
    x: 'Bodega, empaque y envíos',
  },
  {
    a: '/repartidores',
    foto: 'domi-moto',
    foco: '50% 24%',
    accion: 'Ganar con mi moto',
    t: 'Tengo una moto',
    x: 'Gana el 60% de cada entrega',
  },
  {
    a: '/conductores',
    foto: 'camioneta-via',
    foco: '50% 62%',
    accion: 'Ganar con mi carro',
    t: 'Tengo placa blanca',
    x: 'Gana el 90% de cada pasajero',
  },
] as const;
/** Cada persona escoge su camino. `menos` quita la página donde ya está. */
export function Caminos({ titulo, menos }: { titulo: string; menos?: string }) {
  return (
    <section
      className={s.seccion}
      id="caminos"
      {...(menos === '/empresas' || !menos
        ? llamado('Ganar con Domix', '/repartidores')
        : llamado('Soy empresa', '/empresas'))}
    >
      <h2>{titulo}</h2>
      <Carrusel nombre={titulo} cuadricula={menos ? 2 : 3}>
        {CAMINOS.filter((c) => c.a !== menos).map((c) => (
          <Link key={c.a} to={c.a} className={s.camino} data-onda {...llamado(c.accion, c.a)}>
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
