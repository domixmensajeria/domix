import { Hono } from 'hono';
import { z } from 'zod';
import {
  dbInsert,
  escapeHtml,
  renderDomixEmail,
  sendInalambriaSms,
  sendResendEmail,
  toE164,
  verifyStaffToken,
  verifyWebhookSecret,
  tokenMeta,
} from './supabaseRest';
import {
  buildMetaTemplateCreatePayload,
  DEFAULT_META_APP_ID,
  DEFAULT_WHATSAPP_PHONE_NUMBER_ID,
  DEFAULT_WHATSAPP_WABA_ID,
  META_GRAPH_VERSION,
  resolveTemplateParams,
  resolveWhatsAppTemplateName,
  WHATSAPP_TEMPLATE_LIST,
  WHATSAPP_TEMPLATES,
  type AnyWhatsAppTemplateName,
  type WhatsAppTemplateName,
} from './whatsappTemplates';

const WHATSAPP_TIMEOUT_MS = 3000;

export interface CascadeAttempt {
  channel: 'whatsapp' | 'sms' | 'email';
  ok: boolean;
  error?: string;
  id?: string;
}

export interface CascadeResult {
  ok: boolean;
  canal: 'whatsapp' | 'sms' | 'email' | 'ninguno';
  attempts: CascadeAttempt[];
  params: string[];
}

const ALL_TEMPLATE_NAMES = [
  'domix_otp_verificacion',
  'domix_pedido_confirmado_v2',
  'domix_conductor_asignado',
  'domix_tracking_estado',
  'domix_servicio_entregado',
  'domix_wallet_recarga_aprobada',
  'domix_wallet_recarga_rechazada',
  'domix_pago_confirmado_v3',
  'domix_retiro_resuelto',
  'domix_wallet_bono_acreditado',
  'domix_cali_reserva_confirmada',
  'domix_encomienda_cali_v3',
  'domix_cali_recordatorio_salida',
  'domix_conductor_aprobado',
  'domix_conductor_revision_v2',
  'domix_almacenamiento_ingreso',
  'domix_solicitud_estado_v3',
  // Aliases compatibles con versiones anteriores
  'domix_pedido_confirmado_pin',
  'domix_pago_servicio_confirmado',
  'domix_cali_encomienda_estado',
  'domix_conductor_accion_requerida',
  'domix_recordatorio_domix',
  'domix_tramite_alerta_v2',
] as const;

const SendNotificationSchema = z.object({
  template: z.enum(ALL_TEMPLATE_NAMES),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  params: z.record(z.string(), z.unknown()).default({}),
  always_email: z.boolean().optional(),
});

async function logOutboundWhatsAppMessage(
  env: Env,
  waDigits: string,
  messageId: string,
  previewText: string,
): Promise<void> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const conv = await dbInsert<{ id: string }>(
      env,
      'whatsapp_conversations',
      {
        wa_id: waDigits,
        display_name: waDigits,
        last_message_at: new Date().toISOString(),
        last_message_preview: previewText.slice(0, 140),
        status: 'abierta',
      },
      'wa_id',
    );
    const convId = conv.rows[0]?.id;
    if (!convId) return;

    await dbInsert(env, 'whatsapp_messages', {
      conversation_id: convId,
      wa_message_id: messageId,
      direction: 'saliente',
      body: previewText,
      author: 'domix',
      status: 'sent',
    });
  } catch {
    // Registro auxiliar en panel no debe bloquear el despacho del mensaje.
  }
}

/**
 * Envía una plantilla oficial Meta WhatsApp Cloud API (`AUTHENTICATION` OTP o `UTILITY`)
 * con ventana límite de 3s para habilitar respaldo inmediato por SMS/Email.
 */
