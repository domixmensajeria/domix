import { horarioComercial } from './horario';
import { avisarLlegada, avisarViaje, leerViaje, type EventoViaje } from './caliAvisos';
import { normTel, telefonoValido } from '@domix/core';
import { Hono } from 'hono';
import { sendWelcomeEmailByRole } from './emailSequences';
import {
  buildSecuenciaReminderParams,
  sendNotificationCascade,
  sendOtpNotificationCascade,
} from './notifications';
import {
  dbConfigValue,
  dbCount,
  dbDelete,
  dbInsert,
  dbRpc,
  dbSelect,
  dbUpdate,
  escapeHtml,
  formatCop,
  numericCode,
  randomTokenHex,
  renderDomixEmail,
  sendResendEmail,
  sha256Hex,
  storageCreateSignedUploadUrl,
  storageListObjects,
  toE164,
  verifyWebhookSecret,
} from './supabaseRest';
import { processWompiCheckout, processWompiWebhook } from './wompi';

const DIAS_RECORDAR = 365;
const MAX_ENVIOS_HORA = 5;
const CODIGO_MIN_VIDA = 10;
const MAX_INTENTOS_CODIGO = 5;
const MAX_SMS_HORA = 150;
const MAX_SMS_DIA = 600;
const MAX_INTENTOS_PROVISIONAL = 10;
const MAX_INTENTOS_CORREO = 5;

const DOCS_REQUERIDOS: Record<string, string[]> = {
  placa_blanca: [
    'cedula',
    'licencia',
    'soat',
    'tarjeta_propiedad',
    'tecnomecanica',
    'extracto_contrato',
    'selfie',
  ],
  motorraton: ['cedula', 'licencia', 'soat', 'tarjeta_propiedad', 'tecnomecanica', 'selfie'],
  camioneta_platon: ['cedula', 'licencia', 'soat', 'tarjeta_propiedad', 'tecnomecanica', 'selfie'],
  moto: ['cedula', 'licencia', 'soat', 'tarjeta_propiedad', 'selfie'],
  bicicleta: ['cedula', 'selfie'],
};

const ETIQUETA_CONDUCTOR: Record<string, string> = {
  placa_blanca: 'Placa blanca · Cali',
  motorraton: 'Motorraton',
  camioneta_platon: 'Camioneta de platon · Encomiendas',
  moto: 'Moto',
  bicicleta: 'Bicicleta',
};

type HandlerResult = { status: number; body: Record<string, unknown> };

async function activatePendingOrders(env: Env, tel10: string): Promise<string[]> {
  const desde = new Date(Date.now() - 30 * 60_000).toISOString();

  const pend = await dbSelect<{ id: string; tracking_code: string; contact_phone: string }>(
    env,
    'service_requests',
    `status=eq.pending_verification&created_at=gte.${encodeURIComponent(desde)}&select=id,tracking_code,contact_phone&limit=100`,
  );
  const mine = pend.filter((r) => normTel(r.contact_phone) === tel10);
  if (mine.length) {
    const idList = mine.map((r) => r.id).join(',');
    await dbUpdate(env, 'service_requests', `id=in.(${idList})&status=eq.pending_verification`, {
      status: 'requested',
    });
  }

  const caliRes = await dbSelect<{ id: string; pasajero_telefono: string }>(
    env,
    'cali_reservas',
    `estado=eq.por_verificar&metodo_pago=neq.wompi&created_at=gte.${encodeURIComponent(desde)}&select=id,pasajero_telefono&limit=100`,
  );
  const myRes = caliRes.filter((r) => normTel(r.pasajero_telefono) === tel10);
  if (myRes.length) {
    await dbUpdate(
      env,
      'cali_reservas',
      `id=in.(${myRes.map((r) => r.id).join(',')})&estado=eq.por_verificar`,
      { estado: 'confirmada' },
    );
  }

  const caliEnc = await dbSelect<{ id: string; remitente_telefono: string }>(
    env,
    'cali_encomiendas',
    `estado=eq.por_verificar&created_at=gte.${encodeURIComponent(desde)}&select=id,remitente_telefono&limit=100`,
  );
  const myEnc = caliEnc.filter((r) => normTel(r.remitente_telefono) === tel10);
  if (myEnc.length) {
    await dbUpdate(
      env,
      'cali_encomiendas',
      `id=in.(${myEnc.map((r) => r.id).join(',')})&estado=eq.por_verificar`,
      { estado: 'pendiente' },
    );
  }

  return mine.map((p) => p.tracking_code);
}

async function sendClientWelcomeEmail(env: Env, tel10: string): Promise<void> {
  try {
    const clientes = await dbSelect<{ nombre?: string; email?: string; bienvenida_at?: string }>(
      env,
      'clientes',
      `phone10=eq.${tel10}&select=nombre,email,bienvenida_at&limit=1`,
    );
    const cli = clientes[0];
    if (cli?.bienvenida_at || !cli?.email) return;
    const site = env.SITE_URL || 'https://domixmensajeria.com';
    const r = await sendResendEmail(env, {
      to: cli.email,
      subject: '¡Bienvenido a Domix! Tu cuenta esta lista',
      html: renderDomixEmail({
        eyebrow: 'Cuenta verificada',
        title: `¡Hola${cli.nombre ? ', ' + cli.nombre : ''}!`,
        bodyHtml:
          'Tu cuenta de Domix Mensajeria ya esta lista para pedir domicilios, mandados y viajes a Cali.',
        ctaLabel: 'Pedir servicio en Domix',
        ctaUrl: site,
      }),
      text: `Tu cuenta de Domix ya esta lista. Entra a ${site}`,
    });
    if (r.ok) {
      await dbUpdate(env, 'clientes', `phone10=eq.${tel10}`, {
        bienvenida_at: new Date().toISOString(),
      });
    }
  } catch {
    // Welcome email failure must never break phone verification
  }
}

async function issueDeviceToken(
  env: Env,
  tel10: string,
  dispositivo?: string,
): Promise<HandlerResult> {
  const token = randomTokenHex(32);
  await dbInsert(env, 'telefonos_verificados', {
    phone10: tel10,
    token_hash: await sha256Hex(token),
    dispositivo: String(dispositivo ?? '').slice(0, 120) || null,
    expires_at: new Date(Date.now() + DIAS_RECORDAR * 86_400_000).toISOString(),
  });
  const pedidos = await activatePendingOrders(env, tel10);
  await sendClientWelcomeEmail(env, tel10);
  return { status: 200, body: { ok: true, token, dias: DIAS_RECORDAR, pedidos } };
}

/**
 * Shared phone OTP flow used by `/api/sms/*` and `/functions/v1/verificar-telefono`.
 */
