import { useCallback, useEffect, useRef, useState } from 'react';
import { VideoAmbiente } from './VideoAmbiente';
import styles from './BannerCarousel.module.css';

export interface BannerSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaText: string;
  gradient: string;
  imageUrl?: string;
  /** Video de fondo; `imageUrl` queda como portada. */
  videoUrl?: string;
  imageAlt?: string;
  onActivate?: () => void;
}

interface BannerCarouselProps {
  ariaLabel: string;
  slides: readonly BannerSlide[];
  autoAdvanceMs?: number;
}

/**
 * Carrusel accesible con scroll-snap nativo (`overscroll-behavior-x: contain`, controles previos/siguientes,
 * marcadores con affordance de tamaño activo y región de estado educada `aria-live`).
 */
export function BannerCarousel({ ariaLabel, slides, autoAdvanceMs = 6000 }: BannerCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [announcedIdx, setAnnouncedIdx] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);

  const scrollToSlide = useCallback(
    (nextIndex: number, announce = true) => {
      const track = trackRef.current;
      if (!track || slides.length === 0) return;
      const wrapped = ((nextIndex % slides.length) + slides.length) % slides.length;
      const width = track.clientWidth;
      if (width > 0) {
        track.scrollTo({ left: wrapped * width });
      }
      setActiveIdx(wrapped);
      if (announce) setAnnouncedIdx(wrapped);
    },
    [slides.length],
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track || slides.length === 0) return;
    let rafId = 0;
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;

    const readNearest = () => {
      const width = track.clientWidth;
      if (!width) return 0;
      return Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / width)));
    };

    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const nearest = readNearest();
        setActiveIdx(nearest);
      });
      if (!('onscrollend' in window)) {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          setAnnouncedIdx(readNearest());
        }, 120);
      }
    };

    const onScrollEnd = () => {
      const nearest = readNearest();
      setActiveIdx(nearest);
      setAnnouncedIdx(nearest);
    };

    track.addEventListener('scroll', onScroll, { passive: true });
    track.addEventListener('scrollend', onScrollEnd);
    return () => {
      track.removeEventListener('scroll', onScroll);
      track.removeEventListener('scrollend', onScrollEnd);
      if (rafId) cancelAnimationFrame(rafId);
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [slides.length]);

  useEffect(() => {
    if (paused || slides.length < 2 || autoAdvanceMs <= 0) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      scrollToSlide(activeIdx + 1, false);
    }, autoAdvanceMs);
    return () => window.clearInterval(timer);
  }, [activeIdx, autoAdvanceMs, paused, scrollToSlide, slides.length]);

  return (
    <section
      className={styles.carousel}
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.controlBtn}
          aria-label="Anuncio anterior"
          onClick={() => scrollToSlide(activeIdx - 1)}
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          className={styles.controlBtn}
          aria-label="Siguiente anuncio"
          onClick={() => scrollToSlide(activeIdx + 1)}
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      <div ref={trackRef} className={styles.track} tabIndex={0} role="group" aria-label="Anuncios">
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${idx + 1} de ${slides.length}`}
            className={`${styles.slide} ${slide.imageUrl ? styles.slideVisual : ''}`}
            style={{ background: slide.gradient, cursor: slide.onActivate ? 'pointer' : 'default' }}
            onClick={slide.onActivate}
          >
            {slide.imageUrl ? (
              <>
                {slide.videoUrl ? (
                  <VideoAmbiente
                    src={slide.videoUrl}
                    foto={slide.imageUrl}
                    className={styles.bgImg}
                  />
                ) : (
                  <img
                    src={slide.imageUrl}
                    alt={slide.imageAlt || slide.title}
                    loading="eager"
                    decoding="async"
                    className={styles.bgImg}
                  />
                )}
                <div className={styles.scrim} aria-hidden="true" />
              </>
            ) : null}
            <div className={styles.content}>
              <span className={styles.badge}>{slide.badge}</span>
              <h3 className={styles.title}>{slide.title}</h3>
              <p className={styles.subtitle}>{slide.subtitle}</p>
            </div>
            <span className={styles.meta}>
              {slide.ctaText}
              <svg
                aria-hidden="true"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </span>
          </div>
        ))}
      </div>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {announcedIdx !== null
          ? `Anuncio ${announcedIdx + 1} de ${slides.length}: ${slides[announcedIdx]?.title ?? ''}`
          : ''}
      </p>

      <nav className={styles.markers} aria-label="Elegir anuncio">
        {slides.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            className={styles.markerBtn}
            aria-label={`Ir a anuncio ${idx + 1}: ${slide.title}`}
            aria-current={activeIdx === idx ? 'true' : undefined}
            onClick={() => scrollToSlide(idx)}
          >
            <span className={styles.markerDot} />
          </button>
        ))}
      </nav>
    </section>
  );
}
