// Onboarding de conductores (taxi, placa blanca, moto, bicicleta) con ticket de inscripción.
//
// Acciones (POST JSON):
//   iniciar { tipo, nombre, apellido, telefono, email?, cedula, clave, vehiculo }
//        -> crea la solicitud (borrador) y el perfil INACTIVO, y devuelve el ticket
//           más una URL firmada de subida por cada documento requerido.
//   enviar  { ticket, telefono }
//        -> comprueba que los documentos estén subidos, registra los documentos,
//           pasa la solicitud a 'pendiente' (en revisión) y manda el correo del ticket.
//   estado  { ticket, telefono }
//        -> estado de la solicitud para que el conductor la consulte.
//
// El perfil nace con is_active=false: no puede iniciar sesión hasta que un admin
// apruebe (RPC aprobar_solicitud_conductor).
import { CORS, json, admin, norm10, enviarCorreo, sha256Hex, SITE_URL } from '../_shared/comun.ts';
import { esc } from '../_shared/recibo.ts';

type Tipo = 'taxi' | 'placa_blanca' | 'motorraton' | 'camioneta_platon' | 'moto' | 'bicicleta';

const DOCS_REQUERIDOS: Record<Tipo, string[]> = {
  taxi: ['cedula', 'licencia', 'soat', 'tarjeta_propiedad', 'tecnomecanica', 'tarjeta_operacion', 'selfie'],
  placa_blanca: ['cedula', 'licencia', 'soat', 'tarjeta_propiedad', 'tecnomecanica', 'selfie'],
  motorraton: ['cedula', 'licencia', 'soat', 'tarjeta_propiedad', 'tecnomecanica', 'selfie'],
  camioneta_platon: ['cedula', 'licencia', 'soat', 'tarjeta_propiedad', 'tecnomecanica', 'selfie'],
  moto: ['cedula', 'licencia', 'soat', 'tarjeta_propiedad', 'selfie'],
  bicicleta: ['cedula', 'selfie'],
};
const TIPO_VEHICULO: Record<Tipo, string> = { taxi: 'taxi', placa_blanca: 'placa_blanca', motorraton: 'motorraton', camioneta_platon: 'camioneta_platon', moto: 'moto', bicicleta: 'bicicleta' };
const ETIQUETA: Record<Tipo, string> = { taxi: 'Taxi urbano', placa_blanca: 'Placa blanca · Cali', motorraton: 'Motorratón', camioneta_platon: 'Camioneta de platón · Encomiendas', moto: 'Moto', bicicleta: 'Bicicleta' };
const BUCKET = 'documentos';

function nuevoTicket() {
  const a = crypto.getRandomValues(new Uint8Array(4));
  return 'INS-' + [...a].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase().slice(0, 6);
}

const MAX_INTENTOS_CORREO = 5;

async function exigeCorreo(db: ReturnType<typeof admin>) {
  const { data } = await db.from('app_config').select('value').eq('key', 'registro_exige_correo').maybeSingle();
  return data?.value === 'on';
}