export async function handleVerificarTelefono(
  env: Env,
  b: Record<string, unknown>,
): Promise<HandlerResult> {
  const rawTel = String(b.telefono ?? b.phone ?? '');
  const tel10 = normTel(rawTel);
  const e164 = toE164(rawTel);
  if (!telefonoValido(tel10) || !e164) {
    return { status: 400, body: { ok: false, error: 'celular_invalido' } };
  }

  const accion = String(b.accion ?? '');
  const [modo, pruebasRaw, aplicaRes] = await Promise.all([
    dbConfigValue(env, 'verificacion_sms'),
    dbConfigValue(env, 'verificacion_pruebas'),
    dbRpc<boolean>(env, 'verificacion_aplica', { p_phone: rawTel }),
  ]);

  const activa = aplicaRes.data === true;
  if (!activa) {
    const pedidos = await activatePendingOrders(env, tel10);
    return { status: 200, body: { ok: true, omitido: true, pedidos } };
  }

  const enListaPruebas = String(pruebasRaw ?? '')
    .replace(/[^0-9,]/g, '')
    .split(',')
    .includes(tel10);

  if ((modo ?? 'off') === 'provisional' && !enListaPruebas) {
    const esperado = String(
      (await dbConfigValue(env, 'verificacion_codigo_provisional')) ?? '1234',
    );
    if (accion === 'enviar') {
      return {
        status: 200,
        body: { ok: true, provisional: true, pista: esperado, longitud: esperado.length },
      };
    }
    if (accion === 'comprobar') {
      const desde = new Date(Date.now() - 3_600_000).toISOString();
      const cnt = await dbCount(
        env,
        'verificacion_envios',
        `phone10=eq.${tel10}&created_at=gte.${encodeURIComponent(desde)}&select=id`,
      );
      if (cnt >= MAX_INTENTOS_PROVISIONAL) {
        return { status: 429, body: { ok: false, error: 'demasiados_envios' } };
      }
      await dbInsert(env, 'verificacion_envios', { phone10: tel10 });
      const code = String(b.codigo ?? b.code ?? '').replace(/\D/g, '');
      if (code !== esperado)
        return { status: 400, body: { ok: false, error: 'codigo_incorrecto' } };
      return issueDeviceToken(env, tel10, String(b.dispositivo ?? ''));
    }
    return { status: 400, body: { ok: false, error: 'accion_desconocida' } };
  }

  if (accion === 'enviar') {
    const hace1h = new Date(Date.now() - 3_600_000).toISOString();
    const hace1d = new Date(Date.now() - 86_400_000).toISOString();
    const [phoneCount, hCount, dCount] = await Promise.all([
      dbCount(
        env,
        'verificacion_envios',
        `phone10=eq.${tel10}&created_at=gte.${encodeURIComponent(hace1h)}&select=id`,
      ),
      dbCount(env, 'verificacion_envios', `created_at=gte.${encodeURIComponent(hace1h)}&select=id`),
      dbCount(env, 'verificacion_envios', `created_at=gte.${encodeURIComponent(hace1d)}&select=id`),
    ]);
    if (phoneCount >= MAX_ENVIOS_HORA)
      return { status: 429, body: { ok: false, error: 'demasiados_envios' } };
    if (hCount >= MAX_SMS_HORA || dCount >= MAX_SMS_DIA) {
      return { status: 429, body: { ok: false, error: 'servicio_ocupado' } };
    }

    const codigo = numericCode(6);
    const canalPreferido = b.canal === 'sms' ? 'sms' : b.canal === 'whatsapp' ? 'whatsapp' : 'auto';
    // OTP_CANAL='sms' mientras Meta acepte los códigos por WhatsApp sin entregarlos.
    const smsPrimero = env.OTP_CANAL === 'sms' && canalPreferido === 'auto';
    let otpRes = await sendOtpNotificationCascade(env, {
      e164Phone: e164,
      codigo,
      preferredChannel: smsPrimero ? 'sms' : canalPreferido,
    });
    // Si el SMS principal falla, queda WhatsApp como respaldo.
    if (!otpRes.ok && smsPrimero) {
      otpRes = await sendOtpNotificationCascade(env, {
        e164Phone: e164,
        codigo,
        preferredChannel: 'whatsapp',
      });
    }
    if (!otpRes.ok) {
      console.warn('otp_no_enviado', JSON.stringify(otpRes.attempts).replace(/\d{7,}/g, '***'));
      return {
        status: 502,
        body: { ok: false, error: 'otp_no_enviado', attempts: otpRes.attempts },
      };
    }
    await Promise.all([
      dbInsert(env, 'codigos_sms', {
        phone10: tel10,
        code_hash: await sha256Hex(codigo),
        expires_at: new Date(Date.now() + CODIGO_MIN_VIDA * 60_000).toISOString(),
      }),
      dbInsert(env, 'verificacion_envios', { phone10: tel10 }),
    ]);
    return { status: 200, body: { ok: true, longitud: 6, canal: otpRes.canal } };
  }

  if (accion === 'comprobar') {
    const codigo = String(b.codigo ?? b.code ?? '').replace(/\D/g, '');
    if (codigo.length < 4) return { status: 400, body: { ok: false, error: 'codigo_invalido' } };

    const nowIso = encodeURIComponent(new Date().toISOString());
    const rows = await dbSelect<{ id: number; code_hash: string; intentos: number }>(
      env,
      'codigos_sms',
      `phone10=eq.${tel10}&usado=eq.false&expires_at=gt.${nowIso}&order=created_at.desc&select=id,code_hash,intentos&limit=1`,
    );
    const row = rows[0];
    if (!row) return { status: 400, body: { ok: false, error: 'codigo_vencido' } };
    if (row.intentos >= MAX_INTENTOS_CODIGO) {
      return { status: 429, body: { ok: false, error: 'demasiados_intentos' } };
    }
    if (row.code_hash !== (await sha256Hex(codigo))) {
      await dbUpdate(env, 'codigos_sms', `id=eq.${row.id}`, { intentos: row.intentos + 1 });
      return { status: 400, body: { ok: false, error: 'codigo_incorrecto' } };
    }
    await dbUpdate(env, 'codigos_sms', `id=eq.${row.id}`, { usado: true });
    return issueDeviceToken(env, tel10, String(b.dispositivo ?? ''));
  }

  return { status: 400, body: { ok: false, error: 'accion_desconocida' } };
}

function nuevoTicket(): string {
  return 'INS-' + randomTokenHex(4).toUpperCase().slice(0, 6);
}

async function sendApplicationEmailCode(env: Env, ticket: string, email: string, nombre: string) {
  const codigo = numericCode(6);
  await dbUpdate(env, 'solicitudes_conductor', `ticket=eq.${encodeURIComponent(ticket)}`, {
    email_codigo_hash: await sha256Hex(`${codigo}:${ticket}`),
    email_codigo_exp: new Date(Date.now() + 30 * 60_000).toISOString(),
    email_intentos: 0,
    email_confirmado: false,
  });
  return sendResendEmail(env, {
    to: email,
    subject: `${codigo} es tu codigo de Domix`,
    html: renderDomixEmail({
      eyebrow: 'Confirma tu correo',
      title: 'Tu codigo de verificacion',
      bodyHtml: `<p>Hola <b>${escapeHtml(nombre)}</b>, escribe este codigo en Domix para continuar:</p>
        <p style="font-size:28px;font-weight:800;letter-spacing:.14em;margin:16px 0;color:#111827">${codigo}</p>
        <p style="color:#6B7280;font-size:13px">Vence en 30 minutos.</p>`,
    }),
    text: `Tu codigo de Domix es ${codigo}. Vence en 30 minutos.`,
  });
}

