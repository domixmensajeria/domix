// Verificación del celular del cliente por SMS (Twilio Verify).
//
// Acciones (POST JSON):
//   { accion: 'enviar',    telefono }                  -> manda el código por SMS
//   { accion: 'comprobar', telefono, codigo, dispositivo? }
//        -> si es correcto: activa los pedidos pendientes de ese celular y
//           devuelve un token de dispositivo (válido 365 días, se renueva con el uso).
//
// Mientras app_config.verificacion_sms = 'off' responde { omitido: true } y
// activa cualquier pedido pendiente, para no bloquear a nadie.
import {
  CORS, json, admin, norm10, aE164, sha256Hex, tokenAleatorio, verifyEnviar, verifyComprobar,
} from '../_shared/comun.ts';

const DIAS_RECORDAR = 365;
const MAX_ENVIOS_HORA = 5;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);

  let b: Record<string, string>;
  try { b = await req.json(); } catch { return json({ ok: false, error: 'json_invalido' }, 400); }

  const db = admin();
  const tel10 = norm10(b.telefono);
  const e164 = aE164(b.telefono);
  if (tel10.length < 10 || !e164) return json({ ok: false, error: 'celular_invalido' }, 400);

  const { data: cfg } = await db.from('app_config').select('value').eq('key', 'verificacion_sms').maybeSingle();
  const activa = cfg?.value === 'on';

  const activarPendientes = async () => {
    // El celular se guarda como lo escribió el cliente ("315 792 4906"), así
    // que se compara normalizado en vez de con LIKE.
    const { data: pend } = await db
      .from('service_requests')
      .select('id, tracking_code, contact_phone')
      .eq('status', 'pending_verification')
      .gte('created_at', new Date(Date.now() - 30 * 60_000).toISOString())
      .limit(100);
    const ids = (pend ?? []).filter((r) => norm10(r.contact_phone) === tel10);
    if (!ids.length) return [];
    await db.from('service_requests').update({ status: 'requested' })
      .in('id', ids.map((r) => r.id)).eq('status', 'pending_verification');
    return ids;
  };

  if (!activa) {
    const activados = await activarPendientes();
    return json({ ok: true, omitido: true, pedidos: activados.map((p) => p.tracking_code) });
  }

  if (b.accion === 'enviar') {
    const desde = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from('verificacion_envios').select('id', { count: 'exact', head: true })
      .eq('phone10', tel10).gte('created_at', desde);
    if ((count ?? 0) >= MAX_ENVIOS_HORA) return json({ ok: false, error: 'demasiados_envios' }, 429);

    const r = await verifyEnviar(e164);
    if (!r.ok) return json({ ok: false, error: r.error }, r.error === 'twilio_no_configurado' ? 503 : 502);
    await db.from('verificacion_envios').insert({ phone10: tel10 });
    return json({ ok: true });
  }

  if (b.accion === 'comprobar') {
    const codigo = String(b.codigo ?? '').replace(/\D/g, '');
    if (codigo.length < 4) return json({ ok: false, error: 'codigo_invalido' }, 400);

    const r = await verifyComprobar(e164, codigo);
    if (!r.ok) return json({ ok: false, error: r.error ?? 'codigo_incorrecto' }, 400);

    const token = tokenAleatorio();
    await db.from('telefonos_verificados').insert({
      phone10: tel10,
      token_hash: await sha256Hex(token),
      dispositivo: String(b.dispositivo ?? '').slice(0, 120) || null,
      expires_at: new Date(Date.now() + DIAS_RECORDAR * 86400_000).toISOString(),
    });

    const activados = await activarPendientes();
    return json({ ok: true, token, dias: DIAS_RECORDAR, pedidos: activados.map((p) => p.tracking_code) });
  }

  return json({ ok: false, error: 'accion_desconocida' }, 400);
});
