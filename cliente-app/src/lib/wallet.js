import { supabase } from './supabaseClient';

export const dinero = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CO')}`;

export async function fetchWalletCliente(phone) {
  if (!phone) return { ok: false, saldo: 0, movimientos: [], bonos_no_leidos: [] };
  const { data, error } = await supabase.rpc('cliente_wallet_estado', { p_phone: phone });
  if (error || !data) return { ok: false, saldo: 0, movimientos: [], bonos_no_leidos: [] };
  return data;
}

export async function marcarBonosClienteLeidos(phone) {
  if (!phone) return;
  await supabase.rpc('cliente_marcar_bonos_leidos', { p_phone: phone }).catch(() => {});
}

export async function iniciarRecargaClienteWompi(phone, nombre, monto) {
  const { data: ref, error } = await supabase.rpc('cliente_wompi_crear_recarga', {
    p_phone: phone,
    p_nombre: nombre || '',
    p_monto: Number(monto),
  });
  if (error || !ref) {
    const m = String(error?.message || '');
    return {
      ok: false,
      mensaje: /demasiados/.test(m)
        ? 'Intentaste muchas veces seguidas. Espera unos minutos.'
        : /monto/.test(m)
          ? 'Elige un monto entre $10.000 y $2.000.000.'
          : 'No pudimos iniciar la recarga. Verifica tu celular.',
    };
  }
  const { data, error: e2 } = await supabase.functions.invoke('wompi-firma', { body: { reference: ref } });
  if (e2 || !data?.url) return { ok: false, mensaje: 'No pudimos abrir la pasarela Wompi.' };
  return { ok: true, url: data.url, reference: ref };
}

export async function iniciarPagoServicioWompi(phone, requestId, monto, trackingCode) {
  const { data: ref, error } = await supabase.rpc('cliente_wompi_crear_pago_servicio', {
    p_phone: phone,
    p_request_id: requestId,
    p_monto: Number(monto),
  });
  if (error || !ref) return { ok: false, mensaje: 'No pudimos generar la referencia de pago Wompi.' };
  const { data, error: e2 } = await supabase.functions.invoke('wompi-firma', {
    body: { reference: ref, tracking_code: trackingCode || '' },
  });
  if (e2 || !data?.url) return { ok: false, mensaje: 'No pudimos abrir la pasarela Wompi.' };
  return { ok: true, url: data.url, reference: ref };
}

export async function estadoWompiCliente(reference) {
  const { data } = await supabase.rpc('wompi_cliente_estado', { p_reference: reference });
  return data || { ok: false };
}
