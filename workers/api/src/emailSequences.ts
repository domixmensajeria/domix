import { Hono } from 'hono';
import { z } from 'zod';
import { escapeHtml, renderDomixEmail, sendResendEmail } from './supabaseRest';

export type DomixRole = 'cliente' | 'repartidor' | 'placa_blanca' | 'negocio';

interface SequenceEmail {
  subject: string;
  eyebrow: string;
  title: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
}

export function buildWelcomeEmail(role: DomixRole, nombre?: string): SequenceEmail {
  const saludo = nombre?.trim() ? `Hola, ${escapeHtml(nombre.trim().split(' ')[0]!)}` : 'Hola';

  switch (role) {
    case 'repartidor':
      return {
        subject: 'Bienvenido a Domix Conductores · Gana el 60% en tu moto',
        eyebrow: 'Repartidor · Moto',
        title: `${saludo}, tu cuenta de repartidor está en camino`,
        bodyHtml: `
          <p>Gracias por postularte en <strong>Domix Mensajería</strong>. Con tu moto en Buenaventura puedes ganar el <strong>60%</strong> de cada domicilio, mandado o distribución masiva.</p>
          <p style="margin:14px 0 6px"><strong>Tus siguientes pasos (checklist):</strong></p>
          <ul style="margin:0;padding-left:18px;color:#334155">
            <li>Sube tu cédula, licencia, SOAT y tecnomecánica en la app.</li>
            <li>Espera la verificación del equipo de operaciones (te avisamos por WhatsApp y correo).</li>
            <li>Activa tu turno en <em>Mi Cabina</em> y empieza a recibir servicios al instante.</li>
          </ul>`,
        ctaLabel: 'Ir a Domix Conductores',
        ctaUrl: 'https://app.domixmensajeria.com',
      };

    case 'placa_blanca':
      return {
        subject: 'Bienvenido a Domix · Corredor Buenaventura ⇄ Cali (90/10)',
        eyebrow: 'Placa blanca',
        title: `${saludo}, gracias por unir tu vehículo a Domix`,
        bodyHtml: `
          <p>Los conductores de <strong>placa blanca</strong> en el corredor Buenaventura ⇄ Cali conservan el <strong>90%</strong> de cada viaje y encomienda.</p>
          <p style="margin:14px 0 6px"><strong>Para activar tu vehículo:</strong></p>
          <ul style="margin:0;padding-left:18px;color:#334155">
            <li>Carga tu tarjeta de operación, SOAT y revisión tecnomecánica vigente.</li>
            <li>Configura tu capacidad de puestos y espacio para encomiendas.</li>
            <li>Cuando seas aprobado, podrás publicar tus salidas programadas hacia Cali o Buenaventura.</li>
          </ul>`,
        ctaLabel: 'Completar mi perfil',
        ctaUrl: 'https://app.domixmensajeria.com',
      };

    case 'negocio':
      return {
        subject: 'Bienvenido a Domix para Negocios · Logística B2B',
        eyebrow: 'Negocios · B2B',
        title: `${saludo}, escala las entregas de tu empresa`,
        bodyHtml: `
          <p>Ya tienes acceso a la plataforma B2B de <strong>Domix Logística</strong> en Buenaventura y Cali:</p>
          <ul style="margin:8px 0 0;padding-left:18px;color:#334155">
            <li><strong>Distribución masiva:</strong> lotes de entregas programadas para hoy o mañana desde $4.000 por punto.</li>
            <li><strong>Bodega y almacenamiento:</strong> 3 niveles B2B adaptados a tu volumen.</li>
            <li><strong>Seguimiento GPS en vivo</strong> y control de recaudo desde tu panel.</li>
          </ul>`,
        ctaLabel: 'Abrir panel de negocios',
        ctaUrl: 'https://negocios.domixmensajeria.com',
      };

    case 'cliente':
    default:
      return {
        subject: 'Bienvenido a Domix · Buenaventura y Cali en un solo lugar',
        eyebrow: 'Bienvenido',
        title: `${saludo}, ¿qué llevamos hoy?`,
        bodyHtml: `
          <p>Gracias por crear tu cuenta en <strong>Domix</strong>. Ya puedes pedir:</p>
          <ul style="margin:8px 0 0;padding-left:18px;color:#334155">
            <li><strong>Domicilios y mandados</strong> rápidos en Buenaventura.</li>
            <li><strong>Viajes y encomiendas a Cali</strong> con reserva de puesto.</li>
            <li><strong>Distribución masiva</strong> para tu negocio.</li>
          </ul>
          <p style="margin-top:14px">Además, con cada servicio acumulas <strong>Puntos Domix</strong> (1% de cashback en tu billetera, vigentes por 60 días).</p>`,
        ctaLabel: 'Pedir mi primer servicio',
        ctaUrl: 'https://domixmensajeria.com',
      };
  }
}

export async function sendWelcomeEmailByRole(
  env: Env,
  opts: { email: string; role: DomixRole; nombre?: string },
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const tpl = buildWelcomeEmail(opts.role, opts.nombre);
  return sendResendEmail(env, {
    to: opts.email,
    subject: tpl.subject,
    html: renderDomixEmail({
      eyebrow: tpl.eyebrow,
      title: tpl.title,
      bodyHtml: tpl.bodyHtml,
      ctaLabel: tpl.ctaLabel,
      ctaUrl: tpl.ctaUrl,
    }),
  });
}

export async function sendRecoveryOtpEmail(
  env: Env,
  opts: { email: string; codigo: string; nombre?: string },
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const saludo = opts.nombre?.trim() ? `Hola, ${escapeHtml(opts.nombre.trim().split(' ')[0]!)}` : 'Hola';
  return sendResendEmail(env, {
    to: opts.email,
    subject: `Tu código para recuperar tu clave en Domix: ${opts.codigo}`,
    html: renderDomixEmail({
      eyebrow: 'Seguridad',
      title: `${saludo}, recupera tu contraseña`,
      bodyHtml:
        '<p>Recibimos una solicitud para restablecer tu clave en Domix. Usa este código dentro de la app (vence en 10 minutos):</p><p style="font-size:13px;color:#616E80">Si no fuiste tú, puedes ignorar este correo de forma segura.</p>',
      highlight: { label: 'Código de verificación', value: opts.codigo },
    }),
  });
}

const WelcomeSchema = z.object({
  email: z.string().email(),
  role: z.enum(['cliente', 'repartidor', 'placa_blanca', 'negocio']),
  nombre: z.string().max(120).optional(),
});

export const emailSequenceRoutes = new Hono<{ Bindings: Env }>();

emailSequenceRoutes.post('/api/emails/welcome-sequence', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = WelcomeSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'datos_invalidos' }, 400);
  }
  const res = await sendWelcomeEmailByRole(c.env, parsed.data);
  return c.json(res, res.ok ? 200 : 502);
});