export const edgeFunctionRoutes = new Hono<{ Bindings: Env }>();

edgeFunctionRoutes.post('/verificar-telefono', async (c) => {
  const b = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return c.json({ ok: false, error: 'json_invalido' }, 400);
  const res = await handleVerificarTelefono(c.env, b);
  return c.json(res.body, res.status as 200);
});

edgeFunctionRoutes.post('/wompi-firma', async (c) => {
  const b = (await c.req.json().catch(() => null)) as {
    reference?: string;
    tracking_code?: string;
  } | null;
  if (!b) return c.json({ ok: false, error: 'json_invalido' }, 400);
  const res = await processWompiCheckout(c.env, b);
  return c.json(res.body, res.status as 200);
});

edgeFunctionRoutes.post('/wompi-webhook', async (c) => {
  const raw = await c.req.json().catch(() => null);
  const res = await processWompiWebhook(c.env, raw, c.req.header('x-event-checksum'));
  return c.json(res.body, res.status as 200);
});

edgeFunctionRoutes.post('/registro-conductor', async (c) => {
  const b = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return c.json({ ok: false, error: 'json_invalido' }, 400);

  const accion = String(b.accion ?? b.action ?? '');
  const exigeCorreo = (await dbConfigValue(c.env, 'registro_exige_correo')) === 'on';

  if (accion === 'config') {
    return c.json({ ok: true, exige_correo: exigeCorreo });
  }

  if (accion === 'estado') {
    const ticket = String(b.ticket ?? '')
      .toUpperCase()
      .trim();
    const rows = await dbSelect<{
      ticket: string;
      estado: string;
      tipo: string;
      nombre: string;
      telefono: string;
      notas: string | null;
      enviada_at: string | null;
      revisada_at: string | null;
    }>(
      c.env,
      'solicitudes_conductor',
      `ticket=eq.${encodeURIComponent(ticket)}&select=ticket,estado,tipo,nombre,telefono,notas,enviada_at,revisada_at&limit=1`,
    );
    const s = rows[0];
    if (!s || normTel(s.telefono) !== normTel(String(b.telefono ?? ''))) {
      return c.json({ ok: false, error: 'no_encontrada' }, 404);
    }
    return c.json({
      ok: true,
      ticket: s.ticket,
      estado: s.estado,
      tipo: s.tipo,
      nombre: s.nombre,
      notas: s.notas,
      enviada_at: s.enviada_at,
      revisada_at: s.revisada_at,
    });
  }

  if (accion === 'codigo_correo') {
    const email = String(b.email ?? '')
      .trim()
      .toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return c.json({ ok: false, error: 'correo_invalido' }, 400);
    }
    const hace1h = new Date(Date.now() - 3_600_000).toISOString();
    const cnt = await dbCount(
      c.env,
      'codigos_registro',
      `destino=eq.${encodeURIComponent(email)}&created_at=gte.${encodeURIComponent(hace1h)}&select=id`,
    );
    if (cnt >= 5) return c.json({ ok: false, error: 'demasiados_envios' }, 429);
    const codigo = numericCode(6);
    await dbInsert(c.env, 'codigos_registro', {
      destino: email,
      code_hash: await sha256Hex(`${codigo}:${email}`),
      expires_at: new Date(Date.now() + 30 * 60_000).toISOString(),
    });
    const nombre =
      String(b.nombre ?? '')
        .trim()
        .split(/\s+/)[0] || 'conductor';
    const mail = await sendResendEmail(c.env, {
      to: email,
      subject: `${codigo} es tu codigo de Domix`,
      html: renderDomixEmail({
        eyebrow: 'Confirma tu correo',
        title: 'Tu codigo de verificacion',
        bodyHtml: `<p>Hola <b>${escapeHtml(nombre)}</b>, usa este codigo en Domix:</p>
          <p style="font-size:28px;font-weight:800;letter-spacing:.14em;margin:16px 0">${codigo}</p>`,
      }),
      text: `Tu codigo de Domix es ${codigo}. Vence en 30 minutos.`,
    });
    return mail.ok
      ? c.json({ ok: true })
      : c.json({ ok: false, error: 'correo_no_enviado', detalle: mail.error }, 502);
  }

  if (accion === 'comprobar_correo') {
    const email = String(b.email ?? '')
      .trim()
      .toLowerCase();
    const rows = await dbSelect<{
      id: number;
      code_hash: string;
      expires_at: string;
      intentos: number;
    }>(
      c.env,
      'codigos_registro',
      `destino=eq.${encodeURIComponent(email)}&verificado_at=is.null&order=created_at.desc&limit=1`,
    );
    const row = rows[0];
    if (!row || new Date(row.expires_at).getTime() < Date.now()) {
      return c.json({ ok: false, error: 'codigo_vencido' }, 400);
    }
    if (row.intentos >= MAX_INTENTOS_CORREO) {
      return c.json({ ok: false, error: 'demasiados_intentos' }, 429);
    }
    const intento = await sha256Hex(`${String(b.codigo ?? '').replace(/\D/g, '')}:${email}`);
    if (intento !== row.code_hash) {
      await dbUpdate(c.env, 'codigos_registro', `id=eq.${row.id}`, { intentos: row.intentos + 1 });
      return c.json({ ok: false, error: 'codigo_incorrecto' }, 400);
    }
    const token = randomTokenHex(32);
    await dbUpdate(c.env, 'codigos_registro', `id=eq.${row.id}`, {
      token_hash: await sha256Hex(token),
      verificado_at: new Date().toISOString(),
    });
    return c.json({ ok: true, token });
  }

  if (accion === 'iniciar_rapido' || accion === 'iniciar') {
    const tipo = String(b.tipo ?? '');
    const requeridos = DOCS_REQUERIDOS[tipo];
    if (!requeridos) return c.json({ ok: false, error: 'tipo_invalido' }, 400);

    const partes = String(b.nombre ?? '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const nombre =
      accion === 'iniciar' ? String(b.nombre ?? '').trim() : (partes[0] ?? '').slice(0, 60);
    const apellido =
      accion === 'iniciar'
        ? String(b.apellido ?? '').trim()
        : partes.slice(1).join(' ').slice(0, 60);
    const tel = normTel(String(b.telefono ?? ''));
    const clave = String(b.clave ?? '');
    if (nombre.length < 2) return c.json({ ok: false, error: 'nombre_invalido' }, 400);
    if (!/^3\d{9}$/.test(tel)) return c.json({ ok: false, error: 'celular_invalido' }, 400);

    const canal = b.canal === 'sms' || b.canal === 'correo' ? b.canal : null;
    let emailVerificado: string | null =
      String(b.email ?? '')
        .trim()
        .toLowerCase() || null;
    let filaCodigo: number | null = null;
    if (canal === 'sms') {
      const okRows = await dbSelect<{ id: string }>(
        c.env,
        'telefonos_verificados',
        `phone10=eq.${tel}&token_hash=eq.${await sha256Hex(String(b.token ?? ''))}&revoked_at=is.null&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=id&limit=1`,
      );
      if (!okRows.length) return c.json({ ok: false, error: 'verificacion_invalida' }, 401);
    } else if (canal === 'correo') {
      const em = String(b.email ?? '')
        .trim()
        .toLowerCase();
      const rows = await dbSelect<{ id: number }>(
        c.env,
        'codigos_registro',
        `destino=eq.${encodeURIComponent(em)}&token_hash=eq.${await sha256Hex(String(b.token ?? ''))}&verificado_at=not.is.null&usado_at=is.null&select=id&limit=1`,
      );
      if (!rows[0]) return c.json({ ok: false, error: 'verificacion_invalida' }, 401);
      emailVerificado = em;
      filaCodigo = rows[0].id;
    } else if (clave.length < 6) {
      return c.json({ ok: false, error: 'clave_corta' }, 400);
    }

    const existing = await dbSelect<{ id: string }>(
      c.env,
      'profiles',
      `phone_number=eq.${tel}&select=id&limit=1`,
    );
    if (existing.length) return c.json({ ok: false, error: 'telefono_registrado' }, 409);

    const insProfile = await dbInsert<{ id: string }>(c.env, 'profiles', {
      phone_number: tel,
      first_name: nombre,
      last_name: apellido || null,
      role: 'courier',
      is_active: false,
      ...(emailVerificado ? { email: emailVerificado, email_confirmado: canal === 'correo' } : {}),
    });
    const profileId = insProfile.rows[0]?.id;
    if (!profileId) return c.json({ ok: false, error: 'no_se_pudo_crear' }, 500);

    const v = (b.vehiculo ?? {}) as Record<string, string | undefined>;
    const placa = String(v.placa ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    await dbInsert(c.env, 'courier_profiles', {
      id: profileId,
      document_id: String(b.cedula ?? '').replace(/\D/g, '') || null,
      is_active: false,
      status: 'offline',
    });
    if (clave.length >= 6) {
      await dbRpc(c.env, 'asignar_clave', { p_profile_id: profileId, p_clave: clave });
    }
    if (filaCodigo) {
      await dbUpdate(c.env, 'codigos_registro', `id=eq.${filaCodigo}`, {
        usado_at: new Date().toISOString(),
      });
    }
    if (tipo !== 'bicicleta' && placa) {
      await dbInsert(c.env, 'vehicles', {
        courier_id: profileId,
        vehicle_type: tipo,
        plate: placa,
        make:
          String(v.marca ?? '')
            .trim()
            .slice(0, 40) || null,
        model:
          String(v.modelo ?? '')
            .trim()
            .slice(0, 40) || null,
        is_active: false,
      });
    }

    const ticket = nuevoTicket();
    const sol = await dbInsert(c.env, 'solicitudes_conductor', {
      ticket,
      tipo,
      nombre,
      apellido: apellido || '',
      telefono: tel,
      cedula: String(b.cedula ?? '').replace(/\D/g, ''),
      vehiculo: placa ? { placa } : {},
      profile_id: profileId,
      estado: 'borrador',
      ...(emailVerificado ? { email: emailVerificado, email_confirmado: canal === 'correo' } : {}),
    });
    if (!sol.ok) return c.json({ ok: false, error: 'no_se_pudo_crear' }, 500);

    if (accion === 'iniciar') {
      const subidas: Record<string, { path: string; token: string }> = {};
      const entries = await Promise.all(
        requeridos.map(
          async (doc) =>
            [
              doc,
              await storageCreateSignedUploadUrl(
                c.env,
                'documentos',
                `solicitudes/${ticket}/${doc}-${Date.now()}`,
              ),
            ] as const,
        ),
      );
      for (const [doc, signed] of entries) {
        if (!signed) return c.json({ ok: false, error: 'storage' }, 500);
        subidas[doc] = signed;
      }
      return c.json({ ok: true, ticket, necesita_correo: exigeCorreo, requeridos, subidas });
    }

    return c.json({ ok: true, ticket, requeridos });
  }

  // actualizar / retomar / confirmar_correo / reenviar_correo / enviar
  const ticket = String(b.ticket ?? '')
    .toUpperCase()
    .trim();
  const rows = await dbSelect<Record<string, unknown>>(
    c.env,
    'solicitudes_conductor',
    `ticket=eq.${encodeURIComponent(ticket)}&limit=1`,
  );
  const s = rows[0];
  if (!s || normTel(String(s.telefono ?? '')) !== normTel(String(b.telefono ?? ''))) {
    return c.json({ ok: false, error: 'no_encontrada' }, 404);
  }
  const tipo = String(s.tipo ?? 'moto');
  const requeridos = DOCS_REQUERIDOS[tipo] ?? DOCS_REQUERIDOS.moto!;

  if (accion === 'retomar') {
    const archivos = await storageListObjects(c.env, 'documentos', `solicitudes/${ticket}`);
    const subidos = [
      ...new Set(archivos.map((a) => a.name.split('-')[0]!).filter((x) => requeridos.includes(x))),
    ];
    const subidas: Record<string, { path: string; token: string }> = {};
    if (b.subidas !== false && (s.estado === 'borrador' || s.estado === 'rechazada')) {
      const entries = await Promise.all(
        requeridos.map(
          async (doc) =>
            [
              doc,
              await storageCreateSignedUploadUrl(
                c.env,
                'documentos',
                `solicitudes/${ticket}/${doc}-${Date.now()}`,
              ),
            ] as const,
        ),
      );
      for (const [doc, signed] of entries) {
        if (!signed) return c.json({ ok: false, error: 'storage' }, 500);
        subidas[doc] = signed;
      }
    }
    return c.json({
      ok: true,
      ticket,
      estado: s.estado,
      tipo,
      nombre: s.nombre,
      apellido: s.apellido,
      cedula: s.cedula,
      email: s.email,
      email_confirmado: Boolean(s.email_confirmado),
      vehiculo: s.vehiculo ?? {},
      notas: s.notas,
      requeridos,
      subidos,
      subidas,
      necesita_correo: exigeCorreo,
    });
  }

  if (accion === 'actualizar') {
    if (s.estado === 'pendiente' || s.estado === 'aprobada') {
      return c.json({ ok: false, error: 'estado_invalido' }, 409);
    }
    const upd: Record<string, unknown> = { estado: 'borrador' };
    const d = (b.datos ?? {}) as Record<string, unknown>;
    if (d.apellido !== undefined) upd.apellido = String(d.apellido).trim().slice(0, 60);
    if (d.cedula !== undefined) upd.cedula = String(d.cedula).replace(/\D/g, '');
    if (d.email !== undefined) {
      upd.email =
        String(d.email ?? '')
          .trim()
          .toLowerCase() || null;
      upd.email_confirmado = false;
    }
    if (b.vehiculo) {
      const v = b.vehiculo as Record<string, string | undefined>;
      const placa = String(v.placa ?? '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
      upd.vehiculo = {
        placa: placa || null,
        marca: v.marca ?? null,
        modelo: v.modelo ?? null,
        anio: v.anio ?? null,
        color: v.color ?? null,
      };
      if (tipo !== 'bicicleta' && placa) {
        await dbDelete(c.env, 'vehicles', `courier_id=eq.${s.profile_id}&is_active=eq.false`);
        await dbInsert(c.env, 'vehicles', {
          courier_id: s.profile_id,
          vehicle_type: tipo,
          plate: placa,
          make: v.marca ?? null,
          model: v.modelo ?? null,
          year: parseInt(String(v.anio ?? ''), 10) || null,
          color: v.color ?? null,
          is_active: false,
        });
      }
    }
    await dbUpdate(c.env, 'solicitudes_conductor', `id=eq.${String(s.id)}`, upd);
    return c.json({ ok: true, necesita_correo: Boolean(exigeCorreo && upd.email) });
  }

  if (accion === 'confirmar_correo' || accion === 'reenviar_correo') {
    if (!s.email) return c.json({ ok: false, error: 'correo_requerido' }, 400);
    if (accion === 'reenviar_correo') {
      const mail = await sendApplicationEmailCode(c.env, ticket, String(s.email), String(s.nombre));
      return mail.ok
        ? c.json({ ok: true })
        : c.json({ ok: false, error: 'correo_no_enviado' }, 502);
    }
    if (s.email_confirmado) return c.json({ ok: true, ya_confirmado: true });
    if (Number(s.email_intentos ?? 0) >= MAX_INTENTOS_CORREO) {
      return c.json({ ok: false, error: 'demasiados_intentos' }, 429);
    }
    const intento = await sha256Hex(`${String(b.codigo ?? '').replace(/\D/g, '')}:${ticket}`);
    if (intento !== s.email_codigo_hash) {
      await dbUpdate(c.env, 'solicitudes_conductor', `id=eq.${s.id}`, {
        email_intentos: Number(s.email_intentos ?? 0) + 1,
      });
      return c.json({ ok: false, error: 'codigo_incorrecto' }, 400);
    }
    await Promise.all([
      dbUpdate(c.env, 'solicitudes_conductor', `id=eq.${s.id}`, {
        email_confirmado: true,
        email_codigo_hash: null,
        email_codigo_exp: null,
      }),
      dbUpdate(c.env, 'profiles', `id=eq.${s.profile_id}`, { email_confirmado: true }),
    ]);
    if (typeof s.email === 'string' && s.email) {
      const role = s.tipo === 'placa_blanca' ? 'placa_blanca' : 'repartidor';
      c.executionCtx.waitUntil(
        sendWelcomeEmailByRole(c.env, {
          email: s.email,
          role,
          nombre: typeof s.nombre === 'string' ? s.nombre : undefined,
        }).catch(() => null),
      );
    }
    return c.json({ ok: true });
  }

  if (accion === 'enviar') {
    if (s.estado === 'pendiente')
      return c.json({ ok: true, ticket, estado: 'pendiente', repetida: true });
    const archivos = await storageListObjects(c.env, 'documentos', `solicitudes/${ticket}`);
    const documentos: Record<string, string> = {};
    for (const f of archivos) {
      const doc = f.name.split('-')[0]!;
      if (requeridos.includes(doc)) documentos[doc] = `solicitudes/${ticket}/${f.name}`;
    }
    const faltan = requeridos.filter((d) => !documentos[d]);
    if (faltan.length) return c.json({ ok: false, error: 'faltan_documentos', faltan }, 400);

    await dbInsert(
      c.env,
      'courier_documents',
      Object.entries(documentos).map(([doc_type, path]) => ({
        courier_id: s.profile_id,
        doc_type,
        file_url: path,
        storage_path: path,
        status: 'pending',
      })),
    );
    await dbUpdate(c.env, 'solicitudes_conductor', `id=eq.${s.id}`, {
      estado: 'pendiente',
      documentos,
      enviada_at: new Date().toISOString(),
    });
    if (s.email) {
      await sendResendEmail(c.env, {
        to: String(s.email),
        subject: `Tu inscripcion en Domix · Ticket ${ticket}`,
        html: renderDomixEmail({
          eyebrow: 'Solicitud recibida',
          title: `¡Gracias, ${String(s.nombre)}!`,
          bodyHtml: `<p>Recibimos tu solicitud como <b>${escapeHtml(ETIQUETA_CONDUCTOR[tipo] ?? tipo)}</b> con ticket <b>${escapeHtml(ticket)}</b>.</p>`,
          ctaLabel: 'Ver estado',
          ctaUrl: `${c.env.APP_URL || 'https://app.domixmensajeria.com'}/registro`,
        }),
        text: `Domix · Ticket ${ticket} recibido.`,
      });
    }
    return c.json({ ok: true, ticket, estado: 'pendiente' });
  }

  return c.json({ ok: false, error: 'accion_desconocida' }, 400);
});

edgeFunctionRoutes.post('/notificar-conductor', async (c) => {
  if (!(await verifyWebhookSecret(c.env, c.req.header('x-domix-secret')))) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }
  const body = (await c.req.json().catch(() => null)) as { solicitud_id?: string } | null;
  if (!body?.solicitud_id) return c.json({ ok: false, error: 'falta_solicitud_id' }, 400);

  const rows = await dbSelect<{
    ticket: string | null;
    nombre: string;
    telefono: string;
    email: string | null;
    tipo: string;
    estado: string;
    notas: string | null;
  }>(
    c.env,
    'solicitudes_conductor',
    `id=eq.${encodeURIComponent(body.solicitud_id)}&select=ticket,nombre,telefono,email,tipo,estado,notas&limit=1`,
  );
  const s = rows[0];
  if (!s) return c.json({ ok: true, omitido: 'no_encontrada' });

  const portal = c.env.APP_URL || 'https://app.domixmensajeria.com';
  if (s.estado === 'aprobada') {
    const cascade = await sendNotificationCascade(c.env, {
      templateName: 'domix_conductor_aprobado',
      phone: s.telefono,
      email: s.email,
      alwaysEmail: Boolean(s.email),
      params: {
        driver_name: s.nombre,
        vehicle_category: ETIQUETA_CONDUCTOR[s.tipo] ?? s.tipo,
        portal_url: portal,
      },
    });
    return c.json({
      ok: true,
      enviado: cascade.ok,
      canal: cascade.canal,
      attempts: cascade.attempts,
    });
  }

  if (s.estado === 'rechazada' || s.estado === 'borrador') {
    const cascade = await sendNotificationCascade(c.env, {
      templateName: 'domix_conductor_revision_v2',
      phone: s.telefono,
      email: s.email,
      alwaysEmail: Boolean(s.email),
      params: {
        driver_name: s.nombre,
        ticket_code: s.ticket || body.solicitud_id.slice(0, 8).toUpperCase(),
        review_note:
          s.notas ||
          (s.estado === 'rechazada'
            ? 'Revisa las observaciones de tus documentos en el portal'
            : 'Completa tus documentos pendientes para enviar tu solicitud'),
        portal_url: `${portal}/registro`,
      },
    });
    return c.json({
      ok: true,
      enviado: cascade.ok,
      canal: cascade.canal,
      attempts: cascade.attempts,
    });
  }

  return c.json({ ok: true, omitido: s.estado });
});

async function formatSalidaMeta(env: Env, salidaId: number | null) {
  let routeLabel = 'Buenaventura <-> Cali';
  let scheduleLabel = 'Salida confirmada';
  let meetingPoint = 'Terminal / Muelle acordado';
  if (!salidaId) return { routeLabel, scheduleLabel, meetingPoint };

  const salidas = await dbSelect<{
    origen?: string;
    destino?: string;
    hora_programada?: string;
    placa?: string;
  }>(env, 'cali_salidas', `id=eq.${salidaId}&select=origen,destino,hora_programada,placa&limit=1`);
  const sal = salidas[0];
  if (sal?.origen && sal?.destino) {
    routeLabel = `${sal.origen} -> ${sal.destino}`;
    const basePoint =
      sal.origen === 'Buenaventura' ? 'Muelle El Pinal, Buenaventura' : 'Terminal de Cali';
    meetingPoint = sal.placa ? `${basePoint} · Placa ${sal.placa}` : basePoint;
  }
  if (sal?.hora_programada) {
    scheduleLabel = new Date(sal.hora_programada).toLocaleString('es-CO', {
      timeZone: 'America/Bogota',
      dateStyle: 'short',
      timeStyle: 'short',
    });
  }
  return { routeLabel, scheduleLabel, meetingPoint };
}

async function handleCaliReservaNotification(env: Env, id: string, evento: EventoViaje) {
  const v = await leerViaje(env, id);
  if (!v) return { status: 404, body: { ok: false, error: 'reserva_no_encontrada' } };
  return { status: 200, body: await avisarViaje(env, v, evento) };
}

async function handleCaliEncomiendaNotification(env: Env, encomiendaId: string) {
  const rows = await dbSelect<{
    id: number;
    tipo_ruta: string;
    remitente_nombre: string;
    remitente_telefono: string;
    remitente_email: string | null;
    destinatario_telefono: string;
    estado: string;
    codigo_entrega: string;
    aviso_fin_at: string | null;
  }>(
    env,
    'cali_encomiendas',
    `id=eq.${encodeURIComponent(encomiendaId)}&select=id,tipo_ruta,remitente_nombre,remitente_telefono,remitente_email,destinatario_telefono,estado,codigo_entrega,aviso_fin_at&limit=1`,
  );
  const enc = rows[0];
  if (!enc) return { status: 404, body: { ok: false, error: 'encomienda_no_encontrada' } };
  if (enc.estado === 'entregada' && enc.aviso_fin_at) {
    return { status: 200, body: { ok: true, omitido: 'ya_enviado' } };
  }

  const routeLabel =
    enc.tipo_ruta === 'traer_de_cali' ? 'Cali hacia Buenaventura' : 'Buenaventura hacia Cali';
  const cascade = await sendNotificationCascade(env, {
    templateName: 'domix_encomienda_cali_v3',
    phone: enc.remitente_telefono || enc.destinatario_telefono,
    email: enc.remitente_email,
    params: {
      guide_code: `ENC-${enc.id}`,
      route_label: routeLabel,
      parcel_status: enc.estado,
      delivery_code: enc.codigo_entrega || 'Confirmado',
    },
  });
  if (cascade.ok && enc.estado === 'entregada') {
    await dbUpdate(env, 'cali_encomiendas', `id=eq.${enc.id}`, {
      aviso_fin_at: new Date().toISOString(),
    });
  }
  return {
    status: 200,
    body: { ok: cascade.ok, canal: cascade.canal, attempts: cascade.attempts },
  };
}

/** Se publicó una salida del día que el pasajero estaba esperando. */
async function handleCaliInteresNotification(env: Env, interesId: string) {
  const rows = await dbSelect<{
    codigo: string;
    nombre: string;
    telefono: string;
    salida_id: number | null;
  }>(
    env,
    'cali_intereses',
    `id=eq.${encodeURIComponent(interesId)}&select=codigo,nombre,telefono,salida_id&limit=1`,
  );
  const i = rows[0];
  if (!i?.salida_id) return { status: 404, body: { ok: false, error: 'interes_no_encontrado' } };
  const meta = await formatSalidaMeta(env, i.salida_id);
  const cascade = await sendNotificationCascade(env, {
    templateName: 'domix_solicitud_estado_v3',
    phone: i.telefono,
    params: {
      recipient_name: i.nombre,
      reminder_topic: i.codigo,
      reminder_detail: `Ya hay carro ${meta.routeLabel}, ${meta.scheduleLabel}. Aparta tu puesto en domixmensajeria.com/cali`,
    },
  });
  return {
    status: 200,
    body: { ok: cascade.ok, canal: cascade.canal, attempts: cascade.attempts },
  };
}

async function handleCaliSalidaNotification(env: Env, salidaId: string) {
  return { status: 200, body: { ok: true, enviados: await avisarLlegada(env, salidaId) } };
}

async function handlePayoutNotification(env: Env, payoutId: string) {
  const rows = await dbSelect<{
    id: string;
    courier_id: string;
    amount: number;
    status: string;
    reference: string | null;
    notes: string | null;
  }>(
    env,
    'payouts',
    `id=eq.${encodeURIComponent(payoutId)}&select=id,courier_id,amount,status,reference,notes&limit=1`,
  );
  const p = rows[0];
  if (!p) return { status: 404, body: { ok: false, error: 'retiro_no_encontrado' } };

  const profs = await dbSelect<{
    first_name?: string;
    last_name?: string;
    phone_number?: string;
    email?: string;
  }>(
    env,
    'profiles',
    `id=eq.${encodeURIComponent(p.courier_id)}&select=first_name,last_name,phone_number,email&limit=1`,
  );
  const prof = profs[0];
  const driverName = [prof?.first_name, prof?.last_name].filter(Boolean).join(' ') || 'aliado';
  const statusMap: Record<string, string> = {
    paid: 'Consignado',
    approved: 'Aprobado',
    rejected: 'Rechazado',
    pending: 'En revision',
  };

  const cascade = await sendNotificationCascade(env, {
    templateName: 'domix_retiro_resuelto',
    phone: prof?.phone_number,
    email: prof?.email,
    alwaysEmail: Boolean(prof?.email),
    params: {
      driver_name: driverName,
      amount_cop: formatCop(Number(p.amount)),
      payout_status: statusMap[p.status] ?? p.status,
      reference_note: p.reference || p.notes || 'Revisar historial de ganancias',
    },
  });
  return {
    status: 200,
    body: { ok: cascade.ok, canal: cascade.canal, attempts: cascade.attempts },
  };
}

async function resolveCourierSummary(env: Env, courierId: string | null | undefined) {
  if (!courierId) return { driverName: 'Domiciliario Domix', vehicleInfo: 'Vehiculo Domix' };
  const [profRows, vehRows] = await Promise.all([
    dbSelect<{ first_name?: string; last_name?: string }>(
      env,
      'profiles',
      `id=eq.${encodeURIComponent(courierId)}&select=first_name,last_name&limit=1`,
    ),
    dbSelect<{ vehicle_type?: string; plate?: string }>(
      env,
      'vehicles',
      `courier_id=eq.${encodeURIComponent(courierId)}&is_active=eq.true&select=vehicle_type,plate&limit=1`,
    ),
  ]);
  const full = [profRows[0]?.first_name, profRows[0]?.last_name].filter(Boolean).join(' ');
  const driverName = full || 'Domiciliario Domix';
  const v = vehRows[0];
  const labelTipo = v?.vehicle_type
    ? (ETIQUETA_CONDUCTOR[v.vehicle_type] ?? v.vehicle_type)
    : 'Vehiculo';
  const vehicleInfo = v?.plate ? `${labelTipo} ${v.plate}` : labelTipo;
  return { driverName, vehicleInfo };
}

edgeFunctionRoutes.post('/notificar-viaje', async (c) => {
  if (!(await verifyWebhookSecret(c.env, c.req.header('x-domix-secret')))) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }
  const body = (await c.req.json().catch(() => null)) as {
    request_id?: string;
    cali_reserva_id?: string | number;
    cali_encomienda_id?: string | number;
    cali_salida_id?: string | number;
    cali_interes_id?: string | number;
    payout_id?: string;
    evento?:
      | 'confirmado'
      | 'asignado'
      | 'tracking'
      | 'entregado'
      | 'recordatorio'
      | 'confirmada'
      | 'abordado';
    status_label?: string;
    status_detail?: string;
    forzar?: boolean;
  } | null;

  if (body?.cali_reserva_id !== undefined && body?.cali_reserva_id !== null) {
    const res = await handleCaliReservaNotification(
      c.env,
      String(body.cali_reserva_id),
      body.evento === 'recordatorio' || body.evento === 'abordado' ? body.evento : 'confirmada',
    );
    return c.json(res.body, res.status as 200);
  }
  if (body?.cali_encomienda_id !== undefined && body?.cali_encomienda_id !== null) {
    const res = await handleCaliEncomiendaNotification(c.env, String(body.cali_encomienda_id));
    return c.json(res.body, res.status as 200);
  }
  if (body?.cali_salida_id !== undefined && body?.cali_salida_id !== null) {
    const res = await handleCaliSalidaNotification(c.env, String(body.cali_salida_id));
    return c.json(res.body, res.status as 200);
  }
  if (body?.cali_interes_id !== undefined && body?.cali_interes_id !== null) {
    const res = await handleCaliInteresNotification(c.env, String(body.cali_interes_id));
    return c.json(res.body, res.status as 200);
  }
  if (body?.payout_id) {
    const res = await handlePayoutNotification(c.env, body.payout_id);
    return c.json(res.body, res.status as 200);
  }

  if (!body?.request_id) return c.json({ ok: false, error: 'falta_request_id' }, 400);

  const rows = await dbSelect<Record<string, unknown>>(
    c.env,
    'service_requests',
    `id=eq.${encodeURIComponent(body.request_id)}&limit=1`,
  );
  const r = rows[0];
  if (!r) return c.json({ ok: false, error: 'pedido_no_encontrado' }, 404);
  if (r.is_demo) return c.json({ ok: true, omitido: 'demo' });

  const evento = body.evento ?? 'entregado';
  const site = c.env.SITE_URL || 'https://domixmensajeria.com';
  const trackingCode = String(r.tracking_code ?? '');
  const trackingUrl = `${site}/seguimiento/${trackingCode}`;
  const totalCop = formatCop(Number(r.price ?? 0) + Number(r.tip ?? 0));
  const phone = String(r.contact_phone ?? '');
  const email = r.cliente_email ? String(r.cliente_email) : null;

  if (evento === 'confirmado') {
    const pins = await dbSelect<{ pin?: string }>(
      c.env,
      'delivery_pins',
      `request_id=eq.${encodeURIComponent(String(r.id))}&select=pin&limit=1`,
    );
    const cascade = await sendNotificationCascade(c.env, {
      templateName: 'domix_pedido_confirmado_v2',
      phone,
      email,
      params: {
        tracking_code: trackingCode,
        total_cop: totalCop,
        pin_entrega: pins[0]?.pin ?? '0000',
        tracking_url: trackingUrl,
      },
    });
    return c.json({ ok: cascade.ok, canal: cascade.canal, attempts: cascade.attempts });
  }

  if (evento === 'asignado') {
    const courier = await resolveCourierSummary(c.env, r.courier_id ? String(r.courier_id) : null);
    const cascade = await sendNotificationCascade(c.env, {
      templateName: 'domix_conductor_asignado',
      phone,
      email,
      params: {
        tracking_code: trackingCode,
        driver_name: courier.driverName,
        vehicle_info: courier.vehicleInfo,
        tracking_url: trackingUrl,
      },
    });
    return c.json({ ok: cascade.ok, canal: cascade.canal, attempts: cascade.attempts });
  }

  if (evento === 'tracking') {
    const rawStatus = String(r.status ?? '');
    const statusLabelMap: Record<string, string> = {
      accepted: 'Domiciliario asignado',
      at_pickup: 'En punto de compra/recogida',
      picked_up: 'En ruta hacia tu destino',
      arriving: 'Cerca del punto de entrega',
    };
    const cascade = await sendNotificationCascade(c.env, {
      templateName: 'domix_tracking_estado',
      phone,
      email,
      params: {
        tracking_code: trackingCode,
        status_label: body.status_label || statusLabelMap[rawStatus] || rawStatus || 'En progreso',
        status_detail:
          body.status_detail ||
          `Recogida en ${String(r.pickup_address ?? 'origen')} hacia ${String(r.dropoff_address ?? 'destino')}`,
        tracking_url: trackingUrl,
      },
    });
    return c.json({ ok: cascade.ok, canal: cascade.canal, attempts: cascade.attempts });
  }

  if (r.status !== 'delivered') return c.json({ ok: false, error: 'aun_no_entregado' });
  if (r.trip_notificado_at && !body.forzar) return c.json({ ok: true, omitido: 'ya_enviado' });

  const cascade = await sendNotificationCascade(c.env, {
    templateName: 'domix_servicio_entregado',
    phone,
    email,
    params: {
      tracking_code: trackingCode,
      total_cop: totalCop,
      receipt_url: trackingUrl,
    },
  });
  if (cascade.ok) {
    await dbUpdate(c.env, 'service_requests', `id=eq.${String(r.id)}`, {
      trip_notificado_at: new Date().toISOString(),
    });
  }
  return c.json({ ok: cascade.ok, canal: cascade.canal, attempts: cascade.attempts });
});

