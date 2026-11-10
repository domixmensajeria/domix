import { supabase } from './supabaseClient';

/* Verificación del celular por SMS.
   El token del dispositivo vive en este aparato y dura un año (se renueva
   cada vez que se usa). El historial NO se guarda en el aparato: pertenece
   al celular, así que desde un teléfono nuevo basta con verificar el mismo
   número para recuperarlo todo. */

const KEY = 'domix_dispositivo';

export function leerDispositivo() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    return d?.token ? d : null;
  } catch { return null; }
}

export function guardarDispositivo(token, phone) {
  try { localStorage.setItem(KEY, JSON.stringify({ token, phone, desde: Date.now() })); } catch { /* ignorar */ }
}

export async function olvidarDispositivo() {
  const d = leerDispositivo();
  try { localStorage.removeItem(KEY); } catch { /* ignorar */ }
  if (d?.token) await supabase.rpc('revocar_dispositivo', { p_token: d.token }).catch(() => {});
}

/** Token válido para este celular (null si el aparato no está verificado para ese número). */
export function tokenPara(phone) {
  const d = leerDispositivo();
  if (!d) return null;
  const solo = (t) => String(t || '').replace(/\D/g, '').slice(-10);
  return solo(d.phone) === solo(phone) ? d.token : null;
}

async function invocar(body) {
  const { data, error } = await supabase.functions.invoke('verificar-telefono', { body });
  if (!error) return data;
  // Los errores HTTP traen el JSON de la función dentro de error.context
  try { return await error.context.json(); } catch { return { ok: false, error: 'red' }; }
}

export const enviarCodigo = (telefono) => invocar({ accion: 'enviar', telefono });

export async function comprobarCodigo(telefono, codigo) {
  const r = await invocar({
    accion: 'comprobar', telefono, codigo,
    dispositivo: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 100) : '',
  });
  if (r?.ok && r.token) guardarDispositivo(r.token, telefono);
  return r;
}

export async function estadoVerificacion(telefono) {
  const { data } = await supabase.rpc('estado_verificacion', { p_phone: telefono, p_token: tokenPara(telefono) });
  return data || { activa: false, verificado: true };
}

export const MENSAJES = {
  celular_invalido: 'Revisa tu número de celular.',
  demasiados_envios: 'Pediste demasiados códigos. Intenta de nuevo en una hora o escríbenos por WhatsApp.',
  twilio_no_configurado: 'El envío de SMS aún no está disponible. Escríbenos por WhatsApp y te ayudamos.',
  codigo_incorrecto: 'Ese código no es correcto. Revísalo e intenta de nuevo.',
  codigo_vencido: 'El código venció. Pide uno nuevo.',
  codigo_invalido: 'Escribe el código completo.',
  servicio_ocupado: 'Hay mucha demanda en este momento. Intenta en unos minutos o escríbenos por WhatsApp.',
  sin_saldo_sms: 'El envío de SMS no está disponible ahora. Escríbenos por WhatsApp y confirmamos tu pedido.',
  sms_fallo: 'No pudimos enviar el SMS. Intenta de nuevo en un momento.',
  red: 'No hay conexión. Intenta de nuevo.',
};
export const mensajeDe = (e) => MENSAJES[e] || 'No pudimos completar la verificación. Intenta de nuevo.';
