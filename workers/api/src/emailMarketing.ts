import { Hono } from 'hono';
import { z } from 'zod';
import { puedeEnviarCorreos } from './emailSequences';
import { escapeHtml, sendResendEmail } from './supabaseRest';

export type MarketingTemplateId =
  | 'bienvenida_cliente'
  | 'bienvenida_repartidor'
  | 'bienvenida_placa_blanca'
  | 'b2b_negocios'
  | 'resumen_servicio';

function shellEmail(opts: {
  preheader: string;
  eyebrow: string;
  heroImg: string;
  heroAlt: string;
  title: string;
  subtitle: string;
  contentRowsHtml: string;
  ctaLabel: string;
  ctaUrl: string;
}): string {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<title>${escapeHtml(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#EFECE6;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;color:#0E2238;-webkit-font-smoothing:antialiased">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(opts.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#EFECE6;padding:24px 12px">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background-color:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E2DDD4">
          <!-- Header (100% table layout, zero flexbox for Gmail/Outlook) -->
          <tr>
            <td style="background-color:#0E2238;padding:18px 26px">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="left" valign="middle" style="font-size:24px;font-weight:900;font-style:italic;letter-spacing:-0.04em;color:#FFFFFF">
                    Domi<span style="color:#7CC243">X</span>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#1E3A2F;color:#A8E06E;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase">${escapeHtml(opts.eyebrow)}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Hero Image -->
          <tr>
            <td style="background-color:#0E2238;padding:0;line-height:0">
              <img src="${escapeHtml(opts.heroImg)}" alt="${escapeHtml(opts.heroAlt)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0">
            </td>
          </tr>
          <!-- Headline -->
          <tr>
            <td style="padding:32px 30px 10px">
              <h1 style="margin:0 0 10px;font-size:26px;line-height:1.22;font-weight:800;color:#0E2238">${escapeHtml(opts.title)}</h1>
              <p style="margin:0;font-size:15px;line-height:1.65;color:#475569">${escapeHtml(opts.subtitle)}</p>
            </td>
          </tr>
          <!-- Body Blocks -->
          ${opts.contentRowsHtml}
          <!-- CTA -->
          <tr>
            <td align="center" style="padding:18px 30px 34px">
              <a href="${escapeHtml(opts.ctaUrl)}" style="display:inline-block;background-color:#0E2238;color:#FFFFFF;font-size:15px;font-weight:700;text-decoration:none;padding:15px 34px;border-radius:999px">${escapeHtml(opts.ctaLabel)}</a>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#F7F5F1;padding:22px 28px;border-top:1px solid #EAE5DC;text-align:center;font-size:12px;line-height:1.6;color:#616E80">
              <strong style="color:#0E2238">Domix Mensajer&iacute;a &amp; Log&iacute;stica S.A.S.</strong><br>
              Buenaventura &#8644; Cali &middot; Valle del Cauca, Colombia<br>
              <a href="https://domixmensajeria.com" style="color:#0E2238;font-weight:700;text-decoration:none">domixmensajeria.com</a>
              &nbsp;&middot;&nbsp;
              <a href="https://negocios.domixmensajeria.com" style="color:#616E80;text-decoration:none">Negocios</a>
              &nbsp;&middot;&nbsp;
              <a href="https://domixmensajeria.com/privacidad" style="color:#616E80;text-decoration:none">Privacidad</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function twoColCards(
  left: { tag: string; title: string; desc: string },
  right: { tag: string; title: string; desc: string },
): string {
  return `<tr>
    <td style="padding:8px 30px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <tr>
          <td width="48%" valign="top" style="background-color:#F7F5F1;border-radius:14px;padding:16px;border:1px solid #EAE5DC">
            <div style="font-size:11px;font-weight:700;color:#4F8C1D;text-transform:uppercase;letter-spacing:0.06em">${escapeHtml(left.tag)}</div>
            <div style="margin-top:4px;font-size:16px;font-weight:800;color:#0E2238">${escapeHtml(left.title)}</div>
            <div style="margin-top:4px;font-size:13px;line-height:1.5;color:#475569">${escapeHtml(left.desc)}</div>
          </td>
          <td width="4%">&nbsp;</td>
          <td width="48%" valign="top" style="background-color:#F7F5F1;border-radius:14px;padding:16px;border:1px solid #EAE5DC">
            <div style="font-size:11px;font-weight:700;color:#4F8C1D;text-transform:uppercase;letter-spacing:0.06em">${escapeHtml(right.tag)}</div>
            <div style="margin-top:4px;font-size:16px;font-weight:800;color:#0E2238">${escapeHtml(right.title)}</div>
            <div style="margin-top:4px;font-size:13px;line-height:1.5;color:#475569">${escapeHtml(right.desc)}</div>
          </td>
        </tr>
      </table>
    </td>
  </tr>`;
}

function calloutBox(label: string, headline: string, note: string): string {
  return `<tr>
    <td style="padding:14px 30px 6px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0E2238;border-radius:16px">
        <tr>
          <td style="padding:20px 22px;text-align:center">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.09em;text-transform:uppercase;color:#A8E06E">${escapeHtml(label)}</div>
            <div style="margin-top:6px;font-size:22px;font-weight:800;color:#FFFFFF">${escapeHtml(headline)}</div>
            <div style="margin-top:6px;font-size:13px;line-height:1.5;color:#CBD5E1">${escapeHtml(note)}</div>
          </td>
        </tr>
      </table>
    </td>
  </tr>`;
}

export function buildMarketingEmail(
  template: MarketingTemplateId,
  opts?: { nombre?: string; codigo?: string; ruta?: string; valor?: string },
): { subject: string; html: string } {
  const saludo = opts?.nombre?.trim() ? opts.nombre.trim().split(' ')[0]! : 'equipo';

  switch (template) {
    case 'bienvenida_repartidor':
      return {
        subject: `¡Bienvenido a Domix Conductores, ${saludo}! Gana el 60%`,
        html: shellEmail({
          preheader: 'Activa tu moto en Buenaventura y conserva el 60% de cada servicio.',
          eyebrow: 'Repartidor · 60%',
          heroImg: 'https://domixmensajeria.com/banners/banner-domicilios.jpg',
          heroAlt: 'Repartidor Domix en moto',
          title: `Hola ${saludo}, tu moto empieza a generar hoy`,
          subtitle:
            'En Domix conservas el 60% de cada domicilio, mandado y entrega masiva que completes en Buenaventura.',
          contentRowsHtml:
            calloutBox(
              'Tu comisión',
              '60% para ti · 40% plataforma',
              'Liquidación clara desde tu billetera en la app.',
            ) +
            twoColCards(
              {
                tag: 'Paso 1',
                title: 'Sube tus documentos',
                desc: 'Cédula, licencia, SOAT y tecnomecánica vigente.',
              },
              {
                tag: 'Paso 2',
                title: 'Activa Mi Cabina',
                desc: 'Recibe servicios en vivo apenas seas aprobado.',
              },
            ),
          ctaLabel: 'Ir a Domix Conductores',
          ctaUrl: 'https://app.domixmensajeria.com',
        }),
      };

    case 'bienvenida_placa_blanca':
      return {
        subject: `Domix Placa Blanca: conserva el 90% en Buenaventura ⇄ Cali`,
        html: shellEmail({
          preheader: 'Publica tus salidas y llena puestos y encomiendas en cada viaje.',
          eyebrow: 'Placa Blanca · 90%',
          heroImg: 'https://domixmensajeria.com/banners/banner-cali-corredor.jpg',
          heroAlt: 'Corredor Buenaventura a Cali',
          title: `Hola ${saludo}, maximiza cada viaje a Cali`,
          subtitle:
            'Los conductores de placa blanca conservan el 90% de cada puesto y encomienda en el corredor Buenaventura ⇄ Cali.',
          contentRowsHtml:
            calloutBox(
              'Corredor activo',
              '90% para ti · $63.000 por puesto',
              'Sin intermediarios innecesarios y con pasajeros verificados.',
            ) +
            twoColCards(
              {
                tag: 'Viajes',
                title: 'Publica tus horarios',
                desc: 'Controla tus puestos disponibles en tiempo real.',
              },
              {
                tag: 'Carga',
                title: 'Suma encomiendas',
                desc: 'Aprovecha el espacio libre de tu baúl.',
              },
            ),
          ctaLabel: 'Completar mi perfil',
          ctaUrl: 'https://app.domixmensajeria.com',
        }),
      };

    case 'b2b_negocios':
      return {
        subject: 'Escala las entregas de tu empresa con Domix B2B',
        html: shellEmail({
          preheader: '3 niveles de bodega, distribución masiva y seguimiento GPS en vivo.',
          eyebrow: 'Logística B2B',
          heroImg: 'https://domixmensajeria.com/banners/banner-bodega-b2b.jpg',
          heroAlt: 'Bodega y logística B2B Domix',
          title: `Logística inteligente para tu negocio`,
          subtitle:
            'Centraliza tu inventario, despacha lotes masivos en una sola ruta y haz seguimiento GPS en vivo desde tu panel.',
          contentRowsHtml:
            twoColCards(
              {
                tag: 'Masiva',
                title: 'Desde $4.000 / punto',
                desc: 'De 1 a 60 entregas programadas hoy o mañana.',
              },
              {
                tag: 'Bodega',
                title: '3 niveles B2B',
                desc: 'Almacenamiento desde $1.000 por unidad al mes.',
              },
            ) +
            calloutBox(
              'Control total',
              'Panel GPS + Recaudo Claro',
              'Ideal para e-commerce, farmacias, restaurantes y distribuidoras.',
            ),
          ctaLabel: 'Abrir Domix para Negocios',
          ctaUrl: 'https://negocios.domixmensajeria.com',
        }),
      };

    case 'resumen_servicio':
      return {
        subject: `Resumen de tu servicio Domix ${opts?.codigo ?? ''}`.trim(),
        html: shellEmail({
          preheader: 'Gracias por confiar en Domix. Aquí tienes el resumen de tu envío.',
          eyebrow: 'Completado',
          heroImg: 'https://domixmensajeria.com/og-v2.jpg',
          heroAlt: 'Servicio completado Domix',
          title: `¡Gracias por usar Domix, ${saludo}!`,
          subtitle: `Tu servicio ${opts?.codigo ? `(${opts.codigo})` : ''} se completó con éxito.`,
          contentRowsHtml: twoColCards(
            {
              tag: 'Ruta',
              title: opts?.ruta || 'Buenaventura',
              desc: 'Entrega verificada con seguimiento en vivo.',
            },
            {
              tag: 'Total pagado',
              title: opts?.valor || '$8.000',
              desc: 'Sumaste 1% en Puntos Domix a tu billetera.',
            },
          ),
          ctaLabel: 'Ver en Actividad',
          ctaUrl: 'https://domixmensajeria.com/pedidos',
        }),
      };

    case 'bienvenida_cliente':
    default:
      return {
        subject: `¡Bienvenido a Domix, ${saludo}! Buenaventura ⇄ Cali en un toque`,
        html: shellEmail({
          preheader:
            'Domicilios, mandados, viajes a Cali y distribución masiva con 1% de cashback.',
          eyebrow: 'Bienvenido',
          heroImg: 'https://domixmensajeria.com/og-v2.jpg',
          heroAlt: 'Domix Mensajería y Logística',
          title: `Hola ${saludo}, ¿qué llevamos hoy?`,
          subtitle:
            'Ya tienes acceso a toda la red Domix en Buenaventura y Cali. Pide en segundos, paga con saldo o tarjeta y sigue cada movimiento en vivo.',
          contentRowsHtml:
            twoColCards(
              {
                tag: 'Desde $6.000',
                title: 'Domicilios',
                desc: 'Comida, farmacia y entregas rápidas puerta a puerta.',
              },
              {
                tag: 'Desde $5.000',
                title: 'Mandados',
                desc: 'Compras, filas y diligencias hechas por ti.',
              },
            ) +
            twoColCards(
              {
                tag: '$70.000 / puesto',
                title: 'Viajes a Cali',
                desc: 'Vehículos placa blanca cómodos y seguros.',
              },
              {
                tag: 'Desde $4.000',
                title: 'Distribución',
                desc: 'Rutas masivas y bodega B2B para tu negocio.',
              },
            ) +
            calloutBox(
              'Beneficio exclusivo',
              'Puntos Domix · 1% Cashback',
              '1 punto por cada $2.000 · vigentes por 60 días.',
            ),
          ctaLabel: 'Pedir mi primer servicio',
          ctaUrl: 'https://domixmensajeria.com',
        }),
      };
  }
}

const MarketingSchema = z.object({
  email: z.string().email(),
  template: z.enum([
    'bienvenida_cliente',
    'bienvenida_repartidor',
    'bienvenida_placa_blanca',
    'b2b_negocios',
    'resumen_servicio',
  ]),
  nombre: z.string().max(120).optional(),
  codigo: z.string().max(40).optional(),
  ruta: z.string().max(160).optional(),
  valor: z.string().max(40).optional(),
});

export const emailMarketingRoutes = new Hono<{ Bindings: Env }>();

emailMarketingRoutes.post('/api/emails/marketing', async (c) => {
  if (!(await puedeEnviarCorreos(c.env, c.req.raw.headers))) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }
  const parsed = MarketingSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ ok: false, error: 'datos_invalidos' }, 400);
  const { email, template, ...opts } = parsed.data;
  const tpl = buildMarketingEmail(template, opts);
  const res = await sendResendEmail(c.env, { to: email, subject: tpl.subject, html: tpl.html });
  return c.json(res, res.ok ? 200 : 502);
});
