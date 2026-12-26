import { Hono, type Context } from 'hono';
import { dbRpc } from './supabaseRest';

/**
 * API para que las empresas conecten su tienda, inventario o software de facturación.
 * Se entra con `Authorization: Bearer dmx_…`, la llave que cada empresa crea en su panel.
 */
export const empresaApiRoutes = new Hono<{ Bindings: Env }>();

type Resultado = { ok: boolean; error?: string } & Record<string, unknown>;
const MENSAJE: Record<string, [401 | 404, string]> = {
  llave_invalida: [401, 'La llave no existe o fue borrada.'],
  no_existe: [404, 'No encontramos ese envío.'],
};

async function pedir(
  c: Context<{ Bindings: Env }>,
  accion: string,
  p: Record<string, unknown> = {},
  creado = false,
) {
  const llave = /^Bearer (dmx_[0-9a-f]{64})$/.exec(c.req.header('authorization') ?? '')?.[1];
  if (!llave) return c.json({ ok: false, error: MENSAJE.llave_invalida![1] }, 401);
  const { ok, data } = await dbRpc<Resultado>(c.env, 'empresa_api', {
    p_llave: llave,
    p_accion: accion,
    p,
  });
  if (!ok || !data) return c.json({ ok: false, error: 'Intenta de nuevo en un momento.' }, 503);
  if (!data.ok) {
    const [estado, texto] = MENSAJE[data.error ?? ''] ?? [422 as const, data.error];
    return c.json({ ok: false, error: texto }, estado);
  }
  return c.json(data, creado && !data.repetido ? 201 : 200);
}
const cuerpo = async (c: Context) => {
  const b: unknown = await c.req.json().catch(() => null);
  return b && typeof b === 'object' && !Array.isArray(b) ? (b as Record<string, unknown>) : {};
};

empresaApiRoutes.get('/productos', (c) => pedir(c, 'productos'));
empresaApiRoutes.post('/envios', async (c) => pedir(c, 'enviar', await cuerpo(c), true));
empresaApiRoutes.get('/envios/:codigo', (c) => pedir(c, 'ver', { codigo: c.req.param('codigo') }));
empresaApiRoutes.delete('/envios/:codigo', (c) =>
  pedir(c, 'cancelar', { codigo: c.req.param('codigo') }),
);
empresaApiRoutes.put('/envios/:codigo/factura', async (c) => {
  const b = await cuerpo(c);
  return pedir(c, 'factura', {
    codigo: c.req.param('codigo'),
    numero: String(b.numero ?? ''),
    cufe: String(b.cufe ?? ''),
  });
});
