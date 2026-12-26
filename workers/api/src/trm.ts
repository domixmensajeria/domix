import { Hono } from 'hono';
import { conBorde } from './borde';

/** TRM oficial (Superintendencia Financiera, datos abiertos de Colombia). Cambia una vez al día. */
const FUENTE =
  'https://www.datos.gov.co/resource/32sa-8pi3.json?$select=valor,vigenciadesde,vigenciahasta&$order=vigenciadesde%20DESC&$limit=5';

export function trmDelDia(
  filas: Array<{ valor?: string; vigenciadesde?: string; vigenciahasta?: string }>,
  hoy: string,
): { trm: number; fecha: string } | null {
  // La de mañana se publica desde la tarde: se usa la vigente hoy.
  const f = filas.find((x) => (x.vigenciadesde ?? '9').slice(0, 10) <= hoy);
  const trm = Number(f?.valor);
  return f && trm > 500 && trm < 20000 ? { trm, fecha: f.vigenciadesde!.slice(0, 10) } : null;
}

export const trmRoutes = new Hono<{ Bindings: Env }>();

trmRoutes.get('/trm', (c) =>
  conBorde('trm', { fresco: 3600, limite: 172800 }, c.executionCtx, async () => {
    const r = await fetch(FUENTE, { signal: AbortSignal.timeout(8000) }).catch(() => null);
    const hoy = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
    const dato = r?.ok ? trmDelDia((await r.json()) as Parameters<typeof trmDelDia>[0], hoy) : null;
    return dato ? c.json({ ok: true, ...dato }) : c.json({ ok: false }, 503);
  }),
);
