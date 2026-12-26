import { dbRpc } from './supabaseRest';
import { tokenMeta } from './supabaseRest';
import { DEFAULT_WHATSAPP_PHONE_NUMBER_ID, META_GRAPH_VERSION } from './whatsappTemplates';

/**
 * Envía el menú interactivo tipo ManyChat (lista de opciones clicables) por WhatsApp Cloud API.
 */
export async function sendWhatsAppInteractiveMenu(
  env: Env,
  toWaId: string,
  opts?: { body?: string },
): Promise<{ ok: boolean; error?: string }> {
  const phoneId = env.WHATSAPP_PHONE_NUMBER_ID || DEFAULT_WHATSAPP_PHONE_NUMBER_ID;
  const tok = tokenMeta(env.WHATSAPP_ACCESS_TOKEN);
  if (!tok || !phoneId) return { ok: false, error: 'whatsapp_no_configurado' };

  const body =
    opts?.body ||
    '👋✨ ¡Hola! Bienvenido a *Domix Mensajería & Logística* (Buenaventura ⇄ Cali).\n\nToca *Ver opciones* y elige el servicio que necesitas 👇';

  try {
    const res = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${phoneId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tok}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: toWaId.replace(/\D/g, ''),
          type: 'interactive',
          interactive: {
            type: 'list',
            header: { type: 'text', text: 'Domix · ¿Qué llevamos hoy?' },
            body: { text: body },
            footer: { text: 'Rápido, seguro y con 1% en Puntos Domix' },
            action: {
              button: 'Ver opciones',
              sections: [
                {
                  title: 'Servicios',
                  rows: [
                    {
                      id: 'WA_DOMICILIO',
                      title: '🛵 Domicilios',
                      description: 'Comida, farmacia y compras',
                    },
                    {
                      id: 'WA_MANDADO',
                      title: '🛒 Mandados',
                      description: 'Compras, filas y diligencias',
                    },
                    { id: 'WA_CALI', title: '🚗 Viajes a Cali', description: 'Aparta tu puesto' },
                    {
                      id: 'WA_ENCOMIENDA',
                      title: '📦 Encomiendas a Cali',
                      description: 'Por medidas y peso',
                    },
                  ],
                },
                {
                  title: 'Negocios y más',
                  rows: [
                    {
                      id: 'WA_B2B',
                      title: '🏢 Bodega y logística',
                      description: '3 niveles B2B y masiva',
                    },
                    {
                      id: 'WA_TRABAJAR',
                      title: '💼 Conductores',
                      description: 'Moto o placa blanca',
                    },
                  ],
                },
              ],
            },
          },
        }),
      },
    );
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      console.error(JSON.stringify({ wa_menu_error: err.error?.message || res.status }));
      return { ok: false, error: err.error?.message || `wa_http_${res.status}` };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'wa_timeout' };
  }
}

/**
 * Envía una respuesta de texto con botones rápidos según la opción seleccionada o palabra clave.
 */
