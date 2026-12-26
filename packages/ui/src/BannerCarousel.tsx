import { useEffect, useRef, useState } from 'react';
import styles from './BannerCarousel.module.css';
import { ArrowRight } from './iconos';
import { useTrasCarga, VideoAmbiente } from './VideoAmbiente';

export interface BannerSlide {
  id: string;
  title: string;
  /** Palabra corta del botón. */
  ctaText: string;
  imageUrl: string;
  /** Video de fondo; `imageUrl` queda como portada. */
  videoUrl?: string;
  /** Punto de la foto que siempre se ve. */
  foco?: string;
  onActivate: () => void;
}

/** Fotos a lo ancho con una frase y un botón. Se deslizan con el dedo y avanzan solas. */
export function BannerCarousel({
  ariaLabel,
  slides,
  autoAdvanceMs = 6500,
}: {
  ariaLabel: string;
  slides: readonly BannerSlide[];
  autoAdvanceMs?: number;
}) {
  const carril = useRef<HTMLDivElement | null>(null);
  const [actual, setActual] = useState(0);
  const listo = useTrasCarga();
  const [quieto, setQuieto] = useState(false);

  const ir = (n: number) => {
    const c = carril.current;
    if (c) c.scrollTo({ left: (n % slides.length) * c.clientWidth, behavior: 'smooth' });
  };
  useEffect(() => {
    if (quieto || slides.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setTimeout(() => {
      const c = carril.current;
      if (c && !document.hidden)
        c.scrollTo({ left: ((actual + 1) % slides.length) * c.clientWidth, behavior: 'smooth' });
    }, autoAdvanceMs);
    return () => window.clearTimeout(t);
  }, [actual, quieto, slides.length, autoAdvanceMs]);

  return (
    <section
      className={styles.banner}
      aria-roledescription="carrusel"
      aria-label={ariaLabel}
      onPointerDown={() => setQuieto(true)}
      onPointerUp={() => setQuieto(false)}
      onPointerCancel={() => setQuieto(false)}
      onMouseEnter={() => setQuieto(true)}
      onMouseLeave={() => setQuieto(false)}
    >
      <div
        ref={carril}
        className={styles.carril}
        onScroll={(e) =>
          setActual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
        }
      >
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={styles.foto}
            data-actual={i === actual || undefined}
            onClick={s.onActivate}
          >
            {s.videoUrl && i === actual ? (
              <VideoAmbiente
                src={s.videoUrl}
                foto={s.imageUrl}
                foco={s.foco}
                className={styles.fondo}
              />
            ) : (
              <img
                src={s.imageUrl}
                alt=""
                className={styles.fondo}
                decoding="async"
                loading={i === 0 || listo ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'low'}
                style={{ objectPosition: s.foco }}
              />
            )}
            <b>{s.title}</b>
            <span>
              {s.ctaText} <ArrowRight />
            </span>
          </button>
        ))}
      </div>
      <div className={styles.puntos}>
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={s.title}
            aria-current={i === actual || undefined}
            onClick={() => ir(i)}
          />
        ))}
      </div>
    </section>
  );
}
