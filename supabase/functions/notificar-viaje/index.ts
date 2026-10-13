// Recibo del viaje al terminar un servicio.
// Lo llama el disparador de la base (pg_net) cuando un pedido pasa a 'delivered'.
// Prefiere correo (estilo Uber/DiDi). Si el cliente no dejó correo, manda un SMS corto.
// Es idempotente: service_requests.trip_notificado_at evita enviar dos veces.
//
// Body: { request_id: uuid }   Cabecera: x-domix-secret (app_config.webhook_secret)
import { CORS, json, admin, aE164, enviarCorreo, enviarSms } from '../_shared/comun.ts';
import { mapaRecorrido } from '../_shared/mapa.ts';
import { encodeBase64 } from 'https://deno.land/std@0.224.0/encoding/base64.ts';
import { asuntoRecibo, htmlRecibo, puntosViaje, smsAgradecimiento, textoRecibo, type Viaje } from '../_shared/recibo.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);

  const esperado = Deno.env.get('WEBHOOK_SECRET');
  if (!esperado || req.headers.get('x-domix-secret') !== esperado) return json({ ok: false, error: 'no_autorizado' }, 401);

  let body: { request_id?: string; forzar?: boolean };
  try { body = await req.json(); } catch { return json({ ok: false, error: 'json_invalido' }, 400); }
  if (!body.request_id) return json({ ok: false, error: 'falta_request_id' }, 400);

  const db = admin();
  const { data: r } = await db.from('service_requests').select('*').eq('id', body.request_id).maybeSingle();
  if (!r) return json({ ok: false, error: 'pedido_no_encontrado' }, 404);
  if (r.status !== 'delivered') return json({ ok: false, error: 'aun_no_entregado' });
  if (r.is_demo) return json({ ok: true, omitido: 'demo' });
  if (r.trip_notificado_at && !body.forzar) return json({ ok: true, omitido: 'ya_enviado' });

  // Repartidor y vehículo
  let courier_name: string | null = null;
  let vehicle: string | null = null;
  if (r.courier_id) {
    const { data: p } = await db.from('profiles').select('first_name,last_name').eq('id', r.courier_id).maybeSingle();
    courier_name = p ? [p.first_name, p.last_name].filter(Boolean).join(' ') || null : null;
    const { data: v } = await db.from('vehicles').select('vehicle_type,model,plate')
      .eq('courier_id', r.courier_id).order('created_at', { ascending: false }).limit(1).maybeSingle();
    vehicle = v ? [v.model, v.plate].filter(Boolean).join(' · ') || null : null;
  }

  const viaje: Viaje = {
    tracking_code: r.tracking_code, service_type: r.service_type, contact_name: r.contact_name,
    pickup_address: r.pickup_address, dropoff_address: r.dropoff_address,
    pickup_lat: r.pickup_lat, pickup_lon: r.pickup_lon, dropoff_lat: r.dropoff_lat, dropoff_lon: r.dropoff_lon,
    distance_km: r.distance_km != null ? Number(r.distance_km) : null,
    eta_minutes: r.eta_minutes, price: Number(r.price), tip: r.tip != null ? Number(r.tip) : 0,
    payment_method: r.payment_method, price_breakdown: r.price_breakdown, created_at: r.created_at,
    assigned_at: r.assigned_at, picked_up_at: r.picked_up_at, delivered_at: r.delivered_at,
    courier_name, vehicle,
  };

  let canal = 'ninguno';
  let bytesMapa = 0;
  let resultado: { ok: boolean; error?: string } = { ok: false, error: 'sin_contacto' };

  if (r.cliente_email) {
    canal = 'correo';
    // Mapa del recorrido adjunto en el correo (si no se puede generar, el correo va sin mapa)
    const pts = puntosViaje(viaje);
    const png = pts ? await mapaRecorrido(pts.a, pts.b) : null;
    bytesMapa = png?.length ?? 0;
    const adjuntos = png ? [{ filename: 'recorrido.png', content: encodeBase64(png), content_id: 'mapa-ruta', content_type: 'image/png' }] : undefined;
    resultado = await enviarCorreo(r.cliente_email, asuntoRecibo(viaje), htmlRecibo(viaje, !!png), textoRecibo(viaje), adjuntos);
  }
  // Sin correo (o el correo falló): SMS corto de agradecimiento
  if (!resultado.ok) {
    const tel = aE164(r.contact_phone ?? '');
    if (tel) {
      canal = 'sms';
      resultado = await enviarSms(tel, smsAgradecimiento(viaje));
    }
  }

  if (resultado.ok) await db.from('service_requests').update({ trip_notificado_at: new Date().toISOString() }).eq('id', r.id);
  else console.warn('[notificar-viaje] no se pudo avisar', r.tracking_code, canal, resultado.error);

  return json({ ok: resultado.ok, canal, mapa_bytes: bytesMapa, error: resultado.error });
});