edgeFunctionRoutes.get('/procesar-secuencias', async (c) => {
  const token = c.req.query('baja') ?? '';
  if (token.length < 16) return c.html('<h1>Enlace no valido</h1>', 400);
  const rows = await dbSelect<{ email?: string }>(
    c.env,
    'secuencia_correos',
    `baja_token=eq.${encodeURIComponent(token)}&select=email&limit=1`,
  );
  if (!rows[0]?.email) return c.html('<h1>Enlace no valido</h1>', 404);
  await dbInsert(c.env, 'correos_baja', { email: rows[0].email.toLowerCase() }, 'email');
  return c.html(
    '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Listo | Domix</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#0b0b0c;color:#f5f5f4;font-family:system-ui;text-align:center"><main style="padding:24px"><h1>Listo</h1><p>No te enviaremos más promociones. Tus tiquetes y recibos siguen llegando.</p><a href="https://domixmensajeria.com" style="color:#9ddb63">Volver a Domix</a></main>',
  );
});

edgeFunctionRoutes.post('/procesar-secuencias', async (c) => {
  if (!(await verifyWebhookSecret(c.env, c.req.header('x-domix-secret')))) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }
  // Ley 2300 de 2023: nada de promociones fuera de horario, domingos ni festivos.
  if (!horarioComercial(new Date())) return c.json({ ok: true, omitido: 'fuera_de_horario' });
  const nowIso = encodeURIComponent(new Date().toISOString());
  const rows = await dbSelect<{
    id: string;
    email: string;
    nombre: string | null;
    rol: string;
    paso: string;
    ref: string | null;
    baja_token: string;
  }>(
    c.env,
    'secuencia_correos',
    `enviado_at=is.null&omitido=eq.false&enviar_en=lte.${nowIso}&order=enviar_en.asc&limit=40`,
  );

  let enviados = 0;
  let omitidos = 0;
  let fallos = 0;
  const siteUrl = c.env.SITE_URL || 'https://domixmensajeria.com';
  const appUrl = c.env.APP_URL || 'https://app.domixmensajeria.com';

  for (const row of rows) {
    const emailLower = String(row.email || '').toLowerCase();
    const baja = await dbSelect<{ email: string }>(
      c.env,
      'correos_baja',
      `email=eq.${encodeURIComponent(emailLower)}&select=email&limit=1`,
    );
    if (baja[0]?.email) {
      await dbUpdate(c.env, 'secuencia_correos', `id=eq.${row.id}`, { omitido: true });
      omitidos++;
      continue;
    }

    let phone: string | null = null;
    if (String(row.paso).startsWith('terminar_') && row.ref) {
      const sols = await dbSelect<{ estado?: string; telefono?: string }>(
        c.env,
        'solicitudes_conductor',
        `id=eq.${encodeURIComponent(row.ref)}&select=estado,telefono&limit=1`,
      );
      if (!sols[0] || sols[0].estado !== 'borrador') {
        await dbUpdate(c.env, 'secuencia_correos', `id=eq.${row.id}`, { omitido: true });
        omitidos++;
        continue;
      }
      phone = sols[0].telefono ?? null;
    } else if (row.rol === 'cliente' && emailLower) {
      const clis = await dbSelect<{ phone10?: string }>(
        c.env,
        'clientes',
        `email=eq.${encodeURIComponent(emailLower)}&select=phone10&limit=1`,
      );
      phone = clis[0]?.phone10 ?? null;
    }

    // A los clientes solo se les escribe si autorizaron promociones.
    if (row.rol === 'cliente') {
      const permiso = await dbRpc<boolean>(c.env, 'acepta_promociones', {
        p_tel: phone,
        p_correo: emailLower,
      });
      if (!permiso.ok) continue; // sin respuesta no se envía, y se intenta después
      if (permiso.data !== true) {
        await dbUpdate(c.env, 'secuencia_correos', `id=eq.${row.id}`, { omitido: true });
        omitidos++;
        continue;
      }
    }

    const params = buildSecuenciaReminderParams({
      rol: row.rol,
      paso: row.paso,
      nombre: row.nombre,
      siteUrl,
      appUrl,
    });
    if (!params) {
      await dbUpdate(c.env, 'secuencia_correos', `id=eq.${row.id}`, { omitido: true });
      omitidos++;
      continue;
    }

    const cascade = await sendNotificationCascade(c.env, {
      templateName: 'domix_solicitud_estado_v3',
      phone,
      email: emailLower,
      alwaysEmail: true,
      unsubscribeUrl: `https://api.domixmensajeria.com/functions/v1/procesar-secuencias?baja=${encodeURIComponent(row.baja_token)}`,
      params,
    });
    if (cascade.ok) {
      await dbUpdate(c.env, 'secuencia_correos', `id=eq.${row.id}`, {
        enviado_at: new Date().toISOString(),
      });
      enviados++;
    } else {
      fallos++;
    }
  }

  return c.json({ ok: true, enviados, omitidos, fallos });
});