export async function sendWhatsAppConditionalReply(
  env: Env,
  toWaId: string,
  inputText: string,
  rowId?: string,
): Promise<{ ok: boolean; error?: string }> {
  const id = (rowId ?? '').toUpperCase();
  const t = inputText.toLowerCase().trim();

  let replyText: string;
  let imageUrl: string;
  if (/^(baja|stop|darme de baja|no m[aá]s mensajes)[.!]?$/.test(t)) {
    await dbRpc(env, 'datos_autorizar', {
      p: {
        telefono: toWaId,
        tipo: 'promociones',
        version: 'whatsapp',
        origen: 'whatsapp',
        acepta: false,
      },
    });
    imageUrl = 'https://domixmensajeria.com/og-v2.jpg';
    replyText =
      'Listo. No te enviaremos más promociones.\n\nLos avisos de tus pedidos y tiquetes siguen llegando mientras uses Domix.';
  } else if (id === 'WA_DOMICILIO' || /\b(domicilio|domi|comida|moto)\b/.test(t)) {
    imageUrl = 'https://domixmensajeria.com/banners/banner-domicilios.jpg';
    replyText =
      '🛵💨 *Domicilios rápidos en Buenaventura*\n\nCon seguimiento GPS en vivo y *Puntos Domix*.\n👉 Pídelo en 1 minuto:\nhttps://domixmensajeria.com/pedir?tipo=domicilio';
  } else if (id === 'WA_MANDADO' || /\b(mandado|compras|farmacia|diligencia|mercado)\b/.test(t)) {
    imageUrl = 'https://domixmensajeria.com/banners/banner-domicilios.jpg';
    replyText =
      '🛒✅ *Mandados a tu medida*\n\nCompras, diligencias o entregas de punto a punto.\n👉 Solicítalo aquí:\nhttps://domixmensajeria.com/pedir?tipo=mandado';
  } else if (id === 'WA_CALI' || /\b(cali|viaje|puesto|placa blanca|carro)\b/.test(t)) {
    imageUrl = 'https://domixmensajeria.com/banners/banner-cali-corredor.jpg';
    replyText =
      '🚗🛣️ *Viajes Buenaventura ⇄ Cali*\n\nReserva tu puesto en vehículo de placa blanca, seguro y sin filas.\n👉 Elige tu horario:\nhttps://domixmensajeria.com/cali';
  } else if (id === 'WA_ENCOMIENDA' || /\b(encomienda|paquete|caja|carga|sobre)\b/.test(t)) {
    imageUrl = 'https://domixmensajeria.com/banners/banner-cali-corredor.jpg';
    replyText =
      '📦🚀 *Encomiendas Buenaventura ⇄ Cali*\n\nCajas y paquetes por medidas y peso, con PIN de entrega.\n👉 Cotiza y programa aquí:\nhttps://domixmensajeria.com/cali/encomienda';
  } else if (
    id === 'WA_B2B' ||
    /\b(bodega|logistica|logística|masiva|empresa|negocio|lote)\b/.test(t)
  ) {
    imageUrl = 'https://domixmensajeria.com/banners/banner-bodega-b2b.jpg';
    replyText =
      '🏢📈 *Domix para Negocios (B2B)*\n\n• Distribución masiva programada.\n• Bodega y almacenamiento en *3 niveles B2B*.\n• Panel de control + GPS en vivo.\n👉 https://negocios.domixmensajeria.com';
  } else if (
    id === 'WA_TRABAJAR' ||
    /\b(trabajar|conductor|repartidor|unirme|vacante|empleo)\b/.test(t)
  ) {
    imageUrl = 'https://domixmensajeria.com/og-v2.jpg';
    replyText =
      '💼🔥 *¡Genera ingresos con Domix!*\n\n• 🛵 Repartidor en moto: *60%* por servicio.\n• 🚗 Placa blanca: *90%* por servicio.\n👉 Regístrate hoy:\nhttps://app.domixmensajeria.com';
  } else {
    return sendWhatsAppInteractiveMenu(env, toWaId);
  }

  const phoneId = env.WHATSAPP_PHONE_NUMBER_ID || DEFAULT_WHATSAPP_PHONE_NUMBER_ID;
  const tok = tokenMeta(env.WHATSAPP_ACCESS_TOKEN);
  if (!tok || !phoneId) return { ok: false, error: 'whatsapp_no_configurado' };

  try {
    const res = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${phoneId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tok}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: toWaId.replace(/\D/g, ''),
          type: 'interactive',
          interactive: {
            type: 'button',
            header: { type: 'image', image: { link: imageUrl } },
            body: { text: replyText },
            action: {
              buttons: [
                { type: 'reply', reply: { id: 'WA_MENU', title: '📋 Ver menú' } },
                { type: 'reply', reply: { id: 'WA_TRABAJAR', title: '💼 Trabajar' } },
              ],
            },
          },
        }),
      },
    );
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      console.error(JSON.stringify({ wa_menu_error: err.error?.message || res.status }));
      return { ok: false, error: err.error?.message || `wa_http_${res.status}` };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'wa_timeout' };
  }
}
