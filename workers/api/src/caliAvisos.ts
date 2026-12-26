import { Hono } from 'hono';
import qrcode from 'qrcode-generator';
import { sendNotificationCascade } from './notifications';
import { dbSelect, dbUpdate, escapeHtml, formatCop, sendResendEmail } from './supabaseRest';

/** Momentos del viaje que se avisan por WhatsApp y por correo. */
export type EventoViaje = 'confirmada' | 'recordatorio' | 'abordado' | 'llegada';

export interface ViajeCali {
  id: number;
  codigo: string;
  pin: string | null;
  nombre: string;
  telefono: string;
  correo: string | null;
  puesto: number;
  precio: number;
  abono: number;
  saldo: number;
  origen: string;
  destino: string;
  hora: string;
  placa: string;
  conductor: string;
  punto: string;
}

const SITIO = 'https://domixmensajeria.com';
const SIGLA: Record<string, string> = { Buenaventura: 'BUN', Cali: 'CLO' };
const PUNTO: Record<string, string> = {
  Buenaventura: 'Muelle El Piñal, Buenaventura',
  Cali: 'Terminal de Transportes, Cali',
};
const enColombia = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleString('es-CO', { timeZone: 'America/Bogota', ...o });
const hora = (iso: string) => enColombia(iso, { hour: 'numeric', minute: '2-digit' });
const dia = (iso: string) => enColombia(iso, { weekday: 'long', day: 'numeric', month: 'long' });

export async function leerViaje(env: Env, reservaId: string): Promise<ViajeCali | null> {
  const [r] = await dbSelect<{
    id: number;
    codigo: string | null;
    pin: string | null;
    pasajero_nombre: string;
    pasajero_telefono: string;
    pasajero_email: string | null;
    puesto_numero: number;
    precio: number | null;
    abono_pagado: number | null;
    saldo_pendiente: number | null;
    cali_salidas: {
      origen: string;
      destino: string;
      hora_programada: string;
      placa: string | null;
      conductor_id: string | null;
    } | null;
  }>(
    env,
    'cali_reservas',
    `id=eq.${encodeURIComponent(reservaId)}&select=id,codigo,pin,pasajero_nombre,pasajero_telefono,pasajero_email,puesto_numero,precio,abono_pagado,saldo_pendiente,cali_salidas(origen,destino,hora_programada,placa,conductor_id)&limit=1`,
  );
  const s = r?.cali_salidas;
  if (!r || !s) return null;
  const [c] = s.conductor_id
    ? await dbSelect<{ first_name?: string }>(
        env,
        'profiles',
        `id=eq.${s.conductor_id}&select=first_name&limit=1`,
      )
    : [];
  return {
    id: r.id,
    codigo: r.codigo ?? `DX-${r.id}`,
    pin: r.pin,
    nombre: r.pasajero_nombre,
    telefono: r.pasajero_telefono,
    correo: r.pasajero_email,
    puesto: r.puesto_numero,
    precio: Number(r.precio ?? 0),
    abono: Number(r.abono_pagado ?? 0),
    saldo: Number(r.saldo_pendiente ?? 0),
    origen: s.origen,
    destino: s.destino,
    hora: s.hora_programada,
    placa: s.placa ?? 'Por asignar',
    conductor: c?.first_name ?? 'Tu conductor',
    punto: PUNTO[s.origen] ?? s.origen,
  };
}

const TEXTOS: Record<
  EventoViaje,
  (v: ViajeCali, n: string) => { asunto: string; titulo: string; texto: string; foto: string }
> = {
  confirmada: (v, n) => ({
    asunto: `Tu tiquete a ${v.destino}: ${dia(v.hora)}, ${hora(v.hora)}`,
    titulo: `${n}, tu puesto es tuyo`,
    texto: `Viajas a ${v.destino} el ${dia(v.hora)} a las ${hora(v.hora)}. Guarda este correo: aquí está tu tiquete.`,
    foto: 'camioneta-via',
  }),
  recordatorio: (v, n) => ({
    asunto: `Tu carro sale a las ${hora(v.hora)}`,
    titulo: `${n}, ya casi salimos`,
    texto: `Llega a ${v.punto} 15 minutos antes. ${v.conductor} te espera en el carro ${v.placa}.`,
    foto: 'viajeros',
  }),
  abordado: (v, n) => ({
    asunto: `Tu viaje a ${v.destino} ha iniciado`,
    titulo: `Buen viaje, ${n}`,
    texto: `Gracias por acompañarnos. Vas con un conductor verificado y tu recorrido queda monitoreado hasta ${v.destino}.`,
    foto: 'carretera',
  }),
  llegada: (v, n) => ({
    asunto: `Llegaste a ${v.destino}. ¡Gracias!`,
    titulo: `Bienvenido a ${v.destino}, ${n}`,
    texto: 'Gracias por viajar con Domix. Cuando vuelvas, hay un carro cada 35 minutos.',
    foto: 'viajeros',
  }),
};

