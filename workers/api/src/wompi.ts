import { wompiFlow } from '@domix/core';
import { dbRpc, dbSelect, sha256Hex } from './supabaseRest';

type HandlerResult = { status: number; body: Record<string, unknown> };

/**
 * Shared Wompi checkout signing handler used by `/api/wompi/checkout` and `/functions/v1/wompi-firma`.
 */
export async function processWompiCheckout(
  env: Env,
  input: { reference?: string; tracking_code?: string },
): Promise<HandlerResult> {
  const ref = String(input.reference ?? '').trim();
  const flow = wompiFlow(ref);
  if (!flow) return { status: 400, body: { ok: false, error: 'referencia_invalida' } };

  if (!env.WOMPI_INTEGRITY_SECRET || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return { status: 503, body: { ok: false, error: 'wompi_no_configurado' } };
  }

  const tabla =
    flow === 'cliente'
      ? 'recargas_wompi_cliente'
      : flow === 'servicio'
        ? 'pagos_servicio_wompi'
        : 'recargas_wompi';
  const rows = await dbSelect<{ monto: number; estado: string; created_at: string }>(
    env,
    tabla,
    `reference=eq.${encodeURIComponent(ref)}&select=monto,estado,created_at&limit=1`,
  );
  const row = rows[0];
  if (!row || row.estado !== 'pendiente') {
    return { status: 404, body: { ok: false, error: 'recarga_no_disponible' } };
  }
  if (Date.now() - new Date(row.created_at).getTime() > 3_600_000) {
    return { status: 410, body: { ok: false, error: 'recarga_vencida' } };
  }

  const centavos = Math.round(Number(row.monto) * 100);
  const firma = await sha256Hex(`${ref}${centavos}COP${env.WOMPI_INTEGRITY_SECRET}`);
  const site = env.SITE_URL || 'https://domixmensajeria.com';
  const app = env.APP_URL || 'https://app.domixmensajeria.com';
  const redirect =
    flow === 'cliente'
      ? `${site}/cuenta?recarga=${ref}`
      : flow === 'servicio'
        ? `${site}/seguimiento/${encodeURIComponent(input.tracking_code || '')}?pago=${ref}`
        : `${app}/ganancias?recarga=${ref}`;

  const url =
    'https://checkout.wompi.co/p/?' +
    new URLSearchParams({
      'public-key': env.WOMPI_PUBLIC_KEY,
      currency: 'COP',
      'amount-in-cents': String(centavos),
      reference: ref,
      'signature:integrity': firma,
      'redirect-url': redirect,
    }).toString();

  return { status: 200, body: { ok: true, url } };
}

/**
 * Shared triple-verified Wompi webhook handler used by `/api/wompi/webhook` and `/functions/v1/wompi-webhook`.
 */
export async function processWompiWebhook(
  env: Env,
  rawEvent: unknown,
  headerChecksum?: string,
): Promise<HandlerResult> {
  const secreto = env.WOMPI_EVENTS_SECRET;
  if (!secreto) return { status: 503, body: { ok: false, error: 'wompi_no_configurado' } };

  const ev = rawEvent as {
    event?: string;
    data?: { transaction?: Record<string, unknown> };
    signature?: { properties?: string[]; checksum?: string };
    timestamp?: number;
  } | null;
  if (!ev || typeof ev !== 'object') {
    return { status: 400, body: { ok: false, error: 'json_invalido' } };
  }

  const leer = (obj: unknown, ruta: string) =>
    ruta.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);

  const props = ev.signature?.properties ?? [];
  const concat =
    props.map((p) => String(leer(ev.data, p) ?? '')).join('') +
    String(ev.timestamp ?? '') +
    secreto;
  const esperado = await sha256Hex(concat);
  const recibido = (ev.signature?.checksum ?? headerChecksum ?? '').toLowerCase();
  if (!props.length || esperado !== recibido) {
    return { status: 401, body: { ok: false, error: 'firma_invalida' } };
  }

  if (ev.event !== 'transaction.updated') {
    return { status: 200, body: { ok: true, omitido: 'evento' } };
  }
  const t = ev.data?.transaction ?? {};
  const id = String(t.id ?? '');
  const ref = String(t.reference ?? '');
  const flow = wompiFlow(ref);
  if (!id || !flow) return { status: 200, body: { ok: true, omitido: 'no_es_nuestra' } };

  const wompiApi = env.WOMPI_PUBLIC_KEY?.startsWith('pub_test')
    ? 'https://sandbox.wompi.co/v1'
    : 'https://production.wompi.co/v1';
  const realRes = await fetch(`${wompiApi}/transactions/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${env.WOMPI_PUBLIC_KEY}` },
  });
  if (!realRes.ok) return { status: 502, body: { ok: false, error: 'no_pude_confirmar' } };
  const real = ((await realRes.json()) as { data?: Record<string, unknown> }).data;
  if (!real || String(real.reference) !== ref) {
    return { status: 400, body: { ok: false, error: 'referencia_no_coincide' } };
  }

  const estado = String(real.status);
  if (estado === 'PENDING') return { status: 200, body: { ok: true, omitido: 'pendiente' } };
  const aprobada = estado === 'APPROVED';
  if (!aprobada && !['DECLINED', 'VOIDED', 'ERROR'].includes(estado)) {
    return { status: 200, body: { ok: true, omitido: estado } };
  }

  const rpcNombre =
    flow === 'cliente'
      ? 'wompi_acreditar_cliente'
      : flow === 'servicio'
        ? 'wompi_acreditar_servicio'
        : 'wompi_acreditar';
  const rpcRes = await dbRpc(env, rpcNombre, {
    p_reference: ref,
    p_tx: id,
    p_centavos: Number(real.amount_in_cents ?? 0),
    p_aprobada: aprobada,
  });
  return {
    status: rpcRes.ok ? 200 : 400,
    body: { ok: rpcRes.ok, resultado: rpcRes.data },
  };
}
