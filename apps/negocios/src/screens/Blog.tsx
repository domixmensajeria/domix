import { BotonWhatsApp, FotoHd } from '@domix/ui/sitio';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Building2,
  Check,
  Clock3,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { appUrl } from '@domix/core/links';
import { ARTICULOS, deTema, TEMAS, type Articulo, type Tema } from '@domix/core/blog';
import { Carrusel } from '../Carrusel';
import { Barra, ir, Pie, SITIO, Tope } from '../lib';
import m from '../Material.module.css';
import { BlogDe, TarjetaBlog, useAbrirNota } from '../secciones';
import s from './Landing.module.css';

const barra = (texto: string, href: string) => (
  <Barra
    enlaces={[
      { a: '/empresas', n: 'Empresas', I: Building2 },
      { a: '/repartidores', n: 'Repartidores', I: Bike },
    ]}
    accion={{ texto, href, I: ArrowRight }}
  />
);

const destino = (a: Articulo) =>
  a.accion.ruta.startsWith('cliente:') ? ir(a.accion.ruta.slice(8)) : a.accion.ruta;

/** El botón del menú acompaña el tema que se está leyendo. */
const LLAMADO: Record<Tema | 'todo', [string, string]> = {
  todo: ['Elegir mi camino', '/#caminos'],
  clientes: ['Pedir ahora', ir('/servicios')],
  empresas: ['Crear mi cuenta', appUrl('operadores', '/registro/empresa')],
  repartidores: ['Registrar mi moto', appUrl('operadores', '/registro?tipo=moto')],
  conductores: ['Registrar mi carro', appUrl('operadores', '/registro?tipo=placa_blanca')],
};

const TITULO: Record<Tema | 'todo', [string, string]> = {
  todo: ['Ideas para', 'moverte mejor'],
  clientes: ['Pide y viaja', 'sin afanes'],
  empresas: ['Vende y envía', 'mejor'],
  repartidores: ['Rinde más', 'en la moto'],
  conductores: ['Llena tu carro', 'a Cali'],
};
const plano = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
/** Busca en el título, el resumen y los subtítulos. */
const contiene = (a: Articulo, q: string) => {
  const donde = plano(
    [a.titulo, a.resumen, TEMAS[a.tema].nombre, ...a.bloques.map((b) => b.h)].join(' '),
  );
  return plano(q)
    .split(/\s+/)
    .every((x) => donde.includes(x));
};
/** Uno de cada tema por vuelta: la primera pantalla nunca es de un solo público. */
const MEZCLA = (() => {
  const temas = (Object.keys(TEMAS) as Tema[]).map(deTema);
  return [0, 1, 2, 3, 4, 5].flatMap((i) => temas.flatMap((t) => t[i] ?? []));
})();

/** Cada tamaño arma solo lo suyo: el celular no baja las fotos del diseño ancho. */
const ANCHO = '(min-width: 861px)';
const usePantallaAncha = () =>
  useSyncExternalStore(
    (f) => {
      const m = matchMedia(ANCHO);
      m.addEventListener('change', f);
      return () => m.removeEventListener('change', f);
    },
    () => matchMedia(ANCHO).matches,
  );

function Portada({ a }: { a: Articulo }) {
  const abrir = useAbrirNota(a.slug);
  return (
    <Link to={`/blog/${a.slug}`} className={m.portada} data-tono={a.tema} data-onda onClick={abrir}>
      <span>
        <FotoHd foto={`/fotos/${a.foto}`} foco={a.foco} primera />
      </span>
      <em>{TEMAS[a.tema].nombre}</em>
      <b>{a.titulo}</b>
      <p>{a.resumen}</p>
    </Link>
  );
}

