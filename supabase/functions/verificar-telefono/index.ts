// Verificación del celular del cliente (Twilio Verify, o código provisional).
//
// Acciones (POST JSON):
//   { accion: 'enviar',    telefono }                  -> manda el código por SMS
//   { accion: 'comprobar', telefono, codigo, dispositivo? }
//        -> si es correcto: activa los pedidos pendientes de ese celular y
//           devuelve un token de dispositivo (válido 365 días, se renueva con el uso).
//
// app_config.verificacion_sms:
//   'off'         -> responde { omitido: true } y activa cualquier pedido pendiente
//   'pruebas'     -> SMS real solo para los celulares de app_config.verificacion_pruebas
//   'on'          -> SMS real para todos
//   'provisional' -> sin SMS: el código es app_config.verificacion_codigo_provisional
//                    (1234 por defecto), mientras Twilio aprueba el perfil de cumplimiento
import {
  CORS, json, admin, norm10, aE164, sha256Hex, tokenAleatorio, verifyEnviar, verifyComprobar, enviarCorreo, SITE_URL, inalambriaEnviar, codigoNumerico,
} from '../_shared/comun.ts';
import { htmlBienvenidaCliente } from '../_shared/correos.ts';

const DIAS_RECORDAR = 365;
const MAX_ENVIOS_HORA = 5;
const CODIGO_MIN_VIDA = 10;
const MAX_INTENTOS_CODIGO = 5;
// Tope global de SMS (cada uno cuesta): protege el saldo contra quien pruebe números al azar
const MAX_SMS_HORA = 150;
const MAX_SMS_DIA = 600;
const MAX_INTENTOS_PROVISIONAL = 10; // por hora y celular, para que 1234 no se pruebe a ciegas por fuerza bruta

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
  const modo = cfg?.value ?? 'off';
  const { data: aplica } = await db.rpc('verificacion_aplica', { p_phone: b.telefono });
  const activa = aplica === true;
  // Celulares de la lista de pruebas reciben SMS REAL aunque el modo sea 'provisional'
  const { data: cfgLista } = await db.from('app_config').select('value').eq('key', 'verificacion_pruebas').maybeSingle();
  const enLista = String(cfgLista?.value ?? '').replace(/[^0-9,]/g, '').split(',').includes(tel10);

  const activarPendientes = async () => {
    // El celular se guarda como lo escribió el cliente ('315 792 4906', '+57 315…'), así
    // que se compara normalizado en vez de con LIKE.
    const desde = new Date(Date.now() - 30 * 60_000).toISOString();

    const { data: pend } = await db
      .from('service_requests')
      .select('id, tracking_code, contact_phone')
      .eq('status', 'pending_verification')
      .gte('created_at', desde)
      .limit(100);
    const ids = (pend ?? []).filter((r) => norm10(r.contact_phone) === tel10);
    if (ids.length) {
      await db.from('service_requests').update({ status: 'requested' })
        .in('id', ids.map((r) => r.id)).eq('status', 'pending_verification');
    }

    // Viajes a Cali: el puesto apartado pasa a confirmado
    const { data: res } = await db.from('cali_reservas').select('id, pasajero_telefono')
      .eq('estado', 'por_verificar').gte('created_at', desde).limit(100);
    const mias = (res ?? []).filter((r) => norm10(r.pasajero_telefono) === tel10);
    if (mias.length) {
      await db.from('cali_reservas').update({ estado: 'confirmada' })
        .in('id', mias.map((r) => r.id)).eq('estado', 'por_verificar');
    }

    // Encomiendas a Buenaventura: quedan disponibles para asignar
    const { data: enc } = await db.from('cali_encomiendas').select('id, remitente_telefono')
      .eq('estado', 'por_verificar').gte('created_at', desde).limit(100);
    const encMias = (enc ?? []).filter((r) => norm10(r.remitente_telefono) === tel10);
    if (encMias.length) {
      await db.from('cali_encomiendas').update({ estado: 'pendiente' })
        .in('id', encMias.map((r) => r.id)).eq('estado', 'por_verificar');
    }
    return ids;
  };

  const emitirToken = async () => {
    const token = tokenAleatorio();
    await db.from('telefonos_verificados').insert({
      phone10: tel10,
      token_hash: await sha256Hex(token),
      dispositivo: String(b.dispositivo ?? '').slice(0, 120) || null,
      expires_at: new Date(Date.now() + DIAS_RECORDAR * 86400_000).toISOString(),
    });
    const activados = await activarPendientes();
    await bienvenida();
    return json({ ok: true, token, dias: DIAS_RECORDAR, pedidos: activados.map((p) => p.tracking_code) });
  };

  // Primera vez que este celular verifica: la cuenta ya existe (se creó con su primer pedido)
  // y, si dejó correo, recibe la bienvenida. Nunca puede romper la verificación.
  const bienvenida = async () => {
    try {
      const { data: c } = await db.from('clientes').select('nombre, email, bienvenida_at').eq('phone10', tel10).maybeSingle();
      if (c?.bienvenida_at) return;
      let email: string | null = c?.email ?? null;
      let nombre: string | null = c?.nombre ?? null;
      if (!email) {
        // El correo pudo quedar en un viaje o una encomienda de Cali
        const desde = new Date(Date.now() - 30 * 86400_000).toISOString();
        const { data: rs } = await db.from('cali_reservas').select('pasajero_nombre, pasajero_telefono, pasajero_email').gte('created_at', desde).not('pasajero_email', 'is', null).order('created_at', { ascending: false }).limit(50);
        const m = (rs ?? []).find((r) => norm10(r.pasajero_telefono) === tel10);
        if (m) { email = m.pasajero_email; nombre = nombre ?? m.pasajero_nombre; }
        else {
          const { data: es } = await db.from('cali_encomiendas').select('remitente_nombre, remitente_telefono, remitente_email').gte('created_at', desde).not('remitente_email', 'is', null).order('created_at', { ascending: false }).limit(50);
          const e2 = (es ?? []).find((r) => norm10(r.remitente_telefono) === tel10);
          if (e2) { email = e2.remitente_email; nombre = nombre ?? e2.remitente_nombre; }
        }
        if (email) await db.from('clientes').upsert({ phone10: tel10, nombre, email }, { onConflict: 'phone10' });
      }
      if (!email) return;
      const r = await enviarCorreo(email, '¡Bienvenido a Domix! Tu cuenta está lista', htmlBienvenidaCliente({ nombre, sitio: SITE_URL }),
        'Tu cuenta de Domix ya está lista. Pide tu primer servicio en ' + SITE_URL);
      if (r.ok) await db.from('clientes').update({ bienvenida_at: new Date().toISOString() }).eq('phone10', tel10);
    } catch (e) { console.warn('[verificar-telefono] bienvenida', e); }
  };

  if (!activa) {
    const activados = await activarPendientes();
    return json({ ok: true, omitido: true, pedidos: activados.map((p) => p.tracking_code) });
  }

  // ---- Código provisional (sin SMS) ----
  if (modo === 'provisional' && !enLista) {
    const { data: cod } = await db.from('app_config').select('value').eq('key', 'verificacion_codigo_provisional').maybeSingle();
    const esperado = String(cod?.value ?? '1234');

    if (b.accion === 'enviar') return json({ ok: true, provisional: true, pista: esperado, longitud: esperado.length });

    if (b.accion === 'comprobar') {
      const desde = new Date(Date.now() - 3600_000).toISOString();
      const { count } = await db.from('verificacion_envios').select('id', { count: 'exact', head: true })
        .eq('phone10', tel10).gte('created_at', desde);
      if ((count ?? 0) >= MAX_INTENTOS_PROVISIONAL) return json({ ok: false, error: 'demasiados_envios' }, 429);
      await db.from('verificacion_envios').insert({ phone10: tel10 });

      if (String(b.codigo ?? '').replace(/\D/g, '') !== esperado) return json({ ok: false, error: 'codigo_incorrecto' }, 400);
      return await emitirToken();
    }
    return json({ ok: false, error: 'accion_desconocida' }, 400);
  }

  // ---- SMS real (Twilio Verify) ----
  if (b.accion === 'enviar') {
    const desde = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from('verificacion_envios').select('id', { count: 'exact', head: true })
      .eq('phone10', tel10).gte('created_at', desde);
    if ((count ?? 0) >= MAX_ENVIOS_HORA) return json({ ok: false, error: 'demasiados_envios' }, 429);

    if (Deno.env.get('INALAMBRIA_API_KEY')) {
      const hace1h = new Date(Date.now() - 3600_000).toISOString();
      const hace1d = new Date(Date.now() - 86400_000).toISOString();
      const [{ count: h }, { count: d }] = await Promise.all([
        db.from('verificacion_envios').select('id', { count: 'exact', head: true }).gte('created_at', hace1h),
        db.from('verificacion_envios').select('id', { count: 'exact', head: true }).gte('created_at', hace1d),
      ]);
      if ((h ?? 0) >= MAX_SMS_HORA || (d ?? 0) >= MAX_SMS_DIA) {
        console.warn('[verificar-telefono] tope global de SMS alcanzado', { h, d });
        return json({ ok: false, error: 'servicio_ocupado' }, 429);
      }
      // Código propio por Inalambria: se guarda solo su hash y vence en 10 minutos.
      const codigo = codigoNumerico(6);
      const r = await inalambriaEnviar(e164, `${codigo} es tu código de Domix. Vence en ${CODIGO_MIN_VIDA} minutos. No lo compartas con nadie.

@domixmensajeria.com #${codigo}`);
      if (!r.ok) return json({ ok: false, error: r.error }, 502);
      await db.from('codigos_sms').insert({ phone10: tel10, code_hash: await sha256Hex(codigo), expires_at: new Date(Date.now() + CODIGO_MIN_VIDA * 60_000).toISOString() });
      await db.from('verificacion_envios').insert({ phone10: tel10 });
      return json({ ok: true, longitud: 6 });
    }

    const r = await verifyEnviar(e164);
    if (!r.ok) return json({ ok: false, error: r.error }, r.error === 'twilio_no_configurado' ? 503 : 502);
    await db.from('verificacion_envios').insert({ phone10: tel10 });
    return json({ ok: true, longitud: 4 });
  }

  if (b.accion === 'comprobar') {
    const codigo = String(b.codigo ?? '').replace(/\D/g, '');
    if (codigo.length < 4) return json({ ok: false, error: 'codigo_invalido' }, 400);

    if (Deno.env.get('INALAMBRIA_API_KEY')) {
      const { data: c } = await db.from('codigos_sms').select('id, code_hash, intentos')
        .eq('phone10', tel10).eq('usado', false).gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (!c) return json({ ok: false, error: 'codigo_vencido' }, 400);
      if (c.intentos >= MAX_INTENTOS_CODIGO) return json({ ok: false, error: 'demasiados_intentos' }, 429);
      if (c.code_hash !== await sha256Hex(codigo)) {
        await db.from('codigos_sms').update({ intentos: c.intentos + 1 }).eq('id', c.id);
        return json({ ok: false, error: 'codigo_incorrecto' }, 400);
      }
      await db.from('codigos_sms').update({ usado: true }).eq('id', c.id);
      return await emitirToken();
    }

    const r = await verifyComprobar(e164, codigo);
    if (!r.ok) return json({ ok: false, error: r.error ?? 'codigo_incorrecto' }, 400);
    return await emitirToken();
  }

  return json({ ok: false, error: 'accion_desconocida' }, 400);
});
