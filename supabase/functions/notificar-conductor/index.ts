// Correo al conductor cuando Domix aprueba su inscripción.
// Lo llama el disparador de la base (pg_net) al pasar solicitudes_conductor.estado a 'aprobada'.
// Body: { solicitud_id: uuid }   Cabecera: x-domix-secret (WEBHOOK_SECRET)
import { CORS, json, admin, enviarCorreo, SITE_URL } from '../_shared/comun.ts';
import { htmlConductorAprobado } from '../_shared/correos.ts';

const ETIQUETA: Record<string, string> = { taxi: 'taxista', placa_blanca: 'conductor de placa blanca', moto: 'mensajero en moto', bicicleta: 'mensajero en bicicleta' };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);
  const esperado = Deno.env.get('WEBHOOK_SECRET');
  if (!esperado || req.headers.get('x-domix-secret') !== esperado) return json({ ok: false, error: 'no_autorizado' }, 401);

  let body: { solicitud_id?: string };
  try { body = await req.json(); } catch { return json({ ok: false, error: 'json_invalido' }, 400); }
  if (!body.solicitud_id) return json({ ok: false, error: 'falta_solicitud_id' }, 400);

  const db = admin();
  const { data: s } = await db.from('solicitudes_conductor').select('nombre,email,tipo,estado').eq('id', body.solicitud_id).maybeSingle();
  if (!s || s.estado !== 'aprobada') return json({ ok: true, omitido: 'no_aprobada' });
  if (!s.email) return json({ ok: true, omitido: 'sin_correo' });

  const { data: cfg } = await db.from('app_config').select('value').eq('key', 'wallet_modo').maybeSingle();
  const wallet = cfg?.value === 'on' && (s.tipo === 'taxi' || s.tipo === 'placa_blanca');
  const html = htmlConductorAprobado({ nombre: s.nombre, categoria: ETIQUETA[s.tipo] || 'conductor', app: 'https://app.domixmensajeria.com', sitio: SITE_URL, wallet, tipo: s.tipo });
  const r = await enviarCorreo(s.email, 'Tu inscripción en Domix fue aprobada', html, 'Tu inscripción en Domix fue aprobada. Entra a https://app.domixmensajeria.com con tu celular: te llega un código por SMS.');
  return json({ ok: true, enviado: !!(r as { ok?: boolean })?.ok });
});
