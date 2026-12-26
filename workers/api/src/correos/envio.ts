import { buildSecuenciaReminderParams, sendNotificationCascade } from '../notifications';
import { horarioComercial } from '../horario';
import { dbRpc, dbSelect, dbUpdate, sendResendEmail } from '../supabaseRest';
import { correoDe, type RolCorreo } from './contenido';
import { renderCorreo, textoCorreo } from './plantilla';

const API = 'https://api.domixmensajeria.com';
export const enlaceBaja = (token: string) =>
  `${API}/api/correos/baja?t=${encodeURIComponent(token)}`;

/** Marca de dónde vino cada visita, para saber qué correo sirvió. */
export const conOrigen = (html: string, campana: string) =>
  html.replace(
    /href="(https:\/\/(?:www\.|negocios\.|app\.)?domixmensajeria\.com[^"#]*)"/g,
    (_, u: string) =>
      `href="${u}${u.includes('?') ? '&amp;' : '?'}utm_source=correo&amp;utm_medium=email&amp;utm_campaign=${campana}"`,
  );

export function armarCorreo(
  rol: RolCorreo,
  paso: string,
  datos: { nombre?: string | null; empresa?: string | null; baja?: string } = {},
) {
  const c = correoDe(rol, paso, datos);
  if (!c) return null;
  return {
    subject: c.asunto,
    html: conOrigen(renderCorreo(c), `${rol}-${paso}`),
    text: textoCorreo(c),
  };
}

export async function enviarPaso(
  env: Env,
  o: {
    a: string;
    rol: RolCorreo;
    paso: string;
    nombre?: string | null;
    empresa?: string | null;
    /** Enlace de baja: va en el pie y en el botón que Gmail muestra junto al remitente. */
    baja?: string;
    /** Con la misma clave el correo sale una sola vez, aunque se procese dos veces. */
    clave?: string;
  },
) {
  const c = armarCorreo(o.rol, o.paso, o);
  if (!c) return { ok: false as const, error: 'paso_desconocido' };
  return sendResendEmail(env, {
    to: o.a,
    ...c,
    ...(o.baja ? { baja: o.baja } : {}),
    ...(o.clave ? { clave: o.clave } : {}),
  });
}

interface Fila {
  id: string;
  email: string;
  nombre: string | null;
  rol: string;
  paso: string;
  ref: string | null;
  baja_token: string;
}
const ROL: Record<string, RolCorreo> = {
  cliente: 'cliente',
  empresa: 'empresa',
  repartidor: 'repartidor',
  placa_blanca: 'placa_blanca',
  taxi: 'placa_blanca',
};

/** Envía lo que ya tocaba. Lo llama la base cada hora, y al momento cuando entra una bienvenida. */
export async function procesarSecuencias(env: Env, ahora = new Date()) {
  const cuenta = { enviados: 0, omitidos: 0, fallos: 0 };
  // Ley 2300 de 2023: nada de promociones fuera de horario, domingos ni festivos.
  // La bienvenida responde a un registro recién hecho, así que sale a cualquier hora.
  const soloHola = !horarioComercial(ahora);
  const filas = await dbSelect<Fila>(
    env,
    'secuencia_correos',
    `enviado_at=is.null&omitido=eq.false&enviar_en=lte.${encodeURIComponent(ahora.toISOString())}${soloHola ? '&paso=eq.hola' : ''}&order=enviar_en.asc&limit=40`,
  );
  const cerrar = (id: string, c: Record<string, unknown>) =>
    dbUpdate(env, 'secuencia_correos', `id=eq.${id}`, c);

  for (const f of filas) {
    const correo = String(f.email ?? '').toLowerCase();
    const rol = ROL[f.rol];
    const paso = f.paso.replace(/^cliente_/, '');
    const omitir = async () => {
      await cerrar(f.id, { omitido: true });
      cuenta.omitidos++;
    };
    if (!rol || !correo || !correoDe(rol, paso)) {
      await omitir();
      continue;
    }
    const baja = await dbSelect<{ email: string }>(
      env,
      'correos_baja',
      `email=eq.${encodeURIComponent(correo)}&select=email&limit=1`,
    );
    if (baja[0]?.email) {
      await omitir();
      continue;
    }

    let telefono: string | null = null;
    let empresa: string | null = null;
    if (rol === 'cliente') {
      const [cli] = await dbSelect<{ phone10?: string }>(
        env,
        'clientes',
        `email=eq.${encodeURIComponent(correo)}&select=phone10&limit=1`,
      );
      // A los clientes solo se les escribe si autorizaron promociones.
      const permiso = await dbRpc<boolean>(env, 'acepta_promociones', {
        p_tel: cli?.phone10 ?? null,
        p_correo: correo,
      });
      if (!permiso.ok) continue; // sin respuesta no se envía, y se intenta después
      if (permiso.data !== true) {
        await omitir();
        continue;
      }
    } else if (rol === 'empresa' && f.ref) {
      const [e] = await dbSelect<{ nombre_comercio?: string; is_active?: boolean }>(
        env,
        'cuentas_empresa',
        `id=eq.${encodeURIComponent(f.ref)}&select=nombre_comercio,is_active&limit=1`,
      );
      if (!e || e.is_active === false) {
        await omitir();
        continue;
      }
      empresa = e.nombre_comercio ?? null;
    } else if (f.ref) {
      const [s] = await dbSelect<{ estado?: string; telefono?: string }>(
        env,
        'solicitudes_conductor',
        `id=eq.${encodeURIComponent(f.ref)}&select=estado,telefono&limit=1`,
      );
      // «Te falta un paso» solo si de verdad falta; lo demás, solo a quien sigue aprobado.
      if (s?.estado !== (paso.startsWith('terminar_') ? 'borrador' : 'aprobada')) {
        await omitir();
        continue;
      }
      telefono = s.telefono ?? null;
    }

    const r = await enviarPaso(env, {
      a: correo,
      rol,
      paso,
      nombre: f.nombre,
      empresa,
      baja: enlaceBaja(f.baja_token),
      clave: `secuencia-${f.id}`,
    });
    if (!r.ok) {
      cuenta.fallos++;
      continue;
    }
    await cerrar(f.id, { enviado_at: new Date().toISOString() });
    cuenta.enviados++;

    // El registro a medias también se recuerda por WhatsApp; los consejos, solo por correo.
    const params = paso.startsWith('terminar_')
      ? buildSecuenciaReminderParams({
          rol: f.rol,
          paso,
          nombre: f.nombre,
          siteUrl: env.SITE_URL || 'https://domixmensajeria.com',
          appUrl: env.APP_URL || 'https://app.domixmensajeria.com',
        })
      : null;
    if (telefono && params)
      await sendNotificationCascade(env, {
        templateName: 'domix_solicitud_estado_v3',
        phone: telefono,
        params,
      }).catch(() => null);
  }
  return cuenta;
}
