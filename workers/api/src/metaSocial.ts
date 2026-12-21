import { Hono } from 'hono';
import { tokenMeta } from './supabaseRest';

const GRAPH_VERSION = 'v22.0';

interface QuickReply {
  title: string;
  payload: string;
}

interface BotResponse {
  text: string;
  quickReplies?: QuickReply[];
}

const MENU_PRINCIPAL: QuickReply[] = [
  { title: '🛵 Domicilio', payload: 'SERVICIO_DOMICILIO' },
  { title: '🛒 Mandado', payload: 'SERVICIO_MANDADO' },
  { title: '🚗 Viaje a Cali', payload: 'SERVICIO_CALI' },
  { title: '📦 Encomienda', payload: 'SERVICIO_ENCOMIENDA' },
  { title: '🏢 Bodega B2B', payload: 'SERVICIO_B2B' },
  { title: '💼 Trabajar', payload: 'TRABAJAR_DOMIX' },
];

/** Motor avanzado tipo ManyChat: copy persuasivo + emojis + rutas directas a Domix. */
export function resolveMetaBotReply(inputText: string, payload?: string): BotResponse {
  const p = (payload ?? '').toUpperCase();
  const t = inputText.toLowerCase().trim();

  if (p === 'SERVICIO_DOMICILIO' || /\b(domicilio|comida|moto|domi|rapido|rápido|ya)\b/.test(t)) {
    return {
      text:
        '🛵💨 ¡Tu domicilio en Buenaventura en minutos!\n\n' +
        'Desde *$6.000* con seguimiento GPS en vivo y *Puntos Domix* (1% cashback en tu billetera). ✨\n\n' +
        '👉 Pídelo ya aquí:\nhttps://domixmensajeria.com/pedir?tipo=domicilio',
      quickReplies: [
        { title: '🛒 Hacer mandado', payload: 'SERVICIO_MANDADO' },
        { title: '🚗 Viaje a Cali', payload: 'SERVICIO_CALI' },
        { title: '📋 Menú', payload: 'MENU' },
      ],
    };
  }

  if (p === 'SERVICIO_MANDADO' || /\b(mandado|compras|mercado|farmacia|diligencia|favor)\b/.test(t)) {
    return {
      text:
        '🛒✅ ¡No salgas de casa, nosotros hacemos el mandado por ti!\n\n' +
        'Desde *$5.000* en Buenaventura. Compras, diligencias o entregas de punto a punto.\n\n' +
        '👉 Solicítalo en 1 minuto:\nhttps://domixmensajeria.com/pedir?tipo=mandado',
      quickReplies: [
        { title: '🛵 Domicilio', payload: 'SERVICIO_DOMICILIO' },
        { title: '📦 Encomienda', payload: 'SERVICIO_ENCOMIENDA' },
        { title: '📋 Menú', payload: 'MENU' },
      ],
    };
  }

  if (p === 'SERVICIO_CALI' || /\b(cali|viaje|puesto|pasaje|placa blanca|carro|corredor|ida|vuelta)\b/.test(t)) {
    return {
      text:
        '🚗🛣️ *Viaja seguro Buenaventura ⇄ Cali*\n\n' +
        'Reserva tu puesto en vehículo de placa blanca por *$70.000* — rápido, cómodo y sin filas. 🎉\n\n' +
        '👉 Elige tu horario y puesto:\nhttps://domixmensajeria.com/cali',
      quickReplies: [
        { title: '📦 Enviar encomienda', payload: 'SERVICIO_ENCOMIENDA' },
        { title: '🛵 Domicilio', payload: 'SERVICIO_DOMICILIO' },
        { title: '📋 Menú', payload: 'MENU' },
      ],
    };
  }

  if (p === 'SERVICIO_ENCOMIENDA' || /\b(encomienda|paquete|caja|carga|enviar|sobre|documento)\b/.test(t)) {
    return {
      text:
        '📦🚀 *Encomiendas Buenaventura ⇄ Cali*\n\n' +
        'Cajas y paquetes por medidas y peso desde *$26.000*, con PIN de entrega y rastreo en vivo. 🔒\n\n' +
        '👉 Cotiza y programa aquí:\nhttps://domixmensajeria.com/cali/encomienda',
      quickReplies: [
        { title: '🚗 Viaje a Cali', payload: 'SERVICIO_CALI' },
        { title: '🏢 Bodega B2B', payload: 'SERVICIO_B2B' },
        { title: '📋 Menú', payload: 'MENU' },
      ],
    };
  }

  if (p === 'SERVICIO_B2B' || /\b(bodega|logistica|logística|masiva|distribucion|distribución|negocio|empresa|tienda|lote)\b/.test(t)) {
    return {
      text:
        '🏢📈 *Escala las entregas de tu negocio con Domix B2B*\n\n' +
        '• Distribución masiva desde *$4.000* por punto.\n' +
        '• Bodega y almacenamiento en *3 niveles B2B* desde *$1.000* por unidad.\n' +
        '• Panel de control + GPS en vivo.\n\n' +
        '👉 Activa tu cuenta empresarial:\nhttps://negocios.domixmensajeria.com',
      quickReplies: [
        { title: '📦 Encomienda', payload: 'SERVICIO_ENCOMIENDA' },
        { title: '📋 Menú', payload: 'MENU' },
      ],
    };
  }

  if (p === 'TRABAJAR_DOMIX' || /\b(trabajar|conductor|repartidor|unirme|vacante|empleo|ganar|ingresos|moto)\b/.test(t)) {
    return {
      text:
        '💼🔥 *¡Genera ingresos con Domix!*\n\n' +
        '• 🛵 *Repartidor en moto:* conservas el *60%* de cada servicio.\n' +
        '• 🚗 *Placa blanca (Buenaventura ⇄ Cali):* conservas el *90%*.\n\n' +
        '👉 Regístrate y sube tus documentos hoy:\nhttps://app.domixmensajeria.com',
      quickReplies: [
        { title: '🛵 Domicilio', payload: 'SERVICIO_DOMICILIO' },
        { title: '📋 Menú', payload: 'MENU' },
      ],
    };
  }

  if (p === 'PRECIOS' || /\b(precio|precios|tarifa|tarifas|cuanto|cuánto|vale|cuesta|saldo|wallet|puntos)\b/.test(t)) {
    return {
      text:
        '💰✨ *Tarifas claras Domix:*\n\n' +
        '• 🛵 Domicilios desde *$6.000*\n' +
        '• 🛒 Mandados desde *$5.000*\n' +
        '• 🚗 Viajes a Cali *$70.000* / puesto\n' +
        '• 📦 Encomiendas a Cali desde *$26.000*\n' +
        '• 🏢 Distribución masiva desde *$4.000*\n\n' +
        '🎁 ¡Ganas *1% en Puntos Domix* en cada servicio!\n' +
        '👉 https://domixmensajeria.com',
      quickReplies: MENU_PRINCIPAL,
    };
  }

  const bienvenidas = [
    '👋✨ ¡Hola! Bienvenido a *Domix Mensajería & Logística* (Buenaventura ⇄ Cali).\n\nDomicilios, mandados, viajes en placa blanca, encomiendas y bodega B2B en un solo lugar. ¿Qué necesitas hoy? 👇',
    '🚀🙌 ¡Qué gusto saludarte! En *Domix* movemos tus pedidos, viajes a Cali y carga B2B rápido y seguro (y ganas *1% en Puntos Domix*).\n\nToca un botón y te llevo directo 👇',
    '💚✨ ¡Hola! Gracias por escribirle a *Domix*.\n\n🛵 Domicilios desde $6.000 · 🛒 Mandados desde $5.000 · 🚗 Cali $70.000 · 📦 Encomiendas desde $26.000.\n\nElige tu servicio 👇',
  ];
  return {
    text: bienvenidas[Math.floor(Math.random() * bienvenidas.length)]!,
    quickReplies: MENU_PRINCIPAL,
  };
}

