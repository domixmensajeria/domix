/** Video corto, sin sonido y en bucle. Con «reducir movimiento» se queda en la foto. */
export function VideoAmbiente({
  src,
  foto,
  className,
}: {
  src: string;
  foto: string;
  className?: string;
}) {
  const quieto =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return quieto ? (
    <img src={foto} alt="" className={className} />
  ) : (
    <video
      src={src}
      poster={foto}
      className={className}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}