/** Correo de cada momento: foto, tiquete completo con QR y PIN, y qué sigue. */
export function correoViaje(v: ViajeCali, evento: EventoViaje) {
  const e = escapeHtml;
  const n = v.nombre.trim().split(/\s+/)[0] ?? 'Hola';
  const base = TEXTOS[evento](v, n);
  // «9:30 a. m.» al final de una frase ya trae su punto.
  const t = { ...base, texto: base.texto.replace(/m\.\./g, 'm.') };
  const conTiquete = evento === 'confirmada' || evento === 'recordatorio';
  const dato = (a: string, b: string) =>
    `<td valign="top" style="padding:0 8px 16px 0"><div style="font-size:12px;color:#66758A">${e(a)}</div><div style="font-size:16px;font-weight:700;color:#0E2238">${e(b)}</div></td>`;
  const pin = (v.pin ?? '')
    .split('')
    .map(
      (x) =>
        `<td style="padding-right:5px"><div style="width:36px;height:44px;line-height:44px;text-align:center;border-radius:12px;background:#E6F0DA;font-size:22px;font-weight:700;color:#0E2238">${e(x)}</div></td>`,
    )
    .join('');
  const tiquete = conTiquete
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:26px;border-radius:26px;background:#FFFDF9;border:1px solid #EFE8DA">
<tr><td style="padding:22px 22px 4px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
<td style="font-size:32px;font-weight:800;letter-spacing:-.04em;color:#0E2238">${SIGLA[v.origen] ?? e(v.origen)}<div style="font-size:12px;font-weight:500;letter-spacing:0;color:#66758A">${e(v.origen)}</div></td>
<td align="center" style="font-size:18px;color:#7CB342">&#9679; - - - - - &#9679;</td>
<td align="right" style="font-size:32px;font-weight:800;letter-spacing:-.04em;color:#0E2238">${SIGLA[v.destino] ?? e(v.destino)}<div style="font-size:12px;font-weight:500;letter-spacing:0;color:#66758A">${e(v.destino)}</div></td></tr></table></td></tr>
<tr><td style="padding:18px 22px 0"><table role="presentation" width="100%" cellspacing="0" cellpadding="0">
<tr>${dato('Fecha', enColombia(v.hora, { weekday: 'short', day: 'numeric', month: 'short' }))}${dato('Sale', hora(v.hora))}${dato('Puesto', String(v.puesto))}</tr>
<tr>${dato('Pasajero', v.nombre)}${dato('Conductor', v.conductor)}${dato('Placa', v.placa)}</tr></table>
<div style="font-size:13px;color:#66758A">Te recogemos en ${e(v.punto)}</div></td></tr>
<tr><td style="padding:16px 22px 0"><div style="border-top:2px dashed #E2DCCF"></div></td></tr>
<tr><td style="padding:18px 22px 20px"><table role="presentation" cellspacing="0" cellpadding="0"><tr>
<td><img src="https://api.domixmensajeria.com/api/cali/qr/${encodeURIComponent(v.codigo)}.png" width="116" height="116" alt="Código QR ${e(v.codigo)}" style="display:block;border:0"></td>
<td style="padding-left:20px">${pin ? `<div style="font-size:12px;color:#66758A;margin-bottom:7px">Tu PIN para subir</div><table role="presentation" cellspacing="0" cellpadding="0"><tr>${pin}</tr></table>` : ''}<div style="margin-top:9px;font-size:13px;font-weight:700;letter-spacing:.1em;color:#66758A">${e(v.codigo)}</div></td></tr></table></td></tr>
<tr><td style="padding:14px 22px;background:#F6ECDD;border-radius:0 0 25px 25px"><table role="presentation" width="100%"><tr><td style="font-size:14px;color:#51617A">Pagas al subir</td><td align="right" style="font-size:19px;font-weight:800;color:#0E2238">${formatCop(v.saldo)}</td></tr></table></td></tr></table>`
    : '';
  const pasos =
    evento === 'confirmada'
      ? [
          ['1', 'Llega 15 minutos antes', v.punto],
          ['2', 'Dicta tu PIN al conductor', 'Solo cuando estés junto al carro'],
          ['3', 'Paga el resto y viaja', `${formatCop(v.saldo)} en efectivo o Nequi`],
        ]
          .map(
            ([a, b, c]) =>
              `<tr><td width="44" valign="top" style="padding:8px 0"><div style="width:32px;height:32px;line-height:32px;border-radius:50%;background:#DFEAF4;text-align:center;font-size:14px;font-weight:700;color:#0E2238">${a}</div></td><td style="padding:8px 0"><div style="font-size:15px;font-weight:700;color:#0E2238">${e(b!)}</div><div style="font-size:13.5px;color:#66758A">${e(c!)}</div></td></tr>`,
          )
          .join('')
      : '';
  const boton =
    evento === 'llegada'
      ? ['Ver salidas', `${SITIO}/cali?de=${encodeURIComponent(v.destino)}`]
      : ['Abrir mi tiquete', `${SITIO}/cali/ticket?codigo=${encodeURIComponent(v.codigo)}`];
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:22px 10px;background:#F1EDE5;font-family:Manrope,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#0E2238">
<div style="display:none;max-height:0;overflow:hidden">${e(t.texto)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:32px;overflow:hidden">
<tr><td style="padding:22px 26px 18px;font-size:24px;font-weight:900;font-style:italic;letter-spacing:-.04em">Domi<span style="color:#5DA329">X</span></td></tr>
<tr><td style="padding:0 14px"><img src="${SITIO}/intro/${t.foto}.jpg" width="532" alt="" style="display:block;width:100%;height:auto;border-radius:24px;border:0"></td></tr>
<tr><td style="padding:26px 26px 30px"><h1 style="margin:0 0 8px;font-size:28px;line-height:1.1;font-weight:800;letter-spacing:-.04em">${e(t.titulo)}</h1>
<p style="margin:0;font-size:15.5px;line-height:1.6;color:#51617A">${e(t.texto)}</p>${tiquete}
${pasos ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:22px">${pasos}</table>` : ''}
<p style="margin:26px 0 0;text-align:center"><a href="${e(boton[1]!)}" style="display:inline-block;padding:14px 30px;border-radius:26px;background:#0E2238;color:#FFFFFF;font-size:15px;font-weight:700;text-decoration:none">${boton[0]}</a></p></td></tr>
<tr><td style="padding:18px 26px 24px;border-top:1px solid #EFE8DA;font-size:12px;line-height:1.6;color:#66758A;text-align:center">Domix Mensajería &amp; Logística S.A.S.<br>¿Necesitas ayuda? <a href="https://wa.me/573157924906" style="color:#0E2238;font-weight:700">Escríbenos por WhatsApp</a></td></tr></table></body></html>`;
  return {
    subject: t.asunto,
    html,
    text: `${t.titulo}. ${t.texto} Tiquete ${v.codigo}: ${boton[1]}`,
  };
}

/** WhatsApp con las plantillas aprobadas por Meta y, si dejó su correo, el correo completo. */
export async function avisarViaje(env: Env, v: ViajeCali, evento: EventoViaje) {
  const n = v.nombre.trim().split(/\s+/)[0] ?? 'Hola';
  const enlace = `${SITIO}/cali/ticket?codigo=${encodeURIComponent(v.codigo)}`;
  const ruta = `${v.origen} -> ${v.destino}`;
  const cuando = enColombia(v.hora, { dateStyle: 'short', timeStyle: 'short' });
  const plantilla =
    evento === 'confirmada'
      ? {
          templateName: 'domix_cali_reserva_confirmada' as const,
          params: {
            ticket_code: v.codigo,
            route_label: ruta,
            schedule_label: cuando,
            seat_label: `Puesto ${v.puesto}, PIN ${v.pin ?? ''}`.trim(),
          },
        }
      : evento === 'recordatorio'
        ? {
            templateName: 'domix_cali_recordatorio_salida' as const,
            params: {
              passenger_name: n,
              route_schedule: `${ruta} (${cuando})`,
              meeting_point: `${v.punto}, placa ${v.placa}`,
              ticket_code: v.codigo,
            },
          }
        : {
            templateName: 'domix_tracking_estado' as const,
            params: {
              tracking_code: v.codigo,
              status_label: evento === 'abordado' ? 'Viaje iniciado' : 'Llegaste',
              status_detail:
                evento === 'abordado'
                  ? `Gracias por acompañarnos, ${n}. Vas con conductor verificado y recorrido monitoreado`
                  : `Gracias por viajar con Domix, ${n}. Te esperamos en el regreso`,
              tracking_url: enlace,
            },
          };
  const correo = v.correo ? correoViaje(v, evento) : null;
  const [mensaje, enviado] = await Promise.all([
    sendNotificationCascade(env, { ...plantilla, phone: v.telefono }),
    correo ? sendResendEmail(env, { to: v.correo!, ...correo }) : null,
  ]);
  return {
    ok: mensaje.ok || Boolean(enviado?.ok),
    canal: mensaje.canal,
    attempts: [
      ...mensaje.attempts,
      ...(enviado ? [{ channel: 'email', ok: enviado.ok, error: enviado.error }] : []),
    ],
  };
}

export async function avisarLlegada(env: Env, salidaId: string) {
  const filas = await dbSelect<{ id: number }>(
    env,
    'cali_reservas',
    `salida_id=eq.${encodeURIComponent(salidaId)}&estado=eq.abordado&aviso_fin_at=is.null&select=id&limit=20`,
  );
  let enviados = 0;
  for (const f of filas) {
    const v = await leerViaje(env, String(f.id));
    if (!v || !(await avisarViaje(env, v, 'llegada')).ok) continue;
    enviados++;
    await dbUpdate(env, 'cali_reservas', `id=eq.${f.id}`, {
      aviso_fin_at: new Date().toISOString(),
    });
  }
  return enviados;
}

// ───────────── QR como imagen (los correos no muestran SVG) ─────────────
const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (b: Uint8Array) => {
  let c = 0xffffffff;
  for (const x of b) c = CRC[(c ^ x) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function trozo(tipo: string, datos: Uint8Array): Uint8Array {
  const r = new Uint8Array(datos.length + 12);
  const v = new DataView(r.buffer);
  v.setUint32(0, datos.length);
  r.set(new TextEncoder().encode(tipo), 4);
  r.set(datos, 8);
  v.setUint32(datos.length + 8, crc(r.subarray(4, datos.length + 8)));
  return r;
}
export async function qrPng(texto: string, punto = 10): Promise<Uint8Array<ArrayBuffer>> {
  const q = qrcode(0, 'M');
  q.addData(texto);
  q.make();
  const n = q.getModuleCount();
  const borde = 2;
  const lado = (n + borde * 2) * punto;
  const crudo = new Uint8Array(lado * (lado + 1));
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++) {
      const f = Math.floor(y / punto) - borde;
      const c = Math.floor(x / punto) - borde;
      const negro = f >= 0 && c >= 0 && f < n && c < n && q.isDark(f, c);
      crudo[y * (lado + 1) + 1 + x] = negro ? 26 : 255;
    }
  const z = new Uint8Array(
    await new Response(
      new Blob([crudo]).stream().pipeThrough(new CompressionStream('deflate')),
    ).arrayBuffer(),
  );
  const cab = new Uint8Array(13);
  const v = new DataView(cab.buffer);
  v.setUint32(0, lado);
  v.setUint32(4, lado);
  cab.set([8, 0, 0, 0, 0], 8);
  const partes = [
    Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    trozo('IHDR', cab),
    trozo('IDAT', z),
    trozo('IEND', new Uint8Array()),
  ];
  const r = new Uint8Array(partes.reduce((t, p) => t + p.length, 0));
  let i = 0;
  for (const p of partes) {
    r.set(p, i);
    i += p.length;
  }
  return r;
}

export const caliRoutes = new Hono<{ Bindings: Env }>();
caliRoutes.get('/cali/qr/:archivo', async (c) => {
  const codigo = c.req.param('archivo').replace(/\.png$/, '');
  if (!/^DX-[A-Z0-9]{4,10}$/.test(codigo)) return c.json({ error: 'codigo_invalido' }, 400);
  return new Response(await qrPng(codigo), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
});
