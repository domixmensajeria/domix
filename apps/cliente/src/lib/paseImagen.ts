import { domix_logo_blanco } from '@domix/assets';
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

export const FOTO_PASE = '/intro/pase.webp';

/** Code 128 real: cualquier lector de barras entrega el mismo código del QR. */
const C128 =
  '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232'.match(
    /.{6}/g,
  )!;
export function barras(texto: string): { d: string; n: number } {
  const v = [...texto].map((c) => c.charCodeAt(0) - 32);
  const suma = v.reduce((t, x, i) => t + x * (i + 1), 104) % 103;
  const anchos = [104, ...v, suma].map((x) => C128[x]!).join('') + '2331112';
  let d = '';
  let x = 0;
  [...anchos].forEach((a, i) => {
    if (i % 2 === 0) d += `M${x} 0h${a}v10h-${a}z`;
    x += Number(a);
  });
  return { d, n: x };
}

/** Lo justo para que el conductor compare, sin mostrar el número a quien mire por encima. */
export const celularCorto = (t: string) => `•••• ${t.replace(/\D/g, '').slice(-4)}`;

export function estadoPase(t: TicketCali): { texto: string; tono: 'bien' | 'falta' | 'espera' } {
  if (t.estado === 'cancelada') return { texto: 'Cancelado', tono: 'falta' };
  if (t.estado === 'vencida') return { texto: 'Vencido', tono: 'falta' };
  if (t.estado === 'solicitada')
    return t.salida_id
      ? { texto: 'Ya hay carro, falta tu abono', tono: 'falta' }
      : { texto: 'Buscando conductor', tono: 'espera' };
  if (t.estado === 'por_verificar') return { texto: 'Falta tu abono', tono: 'falta' };
  if (t.estado_salida === 'completada') return { texto: 'Llegaste', tono: 'bien' };
  if (t.estado_salida === 'en_ruta') return { texto: 'En ruta', tono: 'bien' };
  return { texto: t.estado === 'abordado' ? 'A bordo' : 'Confirmado', tono: 'bien' };
}

const imagen = async (src: string) => {
  const i = new Image();
  i.src = src;
  await i.decode();
  return i;
};

/** El mismo pase como imagen (1080 x 1920), para tenerlo sin internet. */
async function dibujar(t: TicketCali): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d')!;
  await document.fonts?.ready;
  const [foto, logo] = await Promise.all([imagen(FOTO_PASE), imagen(domix_logo_blanco)]);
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
  const caja = (
    px: number,
    py: number,
    w: number,
    h: number,
    r: number | number[],
    color: string,
  ) => {
    x.fillStyle = color;
    x.beginPath();
    x.roundRect(px, py, w, h, r);
    x.fill();
  };
  const gris = '#98989d';
  const M = 60;
  const A = W - M * 2;
  x.fillStyle = '#000';
  x.fillRect(0, 0, W, H);
  caja(M, 70, A, 1780, 64, '#131315');
  // Foto con la ruta encima
  x.save();
  x.beginPath();
  x.roundRect(M, 70, A, 520, [64, 64, 0, 0]);
  x.clip();
  const f = Math.max(A / foto.width, 520 / foto.height);
  x.drawImage(
    foto,
    M + (A - foto.width * f) / 2,
    70 + (520 - foto.height * f) * 0.62,
    foto.width * f,
    foto.height * f,
  );
  const g = x.createLinearGradient(0, 70, 0, 590);
  g.addColorStop(0, 'rgba(8,8,9,.7)');
  g.addColorStop(0.4, 'rgba(8,8,9,.12)');
  g.addColorStop(1, 'rgba(8,8,9,.94)');
  x.fillStyle = g;
  x.fillRect(M, 70, A, 520);
  x.restore();
  x.drawImage(logo, 110, 112, 190, (190 * logo.height) / logo.width);
  caja(690, 122, 280, 62, 31, '#7cc243');
  texto('Pase de abordar', 830, 163, 28, { color: '#0b0b0c', lado: 'center' });
  texto(SIGLA[t.origen] ?? t.origen, 106, 510, 140);
  texto(SIGLA[t.destino] ?? t.destino, 974, 510, 140, { lado: 'right' });
  texto(t.origen, 112, 560, 32, { peso: 500, color: '#d8d8d6' });
  texto(t.destino, 968, 560, 32, { peso: 500, color: '#d8d8d6', lado: 'right' });
  const dato = (a: string, b: string, px: number, py: number, max = 280, color?: string) => {
    texto(a, px, py, 28, { peso: 500, color: gris });
    texto(b, px, py + 50, 42, { max, ...(color ? { color } : {}) });
  };
  const fecha = new Date(t.hora).toLocaleDateString('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  dato('Fecha', fecha, 112, 670);
  dato('Sale', horaCorta(t.hora), 420, 670);
  dato('Puesto', String(t.puesto), 760, 670, 200, '#9ddb63');
  dato('Placa', t.placa ?? 'Por asignar', 112, 800);
  dato('Conductor', t.conductor?.split(' ')[0] ?? 'Por asignar', 420, 800, 540);
  dato('Punto de encuentro', t.punto_encuentro ?? '', 112, 930, 856);
  // Línea de corte y muescas
  const corte = 1050;
  x.strokeStyle = '#38383d';
  x.lineWidth = 4;
  x.setLineDash([14, 14]);
  x.beginPath();
  x.moveTo(M + 50, corte);
  x.lineTo(W - M - 50, corte);
  x.stroke();
  x.setLineDash([]);
  for (const px of [M, W - M]) {
    x.fillStyle = '#000';
    x.beginPath();
    x.arc(px, corte, 30, 0, 7);
    x.fill();
  }
  dato('Pasajero', t.pasajero, 112, 1140, 420);
  if (t.telefono) dato('Celular', celularCorto(t.telefono), 112, 1270, 420);
  dato(
    t.pin ? 'PIN' : 'Estado',
    t.pin ? [...t.pin].join(' ') : estadoPase(t).texto,
    112,
    1400,
    420,
    '#9ddb63',
  );
  caja(568, 1100, 400, 400, 44, '#fff');
  const { d, n } = trazos(t.codigo);
  x.save();
  x.translate(594, 1126);
  x.scale(348 / n, 348 / n);
  x.fillStyle = '#0b0b0c';
  x.fill(new Path2D(d));
  x.restore();
  caja(112, 1560, 856, 150, 28, '#fff');
  const b = barras(t.codigo);
  x.save();
  x.translate(150, 1580);
  x.scale(780 / b.n, 11);
  x.fillStyle = '#0b0b0c';
  x.fill(new Path2D(b.d));
  x.restore();
  texto(t.codigo, 112, 1775, 36);
  texto('domixmensajeria.com', 968, 1775, 28, { peso: 500, color: gris, lado: 'right' });
  return new Promise((bien, mal) =>
    c.toBlob((z) => (z ? bien(z) : mal(new Error('imagen'))), 'image/png'),
  );
}

const nombre = (t: TicketCali) => `Pase-Domix-${t.codigo}.png`;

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
