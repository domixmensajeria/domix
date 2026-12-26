import { ChevronLeft, ChevronRight, Hand } from 'lucide-react';
import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import m from './Material.module.css';

const CLAVE = 'domix_deslizo';
const yaSabe = () => {
  try {
    return sessionStorage.getItem(CLAVE) === '1';
  } catch {
    return true;
  }
};

/**
 * Carrusel de Material: en el celular se desliza y la tarjeta siguiente asoma; la primera vez se
 * mece sola y una mano muestra el gesto. En pantalla grande, `cuadricula` lo abre en columnas.
 */
export function Carrusel({
  nombre,
  cuadricula,
  grande,
  alto,
  children,
}: {
  nombre: string;
  /** Columnas en pantalla grande. Sin esto sigue siendo carrusel, con flechas. */
  cuadricula?: 2 | 3 | 4;
  /** Tarjetas altas, casi a pantalla completa. */
  grande?: boolean;
  /** Tarjetas altas que se anuncian siempre: la guía sale aunque ya se haya deslizado otro. */
  alto?: boolean;
  children: ReactNode;
}) {
  const lista = useRef<HTMLUListElement | null>(null);
  const [aqui, setAqui] = useState(0);
  const [cabe, setCabe] = useState(true);
  const [guia, setGuia] = useState(false);
  const [movido, setMovido] = useState(false);
  const total = Children.count(children);

  useEffect(() => {
    const ul = lista.current;
    if (!ul) return;
    let cuadro = 0;
    let tope = 0;
    const medir = () => {
      cuadro = 0;
      setCabe(ul.scrollWidth <= ul.clientWidth + 4);
      const centro = ul.getBoundingClientRect().left + ul.clientWidth / 2;
      let mejor = 0;
      let cerca = Infinity;
      [...ul.children].forEach((li, i) => {
        const r = li.getBoundingClientRect();
        const d = Math.abs(r.left + r.width / 2 - centro);
        if (d < cerca) [cerca, mejor] = [d, i];
      });
      // En los extremos manda el borde: la última tarjeta nunca llega al centro.
      if (ul.scrollLeft < 8) mejor = 0;
      else if (ul.scrollLeft > ul.scrollWidth - ul.clientWidth - 8) mejor = ul.children.length - 1;
      setAqui(mejor);
    };
    const pedir = () => (cuadro ||= requestAnimationFrame(medir));
    const alDeslizar = () => {
      pedir();
      if (ul.scrollLeft < 24) return;
      setGuia(false);
      setMovido(true);
      try {
        sessionStorage.setItem(CLAVE, '1');
      } catch {
        /* se vuelve a mostrar */
      }
    };
    // El aviso sale cuando el carrusel ya está a la vista, nunca antes ni dos veces.
    const ojo = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting || ul.scrollWidth <= ul.clientWidth + 4 || (!alto && yaSabe()))
          return;
        ojo.disconnect();
        setGuia(true);
        tope = window.setTimeout(() => setGuia(false), 6400);
      },
      { threshold: 0.55 },
    );
    ojo.observe(ul);
    const ro = new ResizeObserver(pedir);
    ro.observe(ul);
    ul.addEventListener('scroll', alDeslizar, { passive: true });
    pedir();
    return () => {
      ojo.disconnect();
      ro.disconnect();
      ul.removeEventListener('scroll', alDeslizar);
      cancelAnimationFrame(cuadro);
      clearTimeout(tope);
    };
  }, [total, alto]);

  const ir = (i: number) =>
    lista.current?.children[Math.max(0, Math.min(total - 1, i))]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });

  return (
    <div
      className={m.carrusel}
      data-columnas={cuadricula}
      data-grande={grande || undefined}
      data-alto={alto || undefined}
      data-guia={guia || undefined}
    >
      <ul ref={lista} aria-label={nombre} tabIndex={cabe ? undefined : 0}>
        {Children.map(children, (c, i) => (
          <li data-aqui={(!cabe && i === aqui) || undefined}>{c}</li>
        ))}
      </ul>
      {guia ? (
        <div className={m.guia} aria-hidden="true">
          <i>
            <Hand size={24} strokeWidth={1.8} />
          </i>
          Desliza
        </div>
      ) : null}
      {cabe ? null : (
        <div className={m.mando}>
          <button
            type="button"
            data-onda
            aria-label="Anterior"
            disabled={!aqui}
            onClick={() => ir(aqui - 1)}
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          <span aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <i key={i} data-on={i === aqui || undefined} />
            ))}
          </span>
          {movido ? null : (
            <em aria-hidden="true">
              <ChevronRight size={18} />
              <ChevronRight size={18} />
              <ChevronRight size={18} />
            </em>
          )}
          <button
            type="button"
            data-onda
            aria-label="Siguiente"
            disabled={aqui === total - 1}
            onClick={() => ir(aqui + 1)}
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