/** Genera un código de 6 dígitos, guarda su hash y lo manda al correo del conductor. */
async function mandarCodigoCorreo(db: ReturnType<typeof admin>, ticket: string, email: string, nombre: string) {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  const codigo = String(n).padStart(6, '0');
  await db.from('solicitudes_conductor').update({
    email_codigo_hash: await sha256Hex(codigo + ':' + ticket),
    email_codigo_exp: new Date(Date.now() + 30 * 60_000).toISOString(),
    email_intentos: 0, email_confirmado: false,
  }).eq('ticket', ticket);
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#111">
    <h2 style="margin:0 0 4px">Domi<span style="color:#2F7A24">X</span> · Confirma tu correo</h2>
    <p>Hola ${esc(nombre)}, este es tu código para confirmar tu correo y seguir con tu inscripción:</p>
    <div style="background:#f4f4f3;border-radius:14px;padding:18px;text-align:center;margin:18px 0;font-size:34px;font-weight:800;letter-spacing:.3em">${codigo}</div>
    <p style="font-size:13px;color:#666">Vence en 30 minutos. Si no fuiste tú, ignora este mensaje.</p></div>`;
  return await enviarCorreo(email, `${codigo} es tu código de Domix`, html, `Tu código de Domix es ${codigo}. Vence en 30 minutos.`);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);

  let b: Record<string, any>;
  try { b = await req.json(); } catch { return json({ ok: false, error: 'json_invalido' }, 400); }

  const db = admin();

  if (b.accion === 'config') return json({ ok: true, exige_correo: await exigeCorreo(db) });

  /* ------------------------------------------------------------ estado */
  if (b.accion === 'estado') {
    const { data: s } = await db.from('solicitudes_conductor').select('ticket, estado, tipo, nombre, telefono, notas, enviada_at, revisada_at')
      .eq('ticket', String(b.ticket ?? '').toUpperCase().trim()).maybeSingle();
    if (!s || norm10(s.telefono) !== norm10(b.telefono)) return json({ ok: false, error: 'no_encontrada' }, 404);
    return json({ ok: true, ticket: s.ticket, estado: s.estado, tipo: s.tipo, nombre: s.nombre, notas: s.notas, enviada_at: s.enviada_at, revisada_at: s.revisada_at });
  }

  /* ------------------------------------------------------------ iniciar */
  if (b.accion === 'iniciar') {
    const tipo = b.tipo as Tipo;
    if (!DOCS_REQUERIDOS[tipo]) return json({ ok: false, error: 'tipo_invalido' }, 400);

    const nombre = String(b.nombre ?? '').trim();
    const apellido = String(b.apellido ?? '').trim();
    const tel = norm10(b.telefono);
    const cedula = String(b.cedula ?? '').replace(/\D/g, '');
    const email = String(b.email ?? '').trim().toLowerCase() || null;
    const clave = String(b.clave ?? '');
    const v = b.vehiculo ?? {};
    const placa = String(v.placa ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

    if (nombre.length < 2 || apellido.length < 2) return json({ ok: false, error: 'nombre_invalido' }, 400);
    if (tel.length !== 10 || !tel.startsWith('3')) return json({ ok: false, error: 'celular_invalido' }, 400);
    if (cedula.length < 6 || cedula.length > 12) return json({ ok: false, error: 'cedula_invalida' }, 400);
    const exige = await exigeCorreo(db);
    if (exige && !email) return json({ ok: false, error: 'correo_requerido' }, 400);
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ ok: false, error: 'correo_invalido' }, 400);
    if (clave.length < 6) return json({ ok: false, error: 'clave_corta' }, 400);
    if (tipo !== 'bicicleta' && !/^[A-Z]{3}\d{2}[A-Z0-9]$/.test(placa)) return json({ ok: false, error: 'placa_invalida' }, 400);
    const puestos = (tipo === 'placa_blanca' || tipo === 'motorraton') ? Math.min(Math.max(parseInt(v.puestos ?? '4', 10) || 4, 2), 8) : null;

    // Freno general contra inscripciones masivas
    const { count: recientes } = await db.from('solicitudes_conductor').select('id', { count: 'exact', head: true })
      .gte('created_at', new Date(Date.now() - 10 * 60_000).toISOString());
    if ((recientes ?? 0) > 40) return json({ ok: false, error: 'demasiadas_solicitudes' }, 429);

    // ¿Ya existe una cuenta con ese celular?
    const { data: perfil } = await db.from('profiles').select('id, role, is_active, phone_number').eq('phone_number', tel).maybeSingle();
    let profileId: string | null = null;
    let solicitudPrevia: any = null;

    if (perfil) {
      const { data: sp } = await db.from('solicitudes_conductor').select('*').eq('profile_id', perfil.id)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      solicitudPrevia = sp;
      if (perfil.is_active || perfil.role !== 'courier' || !sp) return json({ ok: false, error: 'telefono_registrado' }, 409);
      if (sp.estado === 'pendiente') return json({ ok: true, ya_enviada: true, ticket: sp.ticket, estado: sp.estado });
      if (sp.estado === 'aprobada') return json({ ok: false, error: 'telefono_registrado' }, 409);
      profileId = perfil.id; // borrador o rechazada: se reutiliza
    }

    if (email) {
      const { data: otro } = await db.from('profiles').select('id').ilike('email', email).maybeSingle();
      if (otro && otro.id !== profileId) return json({ ok: false, error: 'correo_registrado' }, 409);
    }

    // Perfil inactivo + credenciales + conductor
    if (!profileId) {
      const { data: nuevo, error: e1 } = await db.from('profiles').insert({
        phone_number: tel, first_name: nombre, last_name: apellido, email, role: 'courier', is_active: false,
      }).select('id').single();
      if (e1 || !nuevo) return json({ ok: false, error: 'no_se_pudo_crear' }, 500);
      profileId = nuevo.id;
      await db.from('courier_profiles').insert({ id: profileId, document_id: cedula, is_active: false, status: 'offline' });
    } else {
      await db.from('profiles').update({ first_name: nombre, last_name: apellido, email }).eq('id', profileId);
      await db.from('courier_profiles').update({ document_id: cedula }).eq('id', profileId);
      await db.from('vehicles').delete().eq('courier_id', profileId).eq('is_active', false);
      await db.from('courier_documents').delete().eq('courier_id', profileId).neq('status', 'approved');
    }
    await db.rpc('asignar_clave', { p_profile_id: profileId, p_clave: clave });

    if (tipo !== 'bicicleta') {
      await db.from('vehicles').insert({
        courier_id: profileId, vehicle_type: TIPO_VEHICULO[tipo], plate: placa,
        make: String(v.marca ?? '').trim().slice(0, 40) || null, model: String(v.modelo ?? '').trim().slice(0, 40) || null,
        year: parseInt(v.anio ?? '', 10) || null, color: String(v.color ?? '').trim().slice(0, 30) || null,
        seats: puestos, is_active: false,
      });
    }

    const vehiculo = { placa: placa || null, marca: v.marca ?? null, modelo: v.modelo ?? null, anio: v.anio ?? null, color: v.color ?? null, puestos };
    let ticket = solicitudPrevia?.ticket as string | undefined;
    if (solicitudPrevia) {
      await db.from('solicitudes_conductor').update({
        estado: 'borrador', tipo, nombre, apellido, telefono: tel, email, cedula, vehiculo, notas: null, email_confirmado: false,
      }).eq('id', solicitudPrevia.id);
    } else {
      ticket = nuevoTicket();
      const { error: e2 } = await db.from('solicitudes_conductor').insert({
        ticket, tipo, nombre, apellido, telefono: tel, email, cedula, vehiculo, profile_id: profileId, estado: 'borrador',
      });
      if (e2) return json({ ok: false, error: 'no_se_pudo_crear' }, 500);
    }

    if (exige && email) {
      const m = await mandarCodigoCorreo(db, ticket!, email, nombre);
      if (!m.ok) return json({ ok: false, error: 'correo_no_enviado', detalle: m.error }, 502);
    }

    // URL firmada de subida para cada documento requerido
    const subidas: Record<string, { path: string; token: string }> = {};
    for (const doc of DOCS_REQUERIDOS[tipo]) {
      const path = `solicitudes/${ticket}/${doc}`;
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(`${path}-${Date.now()}`, { upsert: true });
      if (error || !data) return json({ ok: false, error: 'storage' }, 500);
      subidas[doc] = { path: data.path, token: data.token };
    }
    return json({ ok: true, ticket, necesita_correo: exige, requeridos: DOCS_REQUERIDOS[tipo], subidas });
  }

  /* ------------------------------------------------------ correo: confirmar / reenviar */
  if (b.accion === 'confirmar_correo' || b.accion === 'reenviar_correo') {
    const { data: s } = await db.from('solicitudes_conductor').select('*')
      .eq('ticket', String(b.ticket ?? '').toUpperCase().trim()).maybeSingle();
    if (!s || norm10(s.telefono) !== norm10(b.telefono)) return json({ ok: false, error: 'no_encontrada' }, 404);
    if (!s.email) return json({ ok: false, error: 'correo_requerido' }, 400);

    if (b.accion === 'reenviar_correo') {
      const m = await mandarCodigoCorreo(db, s.ticket, s.email, s.nombre);
      return m.ok ? json({ ok: true }) : json({ ok: false, error: 'correo_no_enviado', detalle: m.error }, 502);
    }

    if (s.email_confirmado) return json({ ok: true, ya_confirmado: true });
    if ((s.email_intentos ?? 0) >= MAX_INTENTOS_CORREO) return json({ ok: false, error: 'demasiados_intentos' }, 429);
    if (!s.email_codigo_hash || !s.email_codigo_exp || new Date(s.email_codigo_exp).getTime() < Date.now()) {
      return json({ ok: false, error: 'codigo_vencido' }, 400);
    }
    const intento = await sha256Hex(String(b.codigo ?? '').replace(/\D/g, '') + ':' + s.ticket);
    if (intento !== s.email_codigo_hash) {
      await db.from('solicitudes_conductor').update({ email_intentos: (s.email_intentos ?? 0) + 1 }).eq('id', s.id);
      return json({ ok: false, error: 'codigo_incorrecto' }, 400);
    }
    await db.from('solicitudes_conductor').update({ email_confirmado: true, email_codigo_hash: null, email_codigo_exp: null }).eq('id', s.id);
    await db.from('profiles').update({ email_confirmado: true }).eq('id', s.profile_id);
    return json({ ok: true });
  }

  /* ------------------------------------------------------------ enviar */
  if (b.accion === 'enviar') {
    const { data: s } = await db.from('solicitudes_conductor').select('*')
      .eq('ticket', String(b.ticket ?? '').toUpperCase().trim()).maybeSingle();
    if (!s || norm10(s.telefono) !== norm10(b.telefono)) return json({ ok: false, error: 'no_encontrada' }, 404);
    if (s.estado === 'pendiente') return json({ ok: true, ticket: s.ticket, estado: s.estado, repetida: true });
    if (s.estado !== 'borrador') return json({ ok: false, error: 'estado_invalido' }, 409);

    if (await exigeCorreo(db) && !s.email_confirmado) return json({ ok: false, error: 'correo_sin_confirmar' }, 400);

    const tipo = s.tipo as Tipo;
    const { data: archivos } = await db.storage.from(BUCKET).list(`solicitudes/${s.ticket}`, { limit: 100 });
    const documentos: Record<string, string> = {};
    for (const f of (archivos ?? []).sort((a, c) => (a.created_at ?? '').localeCompare(c.created_at ?? ''))) {
      const doc = f.name.split('-')[0];
      if (DOCS_REQUERIDOS[tipo].includes(doc)) documentos[doc] = `solicitudes/${s.ticket}/${f.name}`;
    }
    const faltan = DOCS_REQUERIDOS[tipo].filter((d) => !documentos[d]);
    if (faltan.length) return json({ ok: false, error: 'faltan_documentos', faltan }, 400);

    await db.from('courier_documents').insert(
      Object.entries(documentos).map(([doc_type, path]) => ({
        courier_id: s.profile_id, doc_type, file_url: path, storage_path: path, status: 'pending',
      })),
    );
    await db.from('solicitudes_conductor').update({
      estado: 'pendiente', documentos, enviada_at: new Date().toISOString(),
    }).eq('id', s.id);

    // Correos: ticket al conductor y aviso a operaciones (si falla, la solicitud igual queda guardada)
    const nombre = esc(s.nombre);
    const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#111">
      <h2 style="margin:0 0 4px">Domi<span style="color:#2F7A24">X</span> · Solicitud recibida</h2>
      <p>Hola ${nombre}, recibimos tu inscripción como <b>${esc(ETIQUETA[tipo])}</b>. La estamos revisando y te avisamos por WhatsApp.</p>
      <div style="background:#f4f4f3;border-radius:14px;padding:18px;text-align:center;margin:18px 0">
        <div style="font-size:12px;color:#666;letter-spacing:.1em">TU TICKET</div>
        <div style="font-size:30px;font-weight:800;letter-spacing:.12em">${esc(s.ticket)}</div>
      </div>
      <p style="font-size:14px">Con este ticket y tu celular puedes ver el estado en <a href="https://app.domixmensajeria.com/registro">app.domixmensajeria.com/registro</a>. Cuando te aprueben, entras con tu celular y la contraseña que creaste.</p>
      <p style="font-size:12px;color:#888">Dudas: <a href="https://wa.me/573157924906">WhatsApp de soporte</a></p></div>`;
    const texto = `Domix · Solicitud recibida. Ticket ${s.ticket}. Estamos revisando tus documentos y te avisamos por WhatsApp.`;
    if (s.email) await enviarCorreo(s.email, `Tu inscripción en Domix · Ticket ${s.ticket}`, html, texto);
    const ops = Deno.env.get('EMAIL_OPERACIONES');
    if (ops) {
      await enviarCorreo(ops, `Nueva inscripción: ${ETIQUETA[tipo]} · ${s.nombre} ${s.apellido}`,
        `<p>Llegó una solicitud de conductor (${esc(ETIQUETA[tipo])}).</p><p><b>${esc(s.nombre)} ${esc(s.apellido)}</b> · ${esc(s.telefono)} · ticket <b>${esc(s.ticket)}</b></p>
         <p>Revísala en el panel: <a href="https://admin.domixmensajeria.com/solicitudes">admin.domixmensajeria.com/solicitudes</a></p>`,
        `Nueva inscripción ${s.ticket}: ${s.nombre} ${s.apellido} (${s.telefono}). Revísala en ${SITE_URL.replace('domixmensajeria.com', 'admin.domixmensajeria.com')}/solicitudes`);
    }
    return json({ ok: true, ticket: s.ticket, estado: 'pendiente' });
  }

  return json({ ok: false, error: 'accion_desconocida' }, 400);
});
