import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Carro } from './Carro';
import styles from './Onboarding.module.css';
import { trackDomixEvent } from './telemetry';

export interface PaginaOnboarding {
  /** Foto vertical a pantalla completa. */
  foto?: string;
  /** Punto de la foto que nunca se recorta en pantallas anchas. */
  foco?: string;
  /** En lugar de foto: una pieza viva, montada solo mientras se ve. */
  escena?: () => ReactNode;
  dato?: string;
  titulo: string;
  texto: string;
}

/** El carro se elige solo, para mostrar cómo funciona. */
export function CarroDemo({ reservando = false }: { reservando?: boolean }) {
  const [i, setI] = useState(-1);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => n + 1), reservando ? 1100 : 1500);
    return () => window.clearInterval(t);
  }, [reservando]);
  const orden = [1, 3, 4, 2];
  return reservando ? (
    <Carro total={4} encendidos={orden.slice(0, (i + 1) % 6)} />
  ) : (
    <Carro total={4} elegido={i < 0 ? null : orden[i % 4]!} />
  );
}

/** Explica un servicio en pocas pantallas a foto completa. */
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
  const carril = useRef<HTMLDivElement | null>(null);
  const [actual, setActual] = useState(0);
  const ultima = actual === paginas.length - 1;

  useEffect(() => {
    trackDomixEvent({ eventName: 'OnboardingStart', metadata: { service: id } });
  }, [id]);

  const terminar = (saltado: boolean) => {
    trackDomixEvent({
      eventName: saltado ? 'OnboardingSkip' : 'OnboardingComplete',
      metadata: { service: id, page: actual + 1 },
    });
    cerrar();
  };
  const ir = (n: number) =>
    carril.current?.scrollTo({ left: n * carril.current.clientWidth, behavior: 'smooth' });

  return (
    <div className={styles.capa} role="dialog" aria-modal="true" aria-label="Cómo funciona">
      <div
        ref={carril}
        className={styles.carril}
        onScroll={(e) =>
          setActual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
        }
      >
        {paginas.map((p, i) => (
          <section
            key={p.titulo}
            className={styles.pagina}
            data-activa={i === actual}
            aria-hidden={i !== actual}
          >
            {p.escena ? (
              <div className={styles.carro}>{i === actual ? p.escena() : null}</div>
            ) : (
              <img
                src={p.foto}
                alt=""
                loading={i < 2 ? 'eager' : 'lazy'}
                className={styles.foto}
                style={{ objectPosition: p.foco }}
              />
            )}
            <div className={styles.velo} data-claro={Boolean(p.escena) || undefined} />
            <div className={styles.texto}>
              {p.dato ? <span>{p.dato}</span> : null}
              <h2>{p.titulo}</h2>
              <p>{p.texto}</p>
            </div>
          </section>
        ))}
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
              data-on={i <= actual}
              onClick={() => ir(i)}
            />
          ))}
        </div>
        <button type="button" className={styles.saltar} onClick={() => terminar(true)}>
          Saltar
        </button>
      </div>
      <button
        type="button"
        className={styles.seguir}
        data-final={ultima}
        onClick={() => (ultima ? terminar(false) : ir(actual + 1))}
      >
        {ultima ? accion : 'Siguiente'}
      </button>
    </div>
  );
}