export async function sendWhatsAppTemplate(
  env: Env,
  opts: {
    e164Phone: string;
    templateName: WhatsAppTemplateName;
    orderedParams: string[];
    auditText: string;
  },
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID || DEFAULT_WHATSAPP_PHONE_NUMBER_ID;
  if (!env.WHATSAPP_ACCESS_TOKEN || !phoneNumberId) {
    return { ok: false, error: 'whatsapp_no_configurado' };
  }
  const waDigits = opts.e164Phone.replace(/\D/g, '');
  if (waDigits.length < 10) return { ok: false, error: 'telefono_invalido' };

  const def = WHATSAPP_TEMPLATES[opts.templateName];
  const components: Array<Record<string, unknown>> = [
    {
      type: 'body',
      parameters: opts.orderedParams.map((text) => ({ type: 'text', text })),
    },
  ];
  if (def.category === 'AUTHENTICATION') {
    components.push({
      type: 'button',
      sub_type: 'url',
      index: '0',
      parameters: [{ type: 'text', text: opts.orderedParams[0] ?? '' }],
    });
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenMeta(env.WHATSAPP_ACCESS_TOKEN)}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: waDigits,
          type: 'template',
          template: {
            name: def.name,
            language: { code: def.language },
            components,
          },
        }),
        signal: AbortSignal.timeout(WHATSAPP_TIMEOUT_MS),
      },
    );

    const data = (await res.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string; code?: number };
    };
    if (!res.ok) {
      return {
        ok: false,
        error: data.error?.message || `meta_http_${res.status}`,
      };
    }
    const msgId = data.messages?.[0]?.id || `wa_tpl_${crypto.randomUUID()}`;
    const safeAudit =
      def.category === 'AUTHENTICATION' ? 'Codigo OTP de verificacion enviado' : opts.auditText;
    await logOutboundWhatsAppMessage(env, waDigits, msgId, safeAudit);
    return { ok: true, id: msgId };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.name === 'TimeoutError' ? 'whatsapp_timeout' : 'whatsapp_fallo',
    };
  }
}

/**
 * Cascada OTP: intenta primero WhatsApp AUTHENTICATION y hace fallback inmediato a Inalambría SMS
 * (o envía directo por SMS si el cliente solicitó `canal: 'sms'`).
 */
export async function sendOtpNotificationCascade(
  env: Env,
  opts: {
    e164Phone: string;
    codigo: string;
    preferredChannel?: 'auto' | 'whatsapp' | 'sms';
  },
): Promise<CascadeResult> {
  const def = WHATSAPP_TEMPLATES.domix_otp_verificacion;
  const orderedParams = resolveTemplateParams(def, { codigo: opts.codigo });
  const smsBody = def.renderSms(orderedParams);
  const attempts: CascadeAttempt[] = [];

  let waOk = false;
  if (opts.preferredChannel !== 'sms') {
    const waRes = await sendWhatsAppTemplate(env, {
      e164Phone: opts.e164Phone,
      templateName: 'domix_otp_verificacion',
      orderedParams,
      auditText: 'Codigo OTP enviado',
    });
    waOk = waRes.ok;
    attempts.push({ channel: 'whatsapp', ok: waRes.ok, error: waRes.error, id: waRes.id });
  }

  if (!waOk && opts.preferredChannel !== 'whatsapp') {
    const smsRes = await sendInalambriaSms(env, opts.e164Phone, smsBody);
    attempts.push({ channel: 'sms', ok: smsRes.ok, error: smsRes.error });
  }

  const firstSuccess = attempts.find((a) => a.ok)?.channel ?? 'ninguno';
  return {
    ok: firstSuccess !== 'ninguno',
    canal: firstSuccess,
    attempts,
    params: orderedParams,
  };
}

/**
 * Cascada oficial de notificaciones Domix:
 * 1) WhatsApp Cloud API (UTILITY, 3s max) -> 2) SMS Inalambría -> 3) Email Resend.
 */
