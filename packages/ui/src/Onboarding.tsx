import { ArrowRight } from './iconos';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Cabina } from './Cabina';
import styles from './Onboarding.module.css';
import { sonar } from './sonidos';
import { trackDomixEvent } from './telemetry';

export interface PaginaOnboarding {
  /** Foto vertical: ocupa la parte de arriba y se funde con el color de la página. */
  foto?: string;
  /** Punto de la foto que nunca se recorta. */
  foco?: string;
  /** En lugar de foto: una pieza viva, montada solo mientras se ve. */
  escena?: () => ReactNode;
  dato?: string;
  titulo: string;
  texto: string;
}

/** El carro se elige solo, para mostrar cómo funciona. */
export function CabinaDemo({ reservando = false }: { reservando?: boolean }) {
  const [i, setI] = useState(-1);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => n + 1), reservando ? 1100 : 1500);
    return () => window.clearInterval(t);
  }, [reservando]);
  const orden = [1, 3, 4, 2];
  return reservando ? (
    <Cabina total={4} encendidos={orden.slice(0, (i + 1) % 6)} />
  ) : (
    <Cabina total={4} elegido={i < 0 ? null : orden[i % 4]!} />
  );
}

/** Un tono suave por página. */
const TONOS = ['#f7f7f5', '#e6f0da', '#f1efe9', '#ecece8', '#f3eeea'];
const DURA = 5600;

/** Historias a pantalla completa: avanzan solas, se detienen al mantener el dedo. */
export function Onboarding({
  id,
  paginas,
  accion,
  cerrar,
}: {
  id: string;
  paginas: PaginaOnboarding[];
  accion: string;
  cerrar: () => void;
}) {
  const [actual, setActual] = useState(0);
  const [quieto, setQuieto] = useState(false);
  /** La foto que se ve baja sola; la siguiente se pide después. */
  const [primera, setPrimera] = useState(!paginas[0]?.foto);
  const toque = useRef<{ x: number; t: number } | null>(null);
  const caja = useRef<HTMLDivElement | null>(null);
  const ultima = actual === paginas.length - 1;

  useEffect(() => {
    trackDomixEvent({ eventName: 'OnboardingStart', metadata: { service: id } });
    caja.current?.focus();
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = antes;
    };
  }, [id, paginas]);

  const terminar = (saltado: boolean) => {
    trackDomixEvent({
      eventName: saltado ? 'OnboardingSkip' : 'OnboardingComplete',
      metadata: { service: id, page: actual + 1 },
    });
    cerrar();
  };
  const ir = (n: number) => setActual(Math.max(0, Math.min(paginas.length - 1, n)));
  const seguir = () => {
    sonar('toque');
    if (ultima) terminar(false);
    else ir(actual + 1);
  };

  const soltar = (x: number) => {
    const t = toque.current;
    toque.current = null;
    setQuieto(false);
    if (!t) return;
    const dx = x - t.x;
    if (Math.abs(dx) > 44) return ir(actual + (dx < 0 ? 1 : -1));
    // Mantener el dedo solo pausa; un toque corto pasa de página.
    if (Math.abs(dx) < 10 && Date.now() - t.t < 260)
      ir(actual + (x < window.innerWidth * 0.3 ? -1 : 1));
  };

  return (
    <div
      ref={caja}
      className={styles.capa}
      style={{ '--tono': TONOS[actual % TONOS.length] } as CSSProperties}
      role="dialog"
      aria-modal="true"
      aria-label="Cómo funciona"
      tabIndex={-1}
      data-quieto={quieto || undefined}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') ir(actual + 1);
        else if (e.key === 'ArrowLeft') ir(actual - 1);
        else if (e.key === 'Escape') terminar(true);
      }}
    >
      <div
        className={styles.fotos}
        onPointerDown={(e) => {
          toque.current = { x: e.clientX, t: Date.now() };
          setQuieto(true);
        }}
        onPointerUp={(e) => soltar(e.clientX)}
        onPointerCancel={() => {
          toque.current = null;
          setQuieto(false);
        }}
      >
        {paginas.map((p, i) =>
          i > actual + 1 || (i > actual && !primera) ? null : p.escena ? (
            <div key={p.titulo} className={styles.escena} data-activa={i === actual || undefined}>
              {i === actual ? p.escena() : null}
            </div>
          ) : (
            <img
              key={p.titulo}
              src={p.foto}
              alt=""
              fetchPriority={i === 0 ? 'high' : 'auto'}
              onLoad={() => setPrimera(true)}
              draggable={false}
              data-activa={i === actual || undefined}
              style={{ objectPosition: p.foco }}
            />
          ),
        )}
      </div>

      <div className={styles.tope}>
        <div
          className={styles.avance}
          role="group"
          aria-label={`Página ${actual + 1} de ${paginas.length}`}
        >
          {paginas.map((p, i) => (
            <button
              key={p.titulo}
              type="button"
              aria-label={`Ir a la página ${i + 1}`}
              data-estado={i < actual ? 'vista' : i === actual ? 'ahora' : undefined}
              onClick={() => ir(i)}
            >
              <i
                key={i === actual ? `a${actual}` : 'q'}
                style={{ animationDuration: `${DURA}ms` }}
                onAnimationEnd={() => (ultima ? undefined : ir(actual + 1))}
              />
            </button>
          ))}
        </div>
      </div>

      <div className={styles.texto} key={actual} aria-live="polite">
        {paginas[actual]!.dato ? <span>{paginas[actual]!.dato}</span> : null}
        <h2>{paginas[actual]!.titulo}</h2>
        <p>{paginas[actual]!.texto}</p>
      </div>
      <div className={styles.pie}>
        <button type="button" className={styles.saltar} onClick={() => terminar(true)}>
          Saltar
        </button>
        <button type="button" className={styles.seguir} data-final={ultima} onClick={seguir}>
          {ultima ? accion : 'Siguiente'}
          <ArrowRight />
        </button>
      </div>
    </div>
  );
}
