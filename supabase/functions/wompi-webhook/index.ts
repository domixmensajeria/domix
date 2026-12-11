// Aviso de Wompi cuando cambia un pago. Se verifica de TRES formas antes de acreditar saldo:
//   1) firma del evento (secreto de eventos), 2) consulta directa a Wompi del estado real, 3) monto
//   y referencia iguales a los de la recarga creada. Es idempotente: reintentos no duplican saldo.
// URL a registrar en Wompi (Desarrolladores → Eventos): .../functions/v1/wompi-webhook
import { CORS, json, admin, sha256Hex } from '../_shared/comun.ts';

const LLAVE_PUBLICA = Deno.env.get('WOMPI_PUBLIC_KEY') ?? 'pub_prod_jzLjKsReqO81ScnWNQPgetqgIGbo1Chd';
const API = LLAVE_PUBLICA.startsWith('pub_test') ? 'https://sandbox.wompi.co/v1' : 'https://production.wompi.co/v1';

const leer = (obj: unknown, ruta: string) => ruta.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);
  const secreto = Deno.env.get('WOMPI_EVENTS_SECRET');
  if (!secreto) return json({ ok: false, error: 'wompi_no_configurado' }, 503);

  let ev: { event?: string; data?: { transaction?: Record<string, unknown> }; signature?: { properties?: string[]; checksum?: string }; timestamp?: number };
  try { ev = await req.json(); } catch { return json({ ok: false, error: 'json_invalido' }, 400); }

  // 1) Firma del evento
  const props = ev.signature?.properties ?? [];
  const concat = props.map((p) => String(leer(ev.data, p) ?? '')).join('') + String(ev.timestamp ?? '') + secreto;
  const esperado = await sha256Hex(concat);
  const recibido = (ev.signature?.checksum ?? req.headers.get('x-event-checksum') ?? '').toLowerCase();
  if (!props.length || esperado !== recibido) return json({ ok: false, error: 'firma_invalida' }, 401);

  if (ev.event !== 'transaction.updated') return json({ ok: true, omitido: 'evento' });
  const t = ev.data?.transaction ?? {};
  const id = String(t.id ?? '');
  const ref = String(t.reference ?? '');
  if (!id || !/^DX[CS]?-[A-Z0-9]{16}$/.test(ref)) return json({ ok: true, omitido: 'no_es_nuestra' });

  // 2) Estado real directamente en Wompi (no se confía solo en lo que llegó)
  let real: Record<string, unknown> | null = null;
  try {
    const r = await fetch(`${API}/transactions/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${LLAVE_PUBLICA}` } });
    if (r.ok) real = (await r.json())?.data ?? null;
  } catch { /* se reintenta: Wompi vuelve a avisar */ }
  if (!real) return json({ ok: false, error: 'no_pude_confirmar' }, 502);
  if (String(real.reference) !== ref) return json({ ok: false, error: 'referencia_no_coincide' }, 400);

  const estado = String(real.status);
  if (estado === 'PENDING') return json({ ok: true, omitido: 'pendiente' });
  const aprobada = estado === 'APPROVED';
  if (!aprobada && !['DECLINED', 'VOIDED', 'ERROR'].includes(estado)) return json({ ok: true, omitido: estado });

  // 3) Acreditar (la base compara el monto con el de la recarga)
  const rpcNombre = ref.startsWith('DXC-')
    ? 'wompi_acreditar_cliente'
    : ref.startsWith('DXS-')
      ? 'wompi_acreditar_servicio'
      : 'wompi_acreditar';
  const { data, error } = await admin().rpc(rpcNombre, {
    p_reference: ref, p_tx: id, p_centavos: Number(real.amount_in_cents ?? 0), p_aprobada: aprobada,
  });
  if (error) { console.warn('[wompi-webhook] rpc', error.message); return json({ ok: false, error: 'rpc' }, 500); }
  if (data && data.ok === false) { console.warn('[wompi-webhook] rechazado', data); return json({ ok: false, error: data.error }, 400); }
  return json({ ok: true, resultado: data });
});
