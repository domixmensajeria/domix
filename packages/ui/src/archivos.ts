/** Prepara lo que se envía por el chat: las fotos se achican en el celular y todo viaja en texto. */
export interface ArchivoListo {
  mime: string;
  nombre: string;
  b64: string;
  seg?: number;
}
const LIMITE = 4 * 1024 * 1024;

export const aB64 = (b: Blob) =>
  new Promise<string>((ok, mal) => {
    const f = new FileReader();
    f.onload = () => ok(String(f.result).split(',')[1] ?? '');
    f.onerror = () => mal(new Error('No pudimos leer el archivo.'));
    f.readAsDataURL(b);
  });

export const deB64 = (b64: string, mime: string) =>
  new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: mime });

async function achicar(f: File): Promise<Blob> {
  const img = await createImageBitmap(f);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return new Promise((ok, mal) =>
    c.toBlob(
      (b) => (b ? ok(b) : mal(new Error('No pudimos preparar la foto.'))),
      'image/jpeg',
      0.8,
    ),
  );
}

const POR_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  txt: 'text/plain',
  csv: 'text/csv',
};
export const ACEPTA = 'image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv';

export async function prepararArchivo(f: File): Promise<ArchivoListo> {
  if (f.type.startsWith('image/')) {
    const b = await achicar(f).catch(() => {
      throw new Error('Esa foto no se puede abrir. Prueba con otra.');
    });
    return {
      mime: 'image/jpeg',
      nombre: f.name.replace(/\.\w+$/, '') + '.jpg',
      b64: await aB64(b),
    };
  }
  const mime = POR_EXTENSION[f.name.split('.').pop()?.toLowerCase() ?? ''];
  if (!mime) throw new Error('Puedes enviar fotos, PDF, Word, Excel o texto.');
  if (f.size > LIMITE) throw new Error('El archivo pesa más de 4 MB.');
  return { mime, nombre: f.name, b64: await aB64(f) };
}

/** Graba una nota de voz con lo que soporte cada celular. */
export async function grabar(): Promise<{
  terminar: () => Promise<ArchivoListo>;
  cancelar: () => void;
  nivel: () => number;
}> {
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find((m) =>
    MediaRecorder.isTypeSupported(m),
  );
  const g = new MediaRecorder(flujo, {
    ...(mime ? { mimeType: mime } : {}),
    audioBitsPerSecond: 32000,
  });
  const partes: Blob[] = [];
  const inicio = Date.now();
  const ctx = new AudioContext();
  const oido = ctx.createAnalyser();
  oido.fftSize = 256;
  ctx.createMediaStreamSource(flujo).connect(oido);
  const datos = new Uint8Array(oido.frequencyBinCount);
  g.ondataavailable = (e) => e.data.size && partes.push(e.data);
  g.start(500);
  const soltar = () => {
    flujo.getTracks().forEach((t) => t.stop());
    void ctx.close();
  };
  return {
    nivel: () => {
      oido.getByteTimeDomainData(datos);
      let m = 0;
      for (const v of datos) m = Math.max(m, Math.abs(v - 128));
      return Math.min(1, m / 70);
    },
    cancelar: () => {
      g.onstop = null;
      if (g.state !== 'inactive') g.stop();
      soltar();
    },
    terminar: () =>
      new Promise((ok, mal) => {
        g.onstop = () => {
          soltar();
          const tipo = (g.mimeType || mime || 'audio/webm').split(';')[0]!;
          const b = new Blob(partes, { type: tipo });
          if (b.size > LIMITE) return mal(new Error('La nota es muy larga.'));
          void aB64(b).then(
            (b64) =>
              ok({
                mime: tipo,
                nombre: `nota-de-voz.${tipo.split('/')[1]}`,
                b64,
                seg: Math.max(1, Math.round((Date.now() - inicio) / 1000)),
              }),
            mal,
          );
        };
        g.stop();
      }),
  };
}
