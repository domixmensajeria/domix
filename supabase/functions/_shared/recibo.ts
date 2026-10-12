// Recibo del viaje de Domix (correo estilo Uber / DiDi) y SMS corto de agradecimiento.
import { SITE_URL } from './comun.ts';

export type Viaje = {
  tracking_code: string;
  service_type: string;
  contact_name: string | null;
  pickup_address: string | null;
  dropoff_address: string | null;
  pickup_lat: number | null;
  pickup_lon: number | null;
  dropoff_lat: number | null;
  dropoff_lon: number | null;
  distance_km: number | null;
  eta_minutes: number | null;
  price: number;
  tip: number | null;
  payment_method: string | null;
  price_breakdown: { label: string; amount: number }[] | null;
  created_at: string;
  assigned_at: string | null;
  picked_up_at: string | null;
  delivered_at: string | null;
  courier_name: string | null;
  vehicle: string | null;
};

const TZ = 'America/Bogota';
const SERVICIO: Record<string, string> = {
  mensajeria: 'Mensajería', encomienda: 'Encomienda', domicilio: 'Domicilio', mandado: 'Mandado',
  taxi: 'Taxi', placa_blanca: 'Placa blanca', intermunicipal_encomienda: 'Encomienda a Cali',
};
const PAGO: Record<string, string> = { cash: 'Efectivo', transfer: 'Transferencia', wallet: 'Billetera Domix' };

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export const cop = (n: number) => '$' + Math.round(Number(n) || 0).toLocaleString('es-CO');
const hora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ }) : '—';
const fechaLarga = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }) : '';

export function duracionMin(v: Viaje): number | null {
  const ini = v.picked_up_at ?? v.assigned_at;
  if (!ini || !v.delivered_at) return null;
  const m = Math.round((new Date(v.delivered_at).getTime() - new Date(ini).getTime()) / 60000);
  return m > 0 ? m : 1;
}

export const primerNombre = (v: Viaje) => (v.contact_name ?? '').trim().split(/\s+/)[0] || 'cliente';
export const urlRecibo = (v: Viaje) => `${SITE_URL}/seguimiento/${v.tracking_code}`;

/** Mapa estático de OpenStreetMap con origen y destino. Si falla, el correo sigue legible. */
function mapaUrl(v: Viaje) {
  if (v.pickup_lat == null || v.pickup_lon == null || v.dropoff_lat == null || v.dropoff_lon == null) return null;
  const lat = (v.pickup_lat + v.dropoff_lat) / 2;
  const lon = (v.pickup_lon + v.dropoff_lon) / 2;
  const km = Number(v.distance_km) || 2;
  const zoom = km < 1.5 ? 15 : km < 4 ? 14 : km < 9 ? 13 : 12;
  return `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lon}&zoom=${zoom}&size=560x230&maptype=mapnik` +
    `&markers=${v.pickup_lat},${v.pickup_lon},lightblue1|${v.dropoff_lat},${v.dropoff_lon},red1`;
}

export function asuntoRecibo(v: Viaje) {
  return `Tu viaje con Domix · ${cop(v.price + (v.tip ?? 0))} · #${v.tracking_code}`;
}

export function smsAgradecimiento(v: Viaje) {
  const dur = duracionMin(v);
  const total = cop(v.price + (v.tip ?? 0));
  return `Domix: ¡Gracias por probar nuestro servicio, ${primerNombre(v)}! ` +
    `Tu ${(SERVICIO[v.service_type] ?? 'servicio').toLowerCase()} #${v.tracking_code} terminó` +
    `${dur ? ` en ${dur} min` : ''} · ${total}. Recibo y recorrido: ${urlRecibo(v)} ` +
    `Esperamos verte pronto.`;
}