export async function sendNotificationCascade(
  env: Env,
  opts: {
    templateName: AnyWhatsAppTemplateName;
    params: Record<string, unknown>;
    phone?: string | null;
    email?: string | null;
    alwaysEmail?: boolean;
    unsubscribeUrl?: string;
  },
): Promise<CascadeResult> {
  const canonical = resolveWhatsAppTemplateName(opts.templateName) ?? 'domix_solicitud_estado_v3';
  const def = WHATSAPP_TEMPLATES[canonical];
  const orderedParams = resolveTemplateParams(def, opts.params);
  const smsText = def.renderSms(orderedParams);
  const e164 = opts.phone ? toE164(opts.phone) : null;
  const attempts: CascadeAttempt[] = [];

  let waOk = false;
  let smsOk = false;

  if (e164) {
    const waRes = await sendWhatsAppTemplate(env, {
      e164Phone: e164,
      templateName: def.name,
      orderedParams,
      auditText: smsText,
    });
    waOk = waRes.ok;
    attempts.push({ channel: 'whatsapp', ok: waRes.ok, error: waRes.error, id: waRes.id });

    if (!waOk) {
      const smsRes = await sendInalambriaSms(env, e164, smsText);
      smsOk = smsRes.ok;
      attempts.push({ channel: 'sms', ok: smsRes.ok, error: smsRes.error });
    }
  }

  const emailTo = String(opts.email ?? '').trim();
  const shouldSendEmail = Boolean(emailTo && (opts.alwaysEmail || (!waOk && !smsOk)));
  if (shouldSendEmail) {
    const mailSpec = def.renderEmailBody(orderedParams);
    const unsubHtml = opts.unsubscribeUrl
      ? `<p style="margin-top:16px;font-size:12px;color:#6B7280"><a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:#6B7280">Dejar de recibir recordatorios</a></p>`
      : '';
    const mailRes = await sendResendEmail(env, {
      to: emailTo,
      subject: def.emailSubject(orderedParams),
      html: renderDomixEmail({
        eyebrow: mailSpec.eyebrow,
        title: mailSpec.title,
        bodyHtml: `<p>${escapeHtml(mailSpec.summary)}</p>${unsubHtml}`,
        ctaLabel: mailSpec.ctaLabel,
        ctaUrl: mailSpec.ctaUrl,
        foto: /cali|viaje/.test(def.name)
          ? 'camioneta-via'
          : /conductor|solicitud|servicio_nuevo/.test(def.name)
            ? 'domi-moto'
            : /pago|saldo|recarga/.test(def.name)
              ? 'paga-facil'
              : 'entrega-sol',
      }),
      text: smsText,
    });
    attempts.push({ channel: 'email', ok: mailRes.ok, error: mailRes.error, id: mailRes.id });
  }

  const firstSuccess = attempts.find((a) => a.ok)?.channel ?? 'ninguno';
  return {
    ok: firstSuccess !== 'ninguno',
    canal: firstSuccess,
    attempts,
    params: orderedParams,
  };
}

/**
 * Mapeo unificado de recordatorios programados (`secuencia_correos`) para Envío por Correo/WhatsApp/SMS.
 */
