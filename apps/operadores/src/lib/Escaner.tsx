import { useEffect, useRef, useState } from 'react';

interface Detector {
  detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
type CtorDetector = new (o: { formats: string[] }) => Detector;

export const puedeEscanear = () =>
  'BarcodeDetector' in window && Boolean(navigator.mediaDevices?.getUserMedia);

/** Lee el QR o las barras del pase con la cámara trasera. */
export function Escaner({
  onCodigo,
  cerrar,
}: {
  onCodigo: (codigo: string) => void;
  cerrar: () => void;
}) {
  const video = useRef<HTMLVideoElement | null>(null);
  const [fallo, setFallo] = useState(false);
  const alLeer = useRef(onCodigo);
  useEffect(() => {
    alLeer.current = onCodigo;
  });

  useEffect(() => {
    let vivo = true;
    let flujo: MediaStream | null = null;
    let reloj = 0;
    const Ctor = (window as unknown as { BarcodeDetector: CtorDetector }).BarcodeDetector;
    const detector = new Ctor({ formats: ['qr_code', 'code_128'] });
    void navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then(async (s) => {
        flujo = s;
        if (!vivo || !video.current) return void s.getTracks().forEach((t) => t.stop());
        video.current.srcObject = s;
        await video.current.play();
        reloj = window.setInterval(() => {
          if (!video.current) return;
          void detector
            .detect(video.current)
            .then((r) => {
              const codigo = r[0]?.rawValue.trim().toUpperCase();
              if (codigo && vivo) {
                vivo = false;
                alLeer.current(codigo);
              }
            })
            .catch(() => undefined);
        }, 350);
      })
      .catch(() => setFallo(true));
    return () => {
      vivo = false;
      window.clearInterval(reloj);
      flujo?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-label="Escanear pase"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: '#000',
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <video ref={video} playsInline muted style={{ flex: 1, minHeight: 0, objectFit: 'cover' }} />
      <p style={{ textAlign: 'center', margin: 14 }}>
        {fallo
          ? 'No pudimos abrir la cámara. Revisa el permiso.'
          : 'Apunta al QR o a las barras del pase'}
      </p>
      <button
        type="button"
        onClick={cerrar}
        style={{ margin: 16, height: 52, border: 0, borderRadius: 26, fontWeight: 700 }}
      >
        Cerrar
      </button>
    </div>
  );
}