export function textoRecibo(v: Viaje) {
  const dur = duracionMin(v);
  return [
    `¡Gracias por viajar con Domix, ${primerNombre(v)}!`,
    '',
    `Total: ${cop(v.price + (v.tip ?? 0))} (${PAGO[v.payment_method ?? 'cash'] ?? 'Efectivo'})`,
    dur ? `Duración: ${dur} min` : '',
    v.distance_km ? `Distancia: ${Number(v.distance_km).toFixed(1)} km` : '',
    `Recogida (${hora(v.picked_up_at)}): ${v.pickup_address ?? ''}`,
    `Entrega (${hora(v.delivered_at)}): ${v.dropoff_address ?? ''}`,
    v.courier_name ? `Repartidor: ${v.courier_name}` : '',
    '',
    `Ver recorrido y recibo: ${urlRecibo(v)}`,
  ].filter(Boolean).join('\n');
}

export function htmlRecibo(v: Viaje) {
  const total = v.price + (v.tip ?? 0);
  const dur = duracionMin(v);
  const mapa = mapaUrl(v);
  const desglose = (v.price_breakdown ?? []).filter((b) => b && b.label);
  const filas = desglose.map((b) => `
        <tr>
          <td style="padding:7px 0;font-size:14px;color:#55595e;">${esc(b.label)}</td>
          <td align="right" style="padding:7px 0;font-size:14px;color:#111;font-weight:600;">${cop(b.amount)}</td>
        </tr>`).join('');
  const propina = v.tip && v.tip > 0 ? `
        <tr>
          <td style="padding:7px 0;font-size:14px;color:#55595e;">Propina para el repartidor</td>
          <td align="right" style="padding:7px 0;font-size:14px;color:#111;font-weight:600;">${cop(v.tip)}</td>
        </tr>` : '';

  const stat = (valor: string, etiqueta: string) => `
        <td align="center" style="padding:14px 6px;">
          <div style="font-size:20px;font-weight:800;color:#111;letter-spacing:-0.02em;">${valor}</div>
          <div style="font-size:11px;font-weight:700;color:#8a8f95;text-transform:uppercase;letter-spacing:.06em;margin-top:3px;">${etiqueta}</div>
        </td>`;

  const stats = [
    dur ? stat(`${dur} min`, 'Duración') : '',
    v.distance_km ? stat(`${Number(v.distance_km).toFixed(1)} km`, 'Distancia') : '',
    v.eta_minutes ? stat(`${v.eta_minutes} min`, 'Estimado') : '',
  ].filter(Boolean);

  return `<!DOCTYPE html>
<html lang="es"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>Tu viaje con Domix</title></head>
<body style="margin:0;padding:0;background:#f2f3f1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Total ${cop(total)} · ${dur ? dur + ' min · ' : ''}Gracias por viajar con Domix.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f3f1;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;">

  <tr><td style="background:#0b0b0c;padding:22px 28px;">
    <span style="font-size:26px;font-weight:900;color:#ffffff;letter-spacing:-0.04em;">Domi<span style="color:#5FBF45;">X</span></span>
    <span style="float:right;font-size:11px;font-weight:700;color:#9aa0a6;letter-spacing:.08em;text-transform:uppercase;line-height:30px;">Recibo de viaje</span>
  </td></tr>

  <tr><td style="padding:30px 28px 6px;">
    <div style="font-size:15px;color:#55595e;">¡Gracias por viajar con Domix, ${esc(primerNombre(v))}!</div>
    <div style="font-size:46px;font-weight:900;color:#111;letter-spacing:-0.04em;margin-top:6px;line-height:1.05;">${cop(total)}</div>
    <div style="font-size:13px;color:#8a8f95;margin-top:8px;">${esc(fechaLarga(v.delivered_at ?? v.created_at))} · ${esc(SERVICIO[v.service_type] ?? 'Servicio')} · ${esc(PAGO[v.payment_method ?? 'cash'] ?? 'Efectivo')}</div>
  </td></tr>

  ${mapa ? `<tr><td style="padding:18px 28px 0;">
    <a href="${esc(urlRecibo(v))}"><img src="${esc(mapa)}" width="544" alt="Mapa del recorrido" style="display:block;width:100%;height:auto;border-radius:12px;border:1px solid #e7e8e5;"></a>
  </td></tr>` : ''}

  ${stats.length ? `<tr><td style="padding:14px 28px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f5;border-radius:12px;"><tr>${stats.join('')}</tr></table>
  </td></tr>` : ''}

  <tr><td style="padding:22px 28px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td width="26" valign="top" style="padding-top:4px;"><div style="width:12px;height:12px;border-radius:50%;border:3px solid #111;"></div></td>
        <td valign="top" style="padding-bottom:14px;">
          <div style="font-size:15px;font-weight:700;color:#111;">${esc(v.pickup_address ?? 'Punto de recogida')}</div>
          <div style="font-size:12px;color:#8a8f95;margin-top:2px;">Recogida · ${hora(v.picked_up_at ?? v.assigned_at)}</div>
        </td>
      </tr>
      <tr>
        <td width="26" valign="top" style="padding-top:4px;"><div style="width:12px;height:12px;background:#5FBF45;"></div></td>
        <td valign="top">
          <div style="font-size:15px;font-weight:700;color:#111;">${esc(v.dropoff_address ?? 'Punto de entrega')}</div>
          <div style="font-size:12px;color:#8a8f95;margin-top:2px;">Entrega · ${hora(v.delivered_at)}</div>
        </td>
      </tr>
    </table>
  </td></tr>

  <tr><td style="padding:18px 28px 0;">
    <div style="border-top:1px solid #ececea;"></div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
      ${filas || `<tr><td style="padding:7px 0;font-size:14px;color:#55595e;">Tarifa del servicio</td><td align="right" style="padding:7px 0;font-size:14px;color:#111;font-weight:600;">${cop(v.price)}</td></tr>`}
      ${propina}
      <tr>
        <td style="padding:14px 0 4px;border-top:1px solid #ececea;font-size:16px;font-weight:800;color:#111;">Total</td>
        <td align="right" style="padding:14px 0 4px;border-top:1px solid #ececea;font-size:20px;font-weight:900;color:#111;">${cop(total)}</td>
      </tr>
    </table>
  </td></tr>

  ${v.courier_name ? `<tr><td style="padding:16px 28px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f5;border-radius:12px;"><tr>
      <td width="52" style="padding:14px 0 14px 16px;"><div style="width:38px;height:38px;border-radius:50%;background:#111;color:#fff;text-align:center;line-height:38px;font-weight:800;font-size:16px;">${esc(v.courier_name.trim()[0]?.toUpperCase() ?? 'D')}</div></td>
      <td style="padding:14px 16px 14px 8px;">
        <div style="font-size:14px;font-weight:700;color:#111;">Tu repartidor: ${esc(v.courier_name)}</div>
        ${v.vehicle ? `<div style="font-size:12px;color:#8a8f95;margin-top:2px;">${esc(v.vehicle)}</div>` : ''}
      </td>
    </tr></table>
  </td></tr>` : ''}

  <tr><td align="center" style="padding:26px 28px 8px;">
    <a href="${esc(urlRecibo(v))}" style="display:inline-block;background:#111;color:#ffffff;font-size:15px;font-weight:800;padding:15px 34px;border-radius:12px;text-decoration:none;">Ver recorrido y recibo</a>
  </td></tr>
  <tr><td align="center" style="padding:6px 28px 28px;">
    <a href="${SITE_URL}/pedir" style="font-size:13px;font-weight:700;color:#2F7A24;text-decoration:none;">Pedir otro servicio →</a>
  </td></tr>

  <tr><td style="background:#f6f7f5;padding:20px 28px;text-align:center;font-size:12px;line-height:1.6;color:#8a8f95;">
    ¿Algo no salió como esperabas? Escríbenos por <a href="https://wa.me/573157924906" style="color:#2F7A24;font-weight:700;">WhatsApp</a> y lo resolvemos.<br>
    Domix Mensajería S.A.S. · Buenaventura, Valle del Cauca<br>
    Recibiste este correo porque pediste un servicio en domixmensajeria.com. Código #${esc(v.tracking_code)}
  </td></tr>

</table></td></tr></table></body></html>`;
}
