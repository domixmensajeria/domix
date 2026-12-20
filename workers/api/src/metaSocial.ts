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
  { title: 'Domicilio / Mandado', payload: 'SERVICIO_DOMICILIO' },
  { title: 'Viaje a Cali', payload: 'SERVICIO_CALI' },
  { title: 'Encomienda / Bodega', payload: 'SERVICIO_B2B' },
  { title: 'Trabajar con Domix', payload: 'TRABAJAR_DOMIX' },
];

/** Motor de reglas tipo ManyChat: evalúa payload de botón o palabras clave del mensaje. */
export function resolveMetaBotReply(inputText: string, payload?: string): BotResponse {
  const p = (payload ?? '').toUpperCase();
  const t = inputText.toLowerCase().trim();

  if (p === 'SERVICIO_DOMICILIO' || /\b(domicilio|mandado|moto|comida|envio|envío)\b/.test(t)) {
    return {
      text: 'Pide tu domicilio o mandado en Buenaventura en menos de 1 minuto (desde $5.000). 👉 https://domixmensajeria.com/pedir?tipo=domicilio',
      quickReplies: [
        { title: 'Viaje a Cali', payload: 'SERVICIO_CALI' },
        { title: 'Menú principal', payload: 'MENU' },
      ],
    };
  }

  if (p === 'SERVICIO_CALI' || /\b(cali|viaje|puesto|placa blanca|carro)\b/.test(t)) {
    return {
      text: 'Reserva tu puesto Buenaventura ⇄ Cali ($70.000) o envía una encomienda (desde $26.000). 👉 https://domixmensajeria.com/cali',
      quickReplies: [
        { title: 'Domicilio / Mandado', payload: 'SERVICIO_DOMICILIO' },
        { title: 'Menú principal', payload: 'MENU' },
      ],
    };
  }

  if (p === 'SERVICIO_B2B' || /\b(bodega|logistica|logística|masiva|negocio|empresa|encomienda)\b/.test(t)) {
    return {
      text: 'Tenemos 3 niveles B2B de bodega y distribución masiva desde $4.000 por punto. 👉 https://negocios.domixmensajeria.com',
      quickReplies: [{ title: 'Menú principal', payload: 'MENU' }],
    };
  }

  if (p === 'TRABAJAR_DOMIX' || /\b(trabajar|conductor|repartidor|unirme|vacante)\b/.test(t)) {
    return {
      text: '¡Únete a Domix! Con tu moto ganas el 60% y con placa blanca el 90%. Regístrate aquí: 👉 https://app.domixmensajeria.com',
      quickReplies: [{ title: 'Menú principal', payload: 'MENU' }],
    };
  }

  return {
    text: '¡Hola! Bienvenido a Domix Mensajería & Logística (Buenaventura ⇄ Cali). ¿En qué te ayudamos hoy?',
    quickReplies: MENU_PRINCIPAL,
  };
}

async function sendMetaDm(
  env: Env,
  recipientId: string,
  reply: BotResponse,
): Promise<{ ok: boolean; error?: string }> {
  const accessToken = tokenMeta((env as unknown as Record<string, string | undefined>).META_SOCIAL_ACCESS_TOKEN);
  if (!accessToken) return { ok: false, error: 'meta_social_token_no_configurado' };

  const message: Record<string, unknown> = { text: reply.text };
  if (reply.quickReplies?.length) {
    message.quick_replies = reply.quickReplies.slice(0, 13).map((qr) => ({
      content_type: 'text',
      title: qr.title.slice(0, 20),
      payload: qr.payload,
    }));
  }

  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/me/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipient: { id: recipientId },
        messaging_type: 'RESPONSE',
        message,
      }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      return { ok: false, error: err.error?.message || `meta_http_${res.status}` };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'meta_dm_timeout' };
  }
}

export const metaSocialRoutes = new Hono<{ Bindings: Env }>();

/** Verificación inicial del webhook en Meta Developers (Messenger + Instagram). */
metaSocialRoutes.get('/api/meta/webhook', (c) => {
  const mode = c.req.query('hub.mode');
  const token = c.req.query('hub.verify_token');
  const challenge = c.req.query('hub.challenge');
  const expected =
    (c.env as unknown as Record<string, string | undefined>).META_VERIFY_TOKEN ||
    c.env.WEBHOOK_SECRET ||
    'domix-meta-verify';

  if (mode === 'subscribe' && token === expected && challenge) {
    return c.text(challenge, 200);
  }
  return c.text('forbidden', 403);
});

/** Recepción de DMs de Instagram y mensajes de Facebook Messenger. */
metaSocialRoutes.post('/api/meta/webhook', async (c) => {
  const body = (await c.req.json().catch(() => null)) as {
    object?: string;
    entry?: Array<{
      messaging?: Array<{
        sender?: { id?: string };
        message?: {
          text?: string;
          is_echo?: boolean;
          quick_reply?: { payload?: string };
        };
        postback?: { payload?: string; title?: string };
      }>;
    }>;
  } | null;

  if (!body || (body.object !== 'page' && body.object !== 'instagram')) {
    return c.json({ ok: true, ignored: true });
  }

  for (const entry of body.entry ?? []) {
    for (const evt of entry.messaging ?? []) {
      const senderId = evt.sender?.id;
      if (!senderId || evt.message?.is_echo) continue;
      const text = evt.message?.text ?? evt.postback?.title ?? '';
      const payload = evt.message?.quick_reply?.payload ?? evt.postback?.payload;
      if (!text && !payload) continue;
      const reply = resolveMetaBotReply(text, payload);
      await sendMetaDm(c.env, senderId, reply);
    }
  }

  return c.json({ ok: true });
});