/** Respuesta pública automática con variaciones para comentarios en Posts, Reels y menciones. */
function buildPublicCommentReply(commentText: string): string {
  const t = commentText.toLowerCase();
  const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)]!;
  if (/\b(precio|cuanto|cuánto|info|domicilio|mandado|cali|viaje|encomienda|bodega|trabajar)\b/.test(t)) {
    return pick([
      '¡Te escribimos al DM con toda la info y el link directo! 📩✨',
      '¡Listo! Revisa tu bandeja de mensajes, te mandamos tarifas y enlace directo 🚀📩',
      '¡Con gusto! Ya te enviamos los detalles por interno para que pidas en 1 minuto 💚📩',
    ]);
  }
  return pick([
    '¡Gracias por escribirnos! 🙌 Te enviamos un mensaje al DM para ayudarte ya mismo 📩',
    '¡Qué bueno tenerte aquí! ✨ Revisa tu DM, te dejamos el menú rápido de Domix 📩',
    '¡Gracias por tu comentario! 🚀 Te escribimos por interno con todo lo que ofrecemos 💚',
  ]);
}

/** Obtiene el Page Access Token real a partir del System User Token. */
async function getPageAccessToken(
  env: Env,
): Promise<{ pageId: string; pageToken: string } | null> {
  const vars = env as unknown as Record<string, string | undefined>;
  const sysToken = tokenMeta(vars.META_SOCIAL_ACCESS_TOKEN);
  const pageId = (vars.META_PAGE_ID || '101434118252054').trim();
  if (!sysToken || !pageId) return null;

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${pageId}?fields=access_token&access_token=${encodeURIComponent(sysToken)}`,
    );
    if (!res.ok) return { pageId, pageToken: sysToken };
    const data = (await res.json().catch(() => ({}))) as { access_token?: string };
    return { pageId, pageToken: data.access_token || sysToken };
  } catch {
    return { pageId, pageToken: sysToken };
  }
}

async function sendMetaDm(
  env: Env,
  recipientId: string,
  reply: BotResponse,
): Promise<{ ok: boolean; error?: string }> {
  const creds = await getPageAccessToken(env);
  if (!creds) return { ok: false, error: 'meta_social_token_no_configurado' };

  const message: Record<string, unknown> = { text: reply.text };
  if (reply.quickReplies?.length) {
    message.quick_replies = reply.quickReplies.slice(0, 13).map((qr) => ({
      content_type: 'text',
      title: qr.title.slice(0, 20),
      payload: qr.payload,
    }));
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${creds.pageId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${creds.pageToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipient: { id: recipientId },
          messaging_type: 'RESPONSE',
          message,
        }),
      },
    );
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      console.error(JSON.stringify({ meta_dm_error: err.error?.message || res.status }));
      return { ok: false, error: err.error?.message || `meta_http_${res.status}` };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'meta_dm_timeout' };
  }
}

/** Envía DM privado en respuesta a un comentario (Instagram/Facebook Comment-to-DM). */
async function sendCommentReplyAndDm(
  env: Env,
  opts: {
    object: 'page' | 'instagram';
    commentId: string;
    senderId?: string;
    commentText: string;
  },
): Promise<void> {
  const creds = await getPageAccessToken(env);
  if (!creds) return;

  const publicReply = buildPublicCommentReply(opts.commentText);
  const replyEndpoint =
    opts.object === 'instagram'
      ? `https://graph.facebook.com/${GRAPH_VERSION}/${opts.commentId}/replies`
      : `https://graph.facebook.com/${GRAPH_VERSION}/${opts.commentId}/comments`;

  // 1) Respuesta pública en el comentario (usando Page Access Token)
  const pubRes = await fetch(replyEndpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${creds.pageToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message: publicReply }),
  }).catch(() => null);
  if (pubRes && !pubRes.ok) {
    console.error(JSON.stringify({ meta_comment_reply_error: pubRes.status, object: opts.object }));
  }

  // 2) DM privado con botones y link directo al servicio
  if (opts.senderId) {
    const botReply = resolveMetaBotReply(opts.commentText);
    await sendMetaDm(env, opts.senderId, botReply);
  }
}