export function buildSecuenciaReminderParams(opts: {
  rol: string;
  paso: string;
  nombre?: string | null;
  siteUrl: string;
  appUrl: string;
}): {
  recipient_name: string;
  reminder_topic: string;
  reminder_detail: string;
  portal_url: string;
} | null {
  const name =
    String(opts.nombre ?? '')
      .trim()
      .split(/\s+/)[0] || 'aliado';
  const appReg = `${opts.appUrl}/registro`;

  const MAP: Record<string, { topic: string; detail: string; url: string }> = {
    terminar_1: {
      topic: 'REGISTRO-01',
      detail: 'Falta cargar tus documentos de respaldo para completar la validacion',
      url: appReg,
    },
    terminar_2: {
      topic: 'REGISTRO-02',
      detail: 'Revisa los documentos pendientes en tu solicitud activa para continuar',
      url: appReg,
    },
    dia1: {
      topic: 'ACTIVACION-01',
      detail: 'Tu cuenta operativa ya quedo habilitada para recibir asignaciones urbanas',
      url: opts.appUrl,
    },
    dia3: {
      topic: 'OP-PIN-03',
      detail: 'Confirma siempre el codigo de entrega del cliente al completar cada ruta',
      url: opts.appUrl,
    },
    dia7: {
      topic: 'RETOS-07',
      detail: 'Puedes consultar el avance de tus metas semanales dentro del panel de ganancias',
      url: opts.appUrl,
    },
    dia14: {
      topic: 'CUENTA-14',
      detail: 'Tu registro sigue habilitado para servicios locales y ruta Cali Buenaventura',
      url: opts.appUrl,
    },
    cliente_dia3: {
      topic: 'SERVICIOS-03',
      detail: 'Tus pedidos urbanos, mandados y viajes a Cali quedan confirmados con pago previo',
      url: opts.siteUrl,
    },
    cliente_dia10: {
      topic: 'CUENTA-10',
      detail: 'Consulta tus puntos Domix acumulados y saldo disponible en tu perfil',
      url: opts.siteUrl,
    },
  };

  const entry = MAP[opts.paso];
  if (!entry) return null;
  return {
    recipient_name: name,
    reminder_topic: entry.topic,
    reminder_detail: entry.detail,
    portal_url: entry.url,
  };
}

export const notificationRoutes = new Hono<{ Bindings: Env }>();

notificationRoutes.get('/notificaciones/plantillas', (c) => {
  const phoneNumberId = c.env.WHATSAPP_PHONE_NUMBER_ID || DEFAULT_WHATSAPP_PHONE_NUMBER_ID;
  const wabaId = c.env.WHATSAPP_WABA_ID || DEFAULT_WHATSAPP_WABA_ID;
  const appId = c.env.META_APP_ID || DEFAULT_META_APP_ID;

  return c.json({
    ok: true,
    meta_app_id: appId,
    waba_id: wabaId,
    phone_number_id: phoneNumberId,
    graph_version: META_GRAPH_VERSION,
    expected_webhook_url: 'https://api.domixmensajeria.com/api/whatsapp',
    total_templates: WHATSAPP_TEMPLATE_LIST.length,
    channels: {
      whatsapp_configured: Boolean(c.env.WHATSAPP_ACCESS_TOKEN && phoneNumberId),
      whatsapp_webhook_signed: Boolean(c.env.WHATSAPP_VERIFY_TOKEN && c.env.WHATSAPP_APP_SECRET),
      sms_configured: Boolean(c.env.INALAMBRIA_API_KEY),
      email_configured: Boolean(c.env.RESEND_API_KEY),
    },
    templates: WHATSAPP_TEMPLATE_LIST.map((t) => ({
      name: t.name,
      category: t.category,
      language: t.language,
      description: t.description,
      params: t.paramNames,
      meta_payload: buildMetaTemplateCreatePayload(t),
    })),
  });
});

notificationRoutes.post('/notificaciones/enviar', async (c) => {
  const isStaff = await verifyStaffToken(c.env, c.req.header('x-domix-token'));
  const isWebhook = await verifyWebhookSecret(c.env, c.req.header('x-domix-secret'));
  if (!isStaff && !isWebhook) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }

  const raw = await c.req.json().catch(() => null);
  const parsed = SendNotificationSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'parametros_invalidos' }, 400);
  }

  const { template, phone, email, params, always_email } = parsed.data;
  if (!phone && !email) {
    return c.json({ ok: false, error: 'destino_requerido' }, 400);
  }

  const result = await sendNotificationCascade(c.env, {
    templateName: template,
    params,
    phone,
    email,
    alwaysEmail: always_email,
  });

  return c.json(
    {
      ok: result.ok,
      template,
      canal: result.canal,
      attempts: result.attempts,
    },
    result.ok ? 200 : 502,
  );
});
