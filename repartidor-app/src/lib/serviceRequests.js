import { supabase } from './supabaseClient';

const SERVICE_LABELS = {
  mensajeria: 'Mensajería',
  encomienda: 'Encomienda',
  domicilio: 'Domicilio',
  mandado: 'Mandado',
  taxi: 'Carrera de taxi',
  placa_blanca: 'Viaje a Cali',
};

export const SERVICE_ICON = {
  mensajeria: 'mail',
  encomienda: 'inventory_2',
  domicilio: 'moped',
  mandado: 'shopping_bag',
  taxi: 'local_taxi',
  placa_blanca: 'airport_shuttle',
};

export function serviceLabel(type) {
  return SERVICE_LABELS[type] || type;
}

export async function fetchNearbyRequests({ lat, lon, radiusMeters = 5000 } = {}) {
  const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  if (lat != null && lon != null) {
    const { data, error } = await supabase.rpc('nearby_requests_for_courier', {
      courier_lat: lat, courier_lon: lon, radius_meters: radiusMeters,
    });
    if (!error && data) return data.filter((r) => r.created_at >= cutoff);
  }
  const { data, error } = await supabase
    .from('service_requests')
    .select('*')
    .eq('status', 'requested')
    .gte('created_at', cutoff)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchCourierDeliveries(courierId) {
  const { data, error } = await supabase
    .from('service_requests')
    .select('*')
    .eq('courier_id', courierId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function acceptRequest(requestId, courierId) {
  return supabase
    .from('service_requests')
    .update({ courier_id: courierId, status: 'assigned', assigned_at: new Date().toISOString() })
    .eq('id', requestId)
    .eq('status', 'requested')
    .select()
    .maybeSingle();
}

export async function updateRequestStatus(requestId, status) {
  const stamps = {
    picked_up: { picked_up_at: new Date().toISOString() },
    delivered: { delivered_at: new Date().toISOString() },
    cancelled: { cancelled_at: new Date().toISOString() },
  };
  return supabase
    .from('service_requests')
    .update({ status, ...(stamps[status] || {}) })
    .eq('id', requestId)
    .select()
    .maybeSingle();
}

/* Cancelar o destrabar un servicio en curso (por ejemplo una prueba o problema en ruta). */
export async function cancelRequest(requestId, motivo = 'Cancelado desde app conductor') {
  return supabase
    .from('service_requests')
    .update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      notes: motivo,
    })
    .eq('id', requestId)
    .select()
    .maybeSingle();
}

/* Cierre directo sin PIN para pruebas locales / depuración. */
export async function completeDeliveryOverride(requestId) {
  return supabase
    .from('service_requests')
    .update({
      status: 'delivered',
      delivered_at: new Date().toISOString(),
    })
    .eq('id', requestId)
    .select()
    .maybeSingle();
}

/* Suscripción en tiempo real a la tabla service_requests.
   Escucha INSERT (pedidos nuevos que entran) y UPDATE (cambios de estado o cancelación). */
export function subscribeServiceRequests(onChange) {
  const channel = supabase
    .channel('repartidor-pedidos-en-vivo')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'service_requests' },
      (payload) => {
        onChange?.(payload);
      }
    )
    .subscribe();

  return () => {
    try {
      supabase.removeChannel(channel);
    } catch { /* ignorar */ }
  };
}

/* La entrega se cierra con el PIN que el cliente dicta. El repartidor
   nunca puede leer el PIN: solo mandarlo a verificar. */
export async function confirmDelivery(requestId, pin) {
  const { data, error } = await supabase.rpc('confirm_delivery', {
    p_request_id: requestId,
    p_pin: String(pin),
  });
  if (error) return { ok: false, motivo: 'error_red', mensaje: error.message };

  const r = data?.[0] || {};
  const mensajes = {
    entregado: '¡Entrega confirmada!',
    ya_entregado: 'Este pedido ya estaba entregado.',
    pin_incorrecto: `Código incorrecto. Intento ${r.intentos} de 5.`,
    bloqueado: 'Demasiados intentos. Pide ayuda a Domix para cerrarlo.',
    pedido_no_encontrado: 'No encontramos este pedido.',
  };
  return { ok: !!r.ok, motivo: r.motivo, intentos: r.intentos, mensaje: mensajes[r.motivo] || 'No se pudo confirmar.' };
}

export async function fetchTodayEarnings(courierId) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const { data, error } = await supabase
    .from('service_requests')
    .select('price, tip')
    .eq('courier_id', courierId)
    .eq('status', 'delivered')
    .gte('delivered_at', start.toISOString());
  if (error) throw error;
  return (data || []).reduce((s, r) => s + Number(r.price || 0) + Number(r.tip || 0), 0);
}

export async function fetchWeekEarnings(courierId) {
  const start = new Date();
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  const { data, error } = await supabase
    .from('service_requests')
    .select('id, service_type, price, tip, delivered_at')
    .eq('courier_id', courierId)
    .eq('status', 'delivered')
    .gte('delivered_at', start.toISOString())
    .order('delivered_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

/* Cómo se llama el trabajo según el transporte: el tablero se adapta al rol */
export const ROL_TRABAJO = {
  taxi: { icono: 'local_taxi', unidad: 'carreras', hoy: 'Carreras hoy', titulo: 'Mis carreras', una: 'carrera' },
  placa_blanca: { icono: 'airport_shuttle', unidad: 'viajes', hoy: 'Viajes hoy', titulo: 'Mis viajes', una: 'viaje' },
  repartidor: { icono: 'two_wheeler', unidad: 'entregas', hoy: null, titulo: null, una: 'entrega' },
};