export const metaSocialRoutes = new Hono<{ Bindings: Env }>();

/** Verificación inicial del webhook en Meta Developers (Messenger + Instagram). */
metaSocialRoutes.get('/api/meta/webhook', (c) => {
  const mode = c.req.query('hub.mode');
  const token = c.req.query('hub.verify_token');
  const challenge = c.req.query('hub.challenge');
  const expected = (
    (c.env as unknown as Record<string, string | undefined>).META_VERIFY_TOKEN ||
    c.env.WEBHOOK_SECRET ||
    'domix-meta-verify'
  ).trim();

  if (mode === 'subscribe' && token === expected && challenge) {
    return c.text(challenge, 200);
  }
  return c.text('forbidden', 403);
});

/** Recepción de DMs, Messenger, comentarios en Posts/Reels y menciones en Stories. */
metaSocialRoutes.post('/api/meta/webhook', async (c) => {
  const body = (await c.req.json().catch(() => null)) as {
    object?: 'page' | 'instagram' | string;
    entry?: Array<{
      id?: string;
      messaging?: Array<{
        sender?: { id?: string };
        message?: {
          text?: string;
          is_echo?: boolean;
          quick_reply?: { payload?: string };
        };
        postback?: { payload?: string; title?: string };
      }>;
      changes?: Array<{
        field?: string;
        value?: {
          item?: string;
          verb?: string;
          comment_id?: string;
          id?: string;
          message?: string;
          text?: string;
          from?: { id?: string };
        };
      }>;
    }>;
  } | null;

  if (!body || (body.object !== 'page' && body.object !== 'instagram')) {
    return c.json({ ok: true, ignored: true });
  }

  for (const entry of body.entry ?? []) {
    // 1) DMs de Instagram y mensajes de Facebook Messenger (incluye story replies)
    for (const evt of entry.messaging ?? []) {
      const senderId = evt.sender?.id;
      if (!senderId || evt.message?.is_echo) continue;
      const text = evt.message?.text ?? evt.postback?.title ?? '';
      const payload = evt.message?.quick_reply?.payload ?? evt.postback?.payload;
      if (!text && !payload) continue;
      const reply = resolveMetaBotReply(text, payload);
      await sendMetaDm(c.env, senderId, reply);
    }

    // 2) Comentarios en Posts, Reels y menciones (Comment-to-DM automático)
    for (const ch of entry.changes ?? []) {
      const v = ch.value;
      if (!v) continue;
      const isFbComment = body.object === 'page' && ch.field === 'feed' && v.item === 'comment' && v.verb === 'add';
      const isIgComment = body.object === 'instagram' && (ch.field === 'comments' || ch.field === 'mentions');
      if (!isFbComment && !isIgComment) continue;
      const commentId = v.comment_id ?? v.id;
      const commentText = v.message ?? v.text ?? '';
      const senderId = v.from?.id;
      // Evitar responderse a sí mismo
      if (!commentId || !senderId || senderId === entry.id) continue;
      await sendCommentReplyAndDm(c.env, {
        object: body.object,
        commentId,
        senderId,
        commentText,
      });
    }
  }

  return c.json({ ok: true });
});
