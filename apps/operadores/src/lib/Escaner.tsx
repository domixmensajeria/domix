import { useEffect, useRef, useState } from 'react';
import s from './Escaner.module.css';

interface Detector {
  detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
type CtorDetector = new (o: { formats: string[] }) => Detector;

export const puedeEscanear = () => Boolean(navigator.mediaDevices?.getUserMedia);

/** El lector del celular si lo trae (Android); si no, uno propio que funciona en iPhone y computador. */
async function crearLector(): Promise<(v: HTMLVideoElement) => Promise<string | null>> {
  const Ctor = (window as unknown as { BarcodeDetector?: CtorDetector }).BarcodeDetector;
  if (Ctor)
    try {
      const d = new Ctor({ formats: ['qr_code', 'code_128'] });
      return async (v) => (await d.detect(v))[0]?.rawValue ?? null;
    } catch {
      /* el navegador lo anuncia pero no lo tiene */
    }
  const { default: jsQR } = await import('jsqr');
  const lienzo = document.createElement('canvas');
  const x = lienzo.getContext('2d', { willReadFrequently: true })!;
  return (v) => {
    const f = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight, 1));
    lienzo.width = Math.round(v.videoWidth * f);
    lienzo.height = Math.round(v.videoHeight * f);
    if (!lienzo.width) return Promise.resolve(null);
    x.drawImage(v, 0, 0, lienzo.width, lienzo.height);
    const img = x.getImageData(0, 0, lienzo.width, lienzo.height);
    return Promise.resolve(jsQR(img.data, img.width, img.height)?.data || null);
  };
}

/** Lee el QR del pase con la cámara trasera, o recibe el código escrito. */
export function Escaner({
  onCodigo,
  cerrar,
}: {
  onCodigo: (codigo: string) => void;
  cerrar: () => void;
}) {
  const video = useRef<HTMLVideoElement | null>(null);
  const [fallo, setFallo] = useState(!puedeEscanear());
  const [escrito, setEscrito] = useState('');
  const alLeer = useRef(onCodigo);
  useEffect(() => {
    alLeer.current = onCodigo;
  });

  useEffect(() => {
    if (!puedeEscanear()) return;
    let vivo = true;
    let flujo: MediaStream | null = null;
    let reloj = 0;
    void navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
      .then(async (m) => {
        flujo = m;
        const leer = await crearLector();
        if (!vivo || !video.current) return void m.getTracks().forEach((t) => t.stop());
        video.current.srcObject = m;
        await video.current.play();
        const mirar = async () => {
          if (!vivo || !video.current) return;
          const r = await leer(video.current).catch(() => null);
          if (r && vivo) {
            vivo = false;
            navigator.vibrate?.(60);
            alLeer.current(r.trim().toUpperCase());
          } else reloj = window.setTimeout(() => void mirar(), 180);
        };
        void mirar();
      })
      .catch(() => setFallo(true));
    return () => {
      vivo = false;
      window.clearTimeout(reloj);
      flujo?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label="Escanear pase" className={s.capa}>
      {fallo ? null : <video ref={video} playsInline muted />}
      {fallo ? null : <i className={s.mira} aria-hidden="true" />}
      <form
        className={s.pie}
        onSubmit={(e) => {
          e.preventDefault();
          if (escrito.trim()) onCodigo(escrito.trim().toUpperCase());
        }}
      >
        <p>
          {fallo
            ? 'No pudimos abrir la cámara. Escribe el código del pase.'
            : 'Apunta al QR del pase o escribe el código'}
        </p>
        <div>
          <input
            value={escrito}
            onChange={(e) => setEscrito(e.target.value.toUpperCase())}
            placeholder="DX-A1B2C"
            aria-label="Código del pase"
            autoCapitalize="characters"
            autoComplete="off"
          />
          <button type="submit" disabled={!escrito.trim()}>
            Revisar
          </button>
        </div>
        <button type="button" onClick={cerrar} className={s.cerrar}>
          Cerrar
        </button>
      </form>
    </div>
  );
}
