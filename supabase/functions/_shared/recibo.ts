// Recibo del viaje de Domix (correo estilo Uber / DiDi) y SMS corto de agradecimiento.
import { SITE_URL } from './comun.ts';
import { armazon, boton, chip, cop, esc, fila, lineaTiempo, separador, tonal, vidrio, T } from './emailkit.ts';

export { esc, cop };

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

/** Coordenadas de origen y destino si el pedido las tiene (para generar el mapa adjunto). */
export function puntosViaje(v: Viaje) {
  if (v.pickup_lat == null || v.pickup_lon == null || v.dropoff_lat == null || v.dropoff_lon == null) return null;
  return { a: { lat: v.pickup_lat, lon: v.pickup_lon }, b: { lat: v.dropoff_lat, lon: v.dropoff_lon } };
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

export function htmlRecibo(v: Viaje, conMapa = false) {
  const total = v.price + (v.tip ?? 0);
  const dur = duracionMin(v);
  const FUENTE = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
  const desglose = (v.price_breakdown ?? []).filter((b) => b && b.label);

  const stats = [
    dur ? { valor: `${dur} min`, etiqueta: 'Duración' } : null,
    v.distance_km ? { valor: `${Number(v.distance_km).toFixed(1)} km`, etiqueta: 'Distancia' } : null,
    v.eta_minutes ? { valor: `${v.eta_minutes} min`, etiqueta: 'Estimado' } : null,
  ].filter(Boolean) as { valor: string; etiqueta: string }[];

  const filas = (desglose.length ? desglose.map((b) => fila(b.label, cop(b.amount))) : [fila('Tarifa del servicio', cop(v.price))]).join('') +
    (v.tip && v.tip > 0 ? fila('Propina para el repartidor', cop(v.tip)) : '');

  const conductor = v.courier_name
    ? tonal(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td width="52" valign="middle"><div style="width:42px;height:42px;border-radius:50%;background:${T.tinta};color:#fff;text-align:center;font:800 17px/42px ${FUENTE};">${esc(v.courier_name.trim()[0]?.toUpperCase() ?? 'D')}</div></td>
        <td valign="middle"><div class="ink" style="font:700 14.5px/1.3 ${FUENTE};color:${T.texto};">Tu repartidor: ${esc(v.courier_name)}</div>
          ${v.vehicle ? `<div class="muted" style="font:500 12.5px/1.4 ${FUENTE};color:${T.gris};margin-top:2px;">${esc(v.vehicle)}</div>` : ''}</td>
      </tr></table>`)
    : '';

  const cuerpo =
    `<p class="ink" style="margin:0 0 20px;font:400 15px/1.6 ${FUENTE};color:${T.texto};">Hola <b>${esc(primerNombre(v))}</b>, gracias por probar Domix. Este es el resumen de tu servicio.</p>` +
    (conMapa ? `<a href="${esc(urlRecibo(v))}"><img src="cid:mapa-ruta" width="532" alt="Mapa del recorrido" style="display:block;width:100%;height:auto;border-radius:18px;border:1px solid ${T.linea};"></a><div class="muted" style="font:500 11.5px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:${T.gris};margin:7px 2px 0;">Recorrido aproximado entre el punto de recogida y el de entrega.</div>${separador(20)}` : '') +
    lineaTiempo([
      { titulo: esc(v.pickup_address ?? 'Punto de recogida'), sub: `Recogida · ${hora(v.picked_up_at ?? v.assigned_at)}`, tipo: 'origen' },
      { titulo: esc(v.dropoff_address ?? 'Punto de entrega'), sub: `Entrega · ${hora(v.delivered_at)}`, tipo: 'destino' },
    ]) +
    separador(24) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${filas}${fila('Total', cop(total), { fuerte: true, ultima: true })}</table>` +
    separador(22) + conductor + (conductor ? separador(26) : separador(8)) +
    boton('Ver recorrido y recibo', urlRecibo(v), 'primario') +
    separador(10) +
    boton('Pedir otro servicio', `${SITE_URL}/pedir`, 'tonal');

  return armazon({
    sitio: SITE_URL,
    preheader: `Total ${cop(total)}${dur ? ` · ${dur} min` : ''} · Gracias por viajar con Domix.`,
    etiqueta: 'Recibo de viaje',
    titulo: `<span style="font-size:54px;letter-spacing:-.045em;">${cop(total)}</span>`,
    subtitulo: `${esc(fechaLarga(v.delivered_at ?? v.created_at))} · ${esc(SERVICIO[v.service_type] ?? 'Servicio')} · ${esc(PAGO[v.payment_method ?? 'cash'] ?? 'Efectivo')}`,
    hero: stats.length ? vidrio(stats) : '',
    cuerpo,
    pie: `Recibiste este correo porque pediste un servicio en domixmensajeria.com. Código #${esc(v.tracking_code)}`,
  });
}
