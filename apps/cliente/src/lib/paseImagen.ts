import { imagenCarro } from '@domix/ui';
import qrcode from 'qrcode-generator';
import { horaCorta, type TicketCali } from './cali';

export const SIGLA: Record<string, string> = { Buenaventura: 'BUN', Cali: 'CLO' };

/** QR en vectores: nítido en cualquier pantalla y al imprimir. */
export function trazos(texto: string): { d: string; n: number } {
  const q = qrcode(0, 'M');
  q.addData(texto);
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return { d, n };
}

/** Tiquete como imagen vertical (1080 x 1920), para tenerlo sin internet. */
async function dibujar(t: TicketCali): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d')!;
  await document.fonts?.ready;
  const texto = (
    s: string,
    px: number,
    py: number,
    tam: number,
    o: Partial<{ peso: number; color: string; lado: CanvasTextAlign; max: number }> = {},
  ) => {
    x.font = `${o.peso ?? 700} ${tam}px Manrope, 'Segoe UI', sans-serif`;
    x.fillStyle = o.color ?? '#f5f5f4';
    x.textAlign = o.lado ?? 'left';
    x.fillText(s, px, py, o.max);
  };
  const caja = (px: number, py: number, w: number, h: number, r: number, color: string) => {
    x.fillStyle = color;
    x.beginPath();
    x.roundRect(px, py, w, h, r);
    x.fill();
  };
  const gris = '#a3a3a6';
  x.fillStyle = '#0b0b0c';
  x.fillRect(0, 0, W, H);
  const luz = (px: number, color: string) => {
    const g = x.createRadialGradient(px, 520, 0, px, 520, 520);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    x.fillStyle = g;
    x.fillRect(0, 0, W, 1100);
  };
  luz(120, 'rgba(124,194,67,.34)');
  luz(960, 'rgba(124,194,67,.2)');
  texto(SIGLA[t.origen] ?? t.origen, 80, 220, 130);
  texto(SIGLA[t.destino] ?? t.destino, 1000, 220, 130, { lado: 'right' });
  texto(t.origen, 84, 275, 34, { peso: 500, color: gris });
  texto(t.destino, 996, 275, 34, { peso: 500, color: gris, lado: 'right' });
  const img = new Image();
  img.src = imagenCarro;
  await img.decode();
  x.save();
  x.translate(W / 2, 520);
  x.rotate(Math.PI / 2);
  x.drawImage(img, -234, -390, 468, 780);
  x.restore();
  const fecha = new Date(t.hora).toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const dato = (a: string, b: string, px: number, py: number) => {
    texto(a, px, py, 28, { peso: 500, color: gris });
    texto(b, px, py + 52, 46, { max: 300 });
  };
  dato('Sale', horaCorta(t.hora), 84, 830);
  dato('Puesto', String(t.puesto), 420, 830);
  dato('Placa', t.placa ?? 'Por asignar', 700, 830);
  texto(`${t.pasajero}, ${fecha}`, 84, 960, 32, { peso: 600, max: 912 });
  texto(t.punto_encuentro ?? '', 84, 1006, 28, { peso: 500, color: gris, max: 912 });
  caja(60, 1070, 960, 780, 60, '#fffdf9');
  for (const px of [60, 1020]) {
    x.fillStyle = '#0b0b0c';
    x.beginPath();
    x.arc(px, 1070 + 70, 26, 0, 7);
    x.fill();
  }
  const { d, n } = trazos(t.codigo);
  const lado = 470;
  x.save();
  x.translate((W - lado) / 2, 1120);
  x.scale(lado / n, lado / n);
  x.fillStyle = '#0b0b0c';
  x.fill(new Path2D(d));
  x.restore();
  texto(t.codigo, W / 2, 1665, 38, { color: '#0b0b0c', lado: 'center' });
  texto(t.pin ? `PIN  ${[...t.pin].join(' ')}` : 'Tu PIN aparece al pagar', W / 2, 1745, 58, {
    color: '#0b0b0c',
    lado: 'center',
  });
  texto('domixmensajeria.com', W / 2, 1808, 28, { peso: 500, color: '#6a6a6f', lado: 'center' });
  return new Promise((bien, mal) =>
    c.toBlob((b) => (b ? bien(b) : mal(new Error('imagen'))), 'image/png'),
  );
}

const nombre = (t: TicketCali) => `Tiquete-Domix-${t.codigo}.png`;

export async function guardarPase(t: TicketCali) {
  const url = URL.createObjectURL(await dibujar(t));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre(t);
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Al compartir no viaja el PIN: con él, otra persona podría subir en tu lugar. */
export async function compartirPase(t: TicketCali) {
  const texto = `Viajo a ${t.destino} con Domix. Salgo a las ${horaCorta(t.hora)}, puesto ${t.puesto}, placa ${t.placa ?? 'por asignar'}.`;
  try {
    if (navigator.share) await navigator.share({ title: 'Mi viaje con Domix', text: texto });
    else await navigator.clipboard.writeText(texto);
  } catch (e) {
    if ((e as Error).name !== 'AbortError') throw e;
  }
}