/** Avisa al equipo que alguien pidió copia, corrección o eliminación de sus datos. */
edgeFunctionRoutes.post('/notificar-datos', async (c) => {
  if (!(await verifyWebhookSecret(c.env, c.req.header('x-domix-secret')))) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }
  const body = (await c.req.json().catch(() => null)) as { id?: number } | null;
  const id = Number(body?.id);
  if (!Number.isInteger(id)) return c.json({ ok: false, error: 'falta_id' }, 400);
  const [s] = await dbSelect<{ codigo: string; tipo: string; verificado: boolean }>(
    c.env,
    'datos_solicitudes',
    `id=eq.${id}&select=codigo,tipo,verificado&limit=1`,
  );
  if (!s) return c.json({ ok: false, error: 'no_existe' }, 404);
  const r = await sendResendEmail(c.env, {
    to: c.env.EMAIL_OPERACIONES || 'domixmensajeriasas@gmail.com',
    subject: `Datos personales: ${s.tipo} (${s.codigo})`,
    text: `Llegó una solicitud de datos personales.\n\nCódigo: ${s.codigo}\nPide: ${s.tipo}\nCelular confirmado: ${s.verificado ? 'sí' : 'no'}\n\nRespóndela en máximo 15 días hábiles desde el panel: https://panel.domixmensajeria.com/datos`,
  });
  return c.json({ ok: r.ok }, r.ok ? 200 : 502);
});