export function Blog() {
  const [q] = useSearchParams();
  const { slug } = useParams();
  const navegar = useNavigate();
  const [busca, setBusca] = useState('');
  // Los correos viejos usan ?tema=; la dirección oficial es /blog/<tema>.
  const t = slug ?? q.get('tema');
  const tema = t && t in TEMAS ? (t as Tema) : null;
  const base = tema ? deTema(tema) : MEZCLA;
  const lista = busca.trim() ? base.filter((a) => contiene(a, busca.trim())) : base;
  const [antes, resaltado] = TITULO[tema ?? 'todo'];
  const ancha = usePantallaAncha();
  const destacar = !busca.trim() && lista.length > 3;
  return (
    <div className={s.web} id="inicio" data-tono={tema ?? undefined}>
      <Tope />
      <div role="main" className={m.blog}>
        <h1>
          {antes} <span className={m.resalta}>{resaltado}</span>
        </h1>
        <div className={m.filtro}>
          <label className={m.busca}>
            <Search size={21} aria-hidden="true" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar"
              aria-label="Buscar en el blog"
              enterKeyHint="search"
            />
            {busca ? (
              <button type="button" aria-label="Borrar" onClick={() => setBusca('')}>
                <X size={19} aria-hidden="true" />
              </button>
            ) : null}
          </label>
          <div className={m.fichas} role="group" aria-label="Tema">
            {([null, ...Object.keys(TEMAS)] as Array<Tema | null>).map((k) => (
              <button
                key={k ?? 'todo'}
                type="button"
                data-onda
                data-tono={k ?? undefined}
                aria-pressed={tema === k}
                ref={
                  tema === k
                    ? (e) => {
                        // El tema elegido siempre queda a la vista en la fila.
                        const f = e?.parentElement;
                        if (f) f.scrollLeft = e.offsetLeft - (f.clientWidth - e.offsetWidth) / 2;
                      }
                    : undefined
                }
                onClick={() => navegar(k ? `/blog/${k}` : '/blog', { replace: true })}
              >
                {tema === k ? <Check size={18} strokeWidth={2.6} aria-hidden="true" /> : null}
                {k ? TEMAS[k].nombre : 'Todo'}
              </button>
            ))}
          </div>
        </div>

        {lista.length ? (
          <>
            {ancha && destacar ? <Portada a={lista[0]!} /> : null}
            <Carrusel
              key={`${tema}${busca}${ancha}`}
              nombre="Artículos"
              {...(ancha ? { cuadricula: 3 as const } : { grande: true })}
            >
              {(ancha && destacar ? lista.slice(1) : lista).map((a) => (
                <TarjetaBlog key={a.slug} a={a} />
              ))}
            </Carrusel>
          </>
        ) : (
          <p className={m.nada} role="status">
            No encontramos nada con esa palabra. Prueba con otra.
          </p>
        )}
      </div>
      <Pie desde={`${SITIO}/blog`} />
      {barra(...LLAMADO[tema ?? 'todo'])}
      <BotonWhatsApp desde={`${SITIO}/blog`} />
    </div>
  );
}

/** `/blog/repartidores` es un tema; lo demás, un artículo. */
export function Nota() {
  const { slug = '' } = useParams();
  return slug in TEMAS ? <Blog /> : <Lectura slug={slug} />;
}

function Lectura({ slug }: { slug: string }) {
  const [copiado, setCopiado] = useState(false);
  const a = ARTICULOS.find((x) => x.slug === slug);
  if (!a) return <Navigate to="/blog" replace />;
  const compartir = async () => {
    const url = `https://${SITIO}/blog/${a.slug}`;
    if (navigator.share)
      return void navigator.share({ title: a.titulo, url }).catch(() => undefined);
    await navigator.clipboard?.writeText(url).then(
      () => {
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2200);
      },
      () => undefined,
    );
  };
  return (
    <div className={s.web} id="inicio" data-tono={a.tema}>
      <div className={m.avance} aria-hidden="true" />
      <Tope />
      <article role="main" className={m.articulo}>
        <header>
          <FotoHd key={a.slug} foto={`/fotos/${a.foto}`} foco={a.foco} alt={a.titulo} primera />
          <div>
            <div className={m.datos}>
              <Link to={`/blog/${a.tema}`} data-onda>
                <ArrowLeft size={17} aria-hidden="true" /> {TEMAS[a.tema].nombre}
              </Link>
              <span>
                <Clock3 size={16} aria-hidden="true" /> {a.minutos} min
              </span>
              <button type="button" data-onda onClick={() => void compartir()}>
                <Share2 size={16} aria-hidden="true" /> {copiado ? 'Enlace copiado' : 'Compartir'}
              </button>
            </div>
            <h1>{a.titulo}</h1>
          </div>
        </header>
        <div className={m.cuerpo}>
          <p>{a.resumen}</p>
          {a.bloques.map((b, i) => (
            <section key={b.h}>
              <h2>
                <i aria-hidden="true">{i + 1}</i>
                {b.h}
              </h2>
              {b.p?.map((x) => (
                <p key={x}>{x}</p>
              ))}
              {b.li ? (
                <ul>
                  {b.li.map((x) => (
                    <li key={x}>
                      <Check size={20} strokeWidth={2.4} aria-hidden="true" />
                      <span>{x}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
      </article>
      <BlogDe
        tema={a.tema}
        lista={[...deTema(a.tema), ...ARTICULOS.filter((x) => x.tema !== a.tema)].filter(
          (x) => x !== a,
        )}
      />
      <div className={s.cierre} />
      <Pie desde={`${SITIO}/blog/${a.slug}`} />
      {barra(a.accion.texto, destino(a))}
      <BotonWhatsApp desde={`${SITIO}/blog, leí «${a.titulo}»`} />
    </div>
  );
}
