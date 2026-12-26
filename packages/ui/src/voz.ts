import proceso from './voz-proceso.js?url&no-inline';

export interface Linea {
  silenciar: (si: boolean) => void;
  colgar: () => void;
}
export type EventoLinea = 'entro' | 'salio' | 'colgar' | 'cayo' | 'mudo' | 'suena';

export const pedirMicrofono = () =>
  navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });

/**
 * Abre la voz de una llamada sobre una conexión segura con Domix. Si la red se corta, vuelve a
 * entrar sola durante unos segundos antes de darla por perdida.
 */
export async function abrirLinea(
  url: string,
  clave: string,
  microfono: MediaStream,
  avisar: (e: EventoLinea) => void,
  nivel: (yo: number, otro: number) => void,
): Promise<Linea> {
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  await ctx.audioWorklet.addModule(proceso);
  await ctx.resume();
  const boca = new AudioWorkletNode(ctx, 'boca', { numberOfOutputs: 0 });
  const oido = new AudioWorkletNode(ctx, 'oido', { numberOfInputs: 0, outputChannelCount: [2] });
  ctx.createMediaStreamSource(microfono).connect(boca);
  oido.connect(ctx.destination);
  const n = { yo: 0, otro: 0 };
  let ws: WebSocket | null = null;
  let fin = false;
  let intentos = 0;
  let reintento = 0;

  boca.port.onmessage = (e: MessageEvent<{ voz?: ArrayBuffer; nivel: number }>) => {
    n.yo = e.data.nivel;
    nivel(n.yo, n.otro);
    // Con la red atascada se descarta voz: llegar tarde es peor que perder un instante.
    if (e.data.voz && ws?.readyState === 1 && ws.bufferedAmount < 24000) ws.send(e.data.voz);
  };
  oido.port.onmessage = (e: MessageEvent<number>) => {
    n.otro = e.data;
  };

  const entrar = () => {
    const w = new WebSocket(url, ['domix', clave]);
    ws = w;
    w.binaryType = 'arraybuffer';
    w.onopen = () => {
      intentos = 0;
    };
    w.onmessage = (e: MessageEvent<ArrayBuffer | string>) => {
      if (typeof e.data === 'string') avisar(e.data as EventoLinea);
      else oido.port.postMessage(e.data, [e.data]);
    };
    w.onclose = () => {
      if (fin || ws !== w) return;
      if (++intentos > 6) return avisar('cayo');
      reintento = window.setTimeout(entrar, 600 * intentos);
    };
  };
  entrar();

  return {
    silenciar: (si) => {
      boca.port.postMessage(si ? 'mudo' : 'abierto');
      if (ws?.readyState === 1) ws.send('mudo');
    },
    colgar: () => {
      if (fin) return;
      fin = true;
      window.clearTimeout(reintento);
      if (ws?.readyState === 1) ws.send('colgar');
      ws?.close(1000);
      microfono.getTracks().forEach((t) => t.stop());
      void ctx.close().catch(() => undefined);
    },
  };
}
