/** Sonidos cortos hechos en el momento (sin archivos): se oyen aunque no haya red. */
export type Sonido = 'toque' | 'listo' | 'aviso' | 'camino' | 'llegada' | 'oferta';

const NOTAS: Record<Sonido, Array<[frecuencia: number, inicio: number, dura: number]>> = {
  toque: [[880, 0, 0.05]],
  listo: [
    [587, 0, 0.12],
    [880, 0.11, 0.22],
  ],
  aviso: [
    [784, 0, 0.14],
    [659, 0.16, 0.22],
  ],
  camino: [
    [523, 0, 0.12],
    [659, 0.12, 0.12],
    [784, 0.24, 0.26],
  ],
  llegada: [
    [659, 0, 0.13],
    [784, 0.13, 0.13],
    [1047, 0.26, 0.4],
  ],
  oferta: [
    [880, 0, 0.12],
    [1175, 0.14, 0.12],
    [880, 0.42, 0.12],
    [1175, 0.56, 0.2],
  ],
};

const CLAVE = 'domix_sonido';
let ctx: AudioContext | null = null;

export const sonidoActivo = (): boolean => {
  try {
    return localStorage.getItem(CLAVE) !== '0';
  } catch {
    return true;
  }
};
export const activarSonido = (si: boolean) => {
  try {
    localStorage.setItem(CLAVE, si ? '1' : '0');
  } catch {
    /* sin almacenamiento */
  }
};

// Los navegadores solo dejan sonar después del primer toque de la persona.
if (typeof window !== 'undefined') {
  const abrir = () => {
    try {
      ctx ??= new AudioContext();
      void ctx.resume();
    } catch {
      /* sin audio */
    }
  };
  window.addEventListener('pointerdown', abrir, { once: true, passive: true });
  // Un aviso que llega con la app abierta también suena.
  navigator.serviceWorker?.addEventListener('message', (e: MessageEvent) => {
    const d = e.data as { tipo?: string } | null;
    if (d?.tipo === 'domix-aviso') sonar('aviso');
  });
}

export function sonar(que: Sonido) {
  if (!sonidoActivo()) return;
  if (que !== 'toque') navigator.vibrate?.(que === 'oferta' ? [180, 90, 180] : 90);
  if (!ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime + 0.01;
  for (const [f, inicio, dura] of NOTAS[que]) {
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = f;
    const pico = que === 'toque' ? 0.04 : 0.16;
    vol.gain.setValueAtTime(0.0001, t0 + inicio);
    vol.gain.exponentialRampToValueAtTime(pico, t0 + inicio + 0.015);
    vol.gain.exponentialRampToValueAtTime(0.0001, t0 + inicio + dura);
    osc.connect(vol).connect(ctx.destination);
    osc.start(t0 + inicio);
    osc.stop(t0 + inicio + dura + 0.02);
  }
}
