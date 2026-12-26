import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Ajustes } from './Ajustes';
import styles from './Asistente.module.css';
import { BarraFlotante, type AccionBarra } from './BarraFlotante';

/**
 * Una pregunta por pantalla. En celular el botón va en la barra de abajo; en computador el paso queda
 * a la derecha y a la izquierda se ve lo que ya se decidió.
 */
export function Asistente({
  titulo,
  ayuda,
  paso,
  total,
  onVolver,
  accion,
  resumen,
  lado,
  fotos,
  foto = paso,
  children,
}: {
  titulo: string;
  ayuda?: string;
  /** Desde 1. */
  paso: number;
  total: number;
  onVolver: () => void;
  accion: AccionBarra;
  resumen: { titulo: string; texto?: string };
  lado: ReactNode;
  /** Una por paso: en celular salen arriba; en computador, con `FotoPaso` dentro de `lado`. */
  fotos?: readonly Foto[];
  /** Cuál va, si no es la del número del paso. */
  foto?: number;
  children: ReactNode;
}) {
  const cuerpo = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    // En computador se escribe de una vez; en celular abrir el teclado solo taparía la pregunta.
    if (window.matchMedia('(pointer: fine)').matches)
      cuerpo.current
        ?.querySelector<HTMLElement>('input:not([type=checkbox]):not([type=range]),textarea')
        ?.focus({ preventScroll: true });
  }, [paso]);
  return (
    <div className={styles.pantalla}>
      <aside className={styles.lado}>{lado}</aside>
      <form
        className={styles.paso}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!accion.disabled) accion.onClick();
        }}
      >
        <header>
          <button type="button" aria-label="Volver" onClick={onVolver}>
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
          <ol aria-label={`Paso ${paso} de ${total}`}>
            {Array.from({ length: total }, (_, i) => (
              <li
                key={i}
                data-hecho={i + 1 < paso || undefined}
                data-ahora={i + 1 === paso || undefined}
              />
            ))}
          </ol>
          <Ajustes movil />
        </header>
        {fotos ? (
          <div className={styles.tira} aria-hidden="true">
            <FotoPaso fotos={fotos} paso={foto} />
          </div>
        ) : null}
        <div className={styles.cuerpo} key={paso} ref={cuerpo}>
          <h1>{titulo}</h1>
          {ayuda ? <p className={styles.ayuda}>{ayuda}</p> : null}
          {children}
          <button type="submit" className={styles.seguir} disabled={accion.disabled}>
            {accion.texto}
          </button>
        </div>
      </form>
      <BarraFlotante accion={accion} resumen={resumen} />
    </div>
  );
}

export type Foto = readonly [nombre: string, foco?: string];
/** La foto acompaña la pregunta: al cambiar de paso, una se funde con la otra. */
export function FotoPaso({ fotos, paso }: { fotos: readonly Foto[]; paso: number }) {
  return fotos.map(([n, foco], i) => (
    <img
      key={n}
      src={`/intro/${n}.webp`}
      srcSet={`/intro/${n}.webp 731w, /intro/hd/${n}.webp 1080w`}
      sizes="(min-width: 768px) 50vw, 100vw"
      alt=""
      data-on={i === Math.min(paso, fotos.length) - 1 || undefined}
      loading={i <= paso ? 'eager' : 'lazy'}
      style={{ objectPosition: foco }}
    />
  ));
}

/** Dos o tres respuestas cortas, una al lado de otra. */
export function Opciones<T extends string>({
  etiqueta,
  opciones,
  valor,
  onElegir,
}: {
  etiqueta: string;
  opciones: ReadonlyArray<{ id: T; nombre: string; nota?: string }>;
  valor: T | null;
  onElegir: (id: T) => void;
}) {
  return (
    <div className={styles.opciones} role="group" aria-label={etiqueta}>
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={valor === o.id}
          onClick={() => onElegir(o.id)}
        >
          <b>{o.nombre}</b>
          {o.nota ? <small>{o.nota}</small> : null}
        </button>
      ))}
    </div>
  );
}

export { styles as estilosAsistente };
