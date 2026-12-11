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
  const { data: s } = await db.from('solicitudes_conductor').select('nombre,telefono,email,tipo,estado').eq('id', body.solicitud_id).maybeSingle();
  if (!s || s.estado !== 'aprobada') return json({ ok: true, omitido: 'no_aprobada' });

  const { data: cfg } = await db.from('app_config').select('value').eq('key', 'wallet_modo').maybeSingle();
  const wallet = cfg?.value === 'on' && (s.tipo === 'taxi' || s.tipo === 'placa_blanca');
  let correoEnviado = false;
  if (s.email) {
    const html = htmlConductorAprobado({ nombre: s.nombre, categoria: ETIQUETA[s.tipo] || 'conductor', app: 'https://app.domixmensajeria.com', sitio: SITE_URL, wallet, tipo: s.tipo });
    const r = await enviarCorreo(s.email, 'Tu inscripción en Domix fue aprobada', html, 'Tu inscripción en Domix fue aprobada. Entra a https://app.domixmensajeria.com con tu celular: te llega un código por SMS.');
    correoEnviado = !!(r as { ok?: boolean })?.ok;
  }

  let waEnviado = false;
  const waPhoneId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
  const waToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
  const tel10 = String(s.telefono || '').replace(/\D/g, '').slice(-10);
  if (waPhoneId && waToken && tel10.length === 10) {
    try {
      const waRes = await fetch(`https://graph.facebook.com/v21.0/${waPhoneId}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${waToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: `57${tel10}`,
          type: 'text',
          text: {
            body: `¡Hola ${s.nombre}! Tu solicitud en Domix Mensajería fue APROBADA como ${ETIQUETA[s.tipo] || 'conductor'}. Ya puedes iniciar sesión en https://app.domixmensajeria.com con tu celular.`,
          },
        }),
      });
      waEnviado = waRes.ok;
    } catch { /* no bloquear respuesta */ }
  }

  return json({ ok: true, enviado: correoEnviado, whatsapp: waEnviado });
});
