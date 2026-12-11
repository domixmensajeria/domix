// Prepara el cobro de una recarga: firma la referencia con el secreto de integridad de Wompi
// (así nadie puede cambiar el monto) y devuelve el enlace de pago.
// Body: { reference }   (la referencia la crea el conductor con la RPC wompi_crear_recarga)
import { CORS, json, admin } from '../_shared/comun.ts';
import { sha256Hex } from '../_shared/comun.ts';

const LLAVE_PUBLICA = Deno.env.get('WOMPI_PUBLIC_KEY') ?? 'pub_prod_jzLjKsReqO81ScnWNQPgetqgIGbo1Chd';
const APP = 'https://app.domixmensajeria.com';
const SITE = 'https://domixmensajeria.com';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);
  const secreto = Deno.env.get('WOMPI_INTEGRITY_SECRET');
  if (!secreto) return json({ ok: false, error: 'wompi_no_configurado' }, 503);

  let b: { reference?: string; tracking_code?: string };
  try { b = await req.json(); } catch { return json({ ok: false, error: 'json_invalido' }, 400); }
  const ref = String(b.reference ?? '').trim();
  if (!/^DX[CS]?-[A-Z0-9]{16}$/.test(ref)) return json({ ok: false, error: 'referencia_invalida' }, 400);

  const db = admin();
  const tabla = ref.startsWith('DXC-') ? 'recargas_wompi_cliente' : ref.startsWith('DXS-') ? 'pagos_servicio_wompi' : 'recargas_wompi';
  const { data: r } = await db.from(tabla).select('monto, estado, created_at').eq('reference', ref).maybeSingle();
  if (!r || r.estado !== 'pendiente') return json({ ok: false, error: 'recarga_no_disponible' }, 404);
  if (Date.now() - new Date(r.created_at).getTime() > 3600_000) return json({ ok: false, error: 'recarga_vencida' }, 410);

  const centavos = Math.round(Number(r.monto) * 100);
  const firma = await sha256Hex(`${ref}${centavos}COP${secreto}`);
  const redirect = ref.startsWith('DXC-')
    ? `${SITE}/cuenta?recarga=${ref}`
    : ref.startsWith('DXS-')
      ? `${SITE}/seguimiento/${encodeURIComponent(b.tracking_code || '')}?pago=${ref}`
      : `${APP}/ganancias?recarga=${ref}`;

  const url = 'https://checkout.wompi.co/p/?' + new URLSearchParams({
    'public-key': LLAVE_PUBLICA,
    currency: 'COP',
    'amount-in-cents': String(centavos),
    reference: ref,
    'signature:integrity': firma,
    'redirect-url': redirect,
  }).toString();
  return json({ ok: true, url });
});
