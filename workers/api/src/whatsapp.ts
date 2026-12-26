import { timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { extraerBorradorConIA } from './ai';
import { verifyStaffToken, tokenMeta } from './supabaseRest';
import { sendWhatsAppConditionalReply } from './whatsappBot';
import { META_GRAPH_VERSION as GRAPH_VERSION } from './whatsappTemplates';

async function sha256TimingSafeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  return timingSafeEqual(new Uint8Array(ha), new Uint8Array(hb));
}

async function verifyMetaSignature(
  rawBody: ArrayBuffer,
  headerSig: string | undefined,
  secret: string | undefined,
): Promise<boolean> {
  const cleanSecret = (secret ?? '').trim();
  if (!cleanSecret || !headerSig?.startsWith('sha256=')) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(cleanSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, rawBody);
  const computed =
    'sha256=' +
    Array.from(new Uint8Array(sigBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  return sha256TimingSafeEqual(computed, headerSig);
}

async function supabaseAdminFetch(env: Env, path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('apikey', env.SUPABASE_SERVICE_ROLE_KEY);
  headers.set('Authorization', `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, { ...init, headers });
}

async function obtenerUrlMediaMeta(
  mediaId: string,
  token: string | undefined,
): Promise<string | null> {
  if (!token) return null;
  const res = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(mediaId)}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { url?: string };
  return data.url ?? null;
}

export const whatsappRoutes = new Hono<{ Bindings: Env }>();

whatsappRoutes.get('/whatsapp', async (c) => {
  const mode = c.req.query('hub.mode');
  const token = c.req.query('hub.verify_token') ?? '';
  const challenge = c.req.query('hub.challenge') ?? '';
  if (mode === 'subscribe' && (await sha256TimingSafeEqual(token, c.env.WHATSAPP_VERIFY_TOKEN))) {
    return c.text(challenge, 200);
  }
  return c.json({ error: 'Forbidden' }, 403);
});

whatsappRoutes.post('/whatsapp', async (c) => {
  const raw = await c.req.arrayBuffer();
  const ok = await verifyMetaSignature(
    raw,
    c.req.header('x-hub-signature-256'),
    c.env.WHATSAPP_APP_SECRET,
  );
  if (!ok) return c.json({ error: 'Invalid signature' }, 401);

  const body = JSON.parse(new TextDecoder().decode(raw)) as {
    entry?: Array<{
      changes?: Array<{
        value?: {
          contacts?: Array<{ wa_id: string; profile?: { name?: string } }>;
          statuses?: Array<{
            id: string;
            status: string;
            errors?: Array<{ code?: number; title?: string }>;
          }>;
          messages?: Array<{
            id: string;
            from: string;
            type: string;
            text?: { body?: string };
            interactive?: {
              type?: string;
              button_reply?: { id?: string; title?: string };
              list_reply?: { id?: string; title?: string };
            };
            audio?: { id: string };
            image?: { id: string; caption?: string };
            location?: { latitude: number; longitude: number; name?: string };
          }>;
        };
      }>;
    }>;
  };

  c.executionCtx.waitUntil(
    (async () => {
      for (const entry of body.entry ?? []) {
        for (const change of entry.changes ?? []) {
          const val = change.value;
          const contacts = new Map((val?.contacts ?? []).map((ct) => [ct.wa_id, ct.profile?.name]));
          // Meta avisa por aquí si un mensaje aceptado no se pudo entregar, y por qué.
          for (const st of val?.statuses ?? []) {
            const motivo = st.errors?.map((e) => `${e.code} ${e.title ?? ''}`).join('; ');
            if (motivo) console.warn('whatsapp_no_entregado', motivo);
            await supabaseAdminFetch(
              c.env,
              `whatsapp_messages?wa_message_id=eq.${encodeURIComponent(st.id)}`,
              {
                method: 'PATCH',
                body: JSON.stringify(
                  motivo
                    ? { status: st.status, body: `No entregado: ${motivo}` }
                    : { status: st.status },
                ),
              },
            );
          }
          for (const msg of val?.messages ?? []) {
            let textBody = msg.text?.body ?? msg.image?.caption ?? '';
            const interactiveId =
              msg.interactive?.list_reply?.id ?? msg.interactive?.button_reply?.id;
            const interactiveTitle =
              msg.interactive?.list_reply?.title ?? msg.interactive?.button_reply?.title;
            if (!textBody && interactiveTitle) textBody = interactiveTitle;
            if (msg.type === 'text' || msg.type === 'interactive') {
              await sendWhatsAppConditionalReply(c.env, msg.from, textBody, interactiveId);
            }
            let mediaType: string | null = null;
            let mediaUrl: string | null = null;
            if (msg.type === 'audio' && msg.audio?.id) {
              mediaType = 'Nota de voz';
              mediaUrl = await obtenerUrlMediaMeta(
                msg.audio.id,
                tokenMeta(c.env.WHATSAPP_ACCESS_TOKEN),
              );
            } else if (msg.type === 'image' && msg.image?.id) {
              mediaType = 'Foto';
              mediaUrl = await obtenerUrlMediaMeta(
                msg.image.id,
                tokenMeta(c.env.WHATSAPP_ACCESS_TOKEN),
              );
            } else if (msg.type === 'location' && msg.location) {
              mediaType = 'Ubicación';
              textBody = `${msg.location.name ? msg.location.name + ' · ' : ''}${msg.location.latitude},${msg.location.longitude}`;
            }

            const convRes = await supabaseAdminFetch(
              c.env,
              'whatsapp_conversations?on_conflict=wa_id',
              {
                method: 'POST',
                headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
                body: JSON.stringify({
                  wa_id: msg.from,
                  display_name: contacts.get(msg.from) ?? msg.from,
                  last_message_at: new Date().toISOString(),
                  last_message_preview: textBody || mediaType || msg.type,
                  status: 'abierta',
                }),
              },
            );
            const convRows = (await convRes.json()) as Array<{ id: string }>;
            const convId = convRows[0]?.id;
            if (!convId) continue;

            await supabaseAdminFetch(c.env, 'whatsapp_messages', {
              method: 'POST',
              body: JSON.stringify({
                conversation_id: convId,
                wa_message_id: msg.id,
                direction: 'entrante',
                body: textBody,
                media_url: mediaUrl,
                media_type: mediaType,
                author: 'cliente',
                status: 'received',
              }),
            });

            const histRes = await supabaseAdminFetch(
              c.env,
              `whatsapp_messages?conversation_id=eq.${convId}&order=created_at.asc&limit=12`,
            );
            const history = (await histRes.json()) as Array<{
              direction: string;
              body: string | null;
              media_type?: string | null;
            }>;
            const draft = await extraerBorradorConIA(
              history,
              c.env.ANTHROPIC_API_KEY,
              c.env.ANTHROPIC_MODEL,
            );
            if (draft) {
              await supabaseAdminFetch(c.env, `whatsapp_conversations?id=eq.${convId}`, {
                method: 'PATCH',
                body: JSON.stringify({ ai_draft: draft, ai_draft_at: new Date().toISOString() }),
              });
            }
          }
        }
      }
    })(),
  );

  return c.json({ ok: true });
});

whatsappRoutes.post('/leer-chat', async (c) => {
  if (!(await verifyStaffToken(c.env, c.req.header('x-domix-token')))) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  const { conversation_id } = (await c.req.json()) as { conversation_id?: string };
  if (!conversation_id) return c.json({ error: 'conversation_id required' }, 400);

  const histRes = await supabaseAdminFetch(
    c.env,
    `whatsapp_messages?conversation_id=eq.${encodeURIComponent(conversation_id)}&order=created_at.asc&limit=20`,
  );
  const history = (await histRes.json()) as Array<{
    direction: string;
    body: string | null;
    media_type?: string | null;
  }>;
  const draft = await extraerBorradorConIA(history, c.env.ANTHROPIC_API_KEY, c.env.ANTHROPIC_MODEL);
  if (draft) {
    await supabaseAdminFetch(
      c.env,
      `whatsapp_conversations?id=eq.${encodeURIComponent(conversation_id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ ai_draft: draft, ai_draft_at: new Date().toISOString() }),
      },
    );
  }
  return c.json({ ok: true, ai_draft: draft });
});

whatsappRoutes.post('/responder', async (c) => {
  if (!(await verifyStaffToken(c.env, c.req.header('x-domix-token')))) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  const { conversation_id, to, body } = (await c.req.json()) as {
    conversation_id?: string;
    to?: string;
    body?: string;
  };
  if (!to || !body?.trim()) return c.json({ error: 'to and body required' }, 400);

  const metaRes = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${c.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenMeta(c.env.WHATSAPP_ACCESS_TOKEN)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: body.trim() },
      }),
    },
  );
  if (!metaRes.ok) return c.json({ error: 'Meta Graph API error' }, 502);
  const metaJson = (await metaRes.json()) as { messages?: Array<{ id: string }> };

  if (conversation_id) {
    await supabaseAdminFetch(c.env, 'whatsapp_messages', {
      method: 'POST',
      body: JSON.stringify({
        conversation_id,
        wa_message_id: metaJson.messages?.[0]?.id ?? crypto.randomUUID(),
        direction: 'saliente',
        body: body.trim(),
        author: 'domix',
        status: 'sent',
      }),
    });
  }
  return c.json({ ok: true, message_id: metaJson.messages?.[0]?.id ?? null });
});
