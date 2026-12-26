import { BotonWhatsApp, FotoHd } from '@domix/ui/sitio';
import { ArrowLeft, ArrowRight, Bike, Building2 } from 'lucide-react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { ARTICULOS, deTema, TEMAS, type Articulo, type Tema } from '@domix/core/blog';
import { Barra, ir, Pie, SITIO, Tope } from '../lib';
import { BlogDe, TarjetaBlog } from '../secciones';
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

export function Blog() {
  const [q, setQ] = useSearchParams();
  const t = q.get('tema');
  const tema = t && t in TEMAS ? (t as Tema) : null;
  const lista = tema ? deTema(tema) : ARTICULOS;
  const [primera, ...resto] = lista;
  return (
    <div className={s.web} id="inicio">
      <Tope />
      <div role="main" className={`${s.seccion} ${s.blog}`}>
        <h1>{tema ? TEMAS[tema].titulo : 'Vender, repartir y viajar mejor'}</h1>
        <div className={s.fichas} role="group" aria-label="Tema">
          {([null, 'clientes', 'empresas', 'repartidores', 'conductores'] as const).map((k) => (
            <button
              key={k ?? 'todo'}
              type="button"
              aria-pressed={tema === k}
              onClick={() => setQ(k ? { tema: k } : {}, { replace: true })}
            >
              {k ? TEMAS[k].nombre : 'Todo'}
            </button>
          ))}
        </div>
        <Link to={`/blog/${primera!.slug}`} className={s.destacada} key={primera!.slug}>
          <FotoHd foto={`/fotos/${primera!.foto}`} foco={primera!.foco} ancho="100vw" primera />
          <span>
            <small>
              {TEMAS[primera!.tema].nombre}, {primera!.minutos} min
            </small>
            <b>{primera!.titulo}</b>
            <p>{primera!.resumen}</p>
          </span>
        </Link>
        <div className={s.notas}>
          {resto.map((a) => (
            <TarjetaBlog key={a.slug} a={a} />
          ))}
        </div>
      </div>
      <Pie desde={`${SITIO}/blog`} />
      {barra('Elegir mi camino', '/#caminos')}
      <BotonWhatsApp desde={`${SITIO}/blog`} />
    </div>
  );
}

export function Nota() {
  const { slug } = useParams();
  const a = ARTICULOS.find((x) => x.slug === slug);
  if (!a) return <Navigate to="/blog" replace />;
  return (
    <div className={s.web} id="inicio">
      <Tope />
      <article role="main" className={s.articulo}>
        <header>
          <FotoHd key={a.slug} foto={`/fotos/${a.foto}`} foco={a.foco} primera />
          <div>
            <Link to={`/blog?tema=${a.tema}`}>
              <ArrowLeft size={17} aria-hidden="true" /> {TEMAS[a.tema].nombre}
            </Link>
            <h1>{a.titulo}</h1>
            <p>
              {a.resumen} Se lee en {a.minutos} minutos.
            </p>
          </div>
        </header>
        <div>
          {a.bloques.map((b) => (
            <section key={b.h}>
              <h2>{b.h}</h2>
              {b.p?.map((x) => (
                <p key={x}>{x}</p>
              ))}
              {b.li ? (
                <ul>
                  {b.li.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
          <a href={destino(a)} className={s.principal}>
            {a.accion.texto} <ArrowRight size={18} aria-hidden="true" />
          </a>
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
