import { useEffect, useRef, useState } from 'react';

let cargada = false;
/** Avisa cuando la página ya terminó de abrir: lo pesado espera a este momento. */
export function useTrasCarga(): boolean {
  const [listo, setListo] = useState(() => cargada && document.readyState === 'complete');
  useEffect(() => {
    if (listo) return;
    let t = 0;
    const abrir = () => {
      t = window.setTimeout(() => {
        cargada = true;
        setListo(true);
      }, 600);
    };
    if (document.readyState === 'complete') abrir();
    else window.addEventListener('load', abrir, { once: true });
    return () => {
      window.removeEventListener('load', abrir);
      window.clearTimeout(t);
    };
  }, [listo]);
  return listo;
}

const prefiereFoto = () => {
  if (typeof window === 'undefined') return false;
  const red = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(red?.saveData);
};

/**
 * Video corto, sin sonido y en bucle. La foto se ve desde el primer instante y se queda si el
 * video no carga, si el celular ahorra datos o si la persona pidió menos movimiento.
 */
export function VideoAmbiente({
  src,
  foto,
  foco,
  className,
}: {
  src: string;
  foto: string;
  /** Punto que siempre se ve al recortar. */
  foco?: string;
  className?: string;
}) {
  const [soloFoto, setSoloFoto] = useState(prefiereFoto);
  const listo = useTrasCarga();
  const video = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    // Con batería baja algunos celulares no dejan arrancar el video: queda la foto.
    video.current?.play()?.catch((e: unknown) => {
      if (e instanceof DOMException && e.name === 'NotAllowedError') setSoloFoto(true);
    });
  }, [listo]);
  return soloFoto || !listo ? (
    <img
      src={foto}
      alt=""
      className={className}
      style={{ objectPosition: foco }}
      fetchPriority="high"
    />
  ) : (
    <video
      ref={video}
      src={src}
      poster={foto}
      style={{ objectPosition: foco }}
      className={className}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden="true"
      tabIndex={-1}
      onError={() => setSoloFoto(true)}
    />
  );
}
