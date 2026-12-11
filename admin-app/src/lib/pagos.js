import { supabase } from './supabaseClient';

/* Retiros y documentos vistos desde el panel.

   Lo que se aprueba aquí mueve plata de verdad y habilita a alguien a
   salir a rodar, así que las dos operaciones pasan por funciones de la
   base: no se editan filas a mano desde el navegador. */

export const ESTADO_RETIRO = {
  pending: { label: 'Por pagar', tono: 'amber', icon: 'schedule' },
  paid: { label: 'Consignado', tono: 'green', icon: 'check_circle' },
  rejected: { label: 'Negado', tono: 'red', icon: 'cancel' },
  failed: { label: 'Falló', tono: 'red', icon: 'error' },
};

export const METODOS = {
  nequi: 'Nequi',
  daviplata: 'Daviplata',
  bancolombia: 'Bancolombia',
  efectivo: 'Efectivo en sede',
};

export const DOC_LABEL = {
  cedula: 'Cédula',
  licencia: 'Licencia de conducción',
  soat: 'SOAT',
  tarjeta_propiedad: 'Tarjeta de propiedad',
};

export const DOC_ESTADO = {
  pending: { label: 'Por revisar', tono: 'amber', icon: 'schedule' },
  approved: { label: 'Aprobada', tono: 'green', icon: 'verified' },
  expiring_soon: { label: 'Vence pronto', tono: 'amber', icon: 'error' },
  rejected: { label: 'Rechazada', tono: 'red', icon: 'cancel' },
};

export async function fetchRetiros() {
  const { data } = await supabase
    .from('retiros_pendientes')
    .select('*')
    .limit(200);
  return data || [];
}

export async function resolverRetiro(id, estado, referencia, nota) {
  const { error } = await supabase.rpc('resolver_retiro', {
    p_retiro_id: id,
    p_estado: estado,
    p_referencia: referencia || null,
    p_nota: nota || null,
  });
  return { error };
}

export async function fetchDocumentos() {
  const { data } = await supabase
    .from('courier_documents')
    .select('*')
    .order('uploaded_at', { ascending: false, nullsFirst: false })
    .limit(400);
  return data || [];
}

export async function revisarDocumento(id, estado, nota) {
  const { error } = await supabase.rpc('revisar_documento', {
    p_doc_id: id,
    p_estado: estado,
    p_nota: nota || null,
  });
  return { error };
}

/* Los documentos viven en un balde privado. Para verlos se pide un
   enlace que caduca a los dos minutos. */
export async function enlaceDocumento(path, segundos = 120) {
  if (!path) return null;
  const { data } = await supabase.storage.from('documentos').createSignedUrl(path, segundos);
  return data?.signedUrl || null;
}

export async function fetchVehiculos() {
  const { data } = await supabase.from('vehicles').select('*').eq('is_active', true);
  return data || [];
}

export const money = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CO')}`;

export function haceCuanto(iso) {
  if (!iso) return '';
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return `hace ${d} ${d === 1 ? 'día' : 'días'}`;
}

/* Cuánto trabajo de oficina hay represado: retiros por consignar más
   documentos por revisar. Es el número del menú lateral. */
export async function contarPendientes() {
  const [{ count: retiros }, { count: documentos }] = await Promise.all([
    supabase.from('payouts').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('courier_documents').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ]);
  return (retiros || 0) + (documentos || 0);
}

/* ---------- Porcentaje del conductor por servicio y ajustes de saldo ---------- */

export async function listarComisiones() {
  const { data, error } = await supabase.rpc('listar_comisiones');
  return { data: data || [], error };
}

export async function guardarComision(tipo, pct) {
  const { error } = await supabase.rpc('set_comision', { p_tipo: tipo, p_pct: Number(pct) });
  return { error };
}

export async function quitarComision(tipo) {
  const { error } = await supabase.rpc('quitar_comision', { p_tipo: tipo });
  return { error };
}

export async function ajustarSaldo(courierId, monto, motivo) {
  const { error } = await supabase.rpc('ajustar_saldo', { p_courier_id: courierId, p_monto: Number(monto), p_motivo: motivo });
  return { error };
}

export async function listarAjustes() {
  const { data } = await supabase.rpc('listar_ajustes', { p_courier_id: null });
  return data || [];
}

/* ---------- Wallet prepago de conductores ---------- */

export async function walletResumen() {
  const { data, error } = await supabase.rpc('wallet_resumen');
  return { data, error };
}
export async function listarRecargas(estado = 'pendiente') {
  const { data, error } = await supabase.rpc('listar_recargas', { p_estado: estado });
  return { data: data || [], error };
}
export async function resolverRecarga(id, aprobar, nota) {
  const { data, error } = await supabase.rpc('resolver_recarga', { p_id: id, p_aprobar: aprobar, p_nota: nota || null });
  return { data, error };
}
export async function ajustarWallet(courierId, monto, motivo) {
  const { data, error } = await supabase.rpc('ajustar_wallet', { p_courier_id: courierId, p_monto: Number(monto), p_motivo: motivo });
  return { data, error };
}
export async function guardarWalletConfig(modo, tipos, minimo) {
  const { data, error } = await supabase.rpc('set_wallet_config', { p_modo: modo, p_tipos: tipos, p_minimo: Number(minimo) });
  return { data, error };
}

/* ---------- Dispersión 48h, Plan Piloto Taxis y Abonos a Clientes ---------- */

export async function fetchRetiros48h() {
  const { data, error } = await supabase.rpc('retiros_48h_panel');
  return { data: Array.isArray(data) ? data : [], error };
}

export async function registrarDispersion48h(courierId, monto, referencia, nota) {
  const { data, error } = await supabase.rpc('registrar_dispersion_48h', {
    p_courier_id: courierId,
    p_monto: Number(monto),
    p_referencia: referencia,
    p_nota: nota || null,
  });
  return { data, error };
}

export async function taxiPilotoConfig() {
  const { data, error } = await supabase.rpc('taxi_piloto_config');
  return { data: data || { activo: false, monto: 20000, viajes: 150 }, error };
}

export async function guardarTaxiPiloto(activo, monto, viajes) {
  const { data, error } = await supabase.rpc('set_taxi_piloto_config', {
    p_activo: activo ? 'on' : 'off',
    p_monto: Number(monto || 20000),
    p_viajes: Number(viajes || 150),
  });
  return { data, error };
}

export async function buscarDestinatariosSaldo(query = '') {
  const { data, error } = await supabase.rpc('buscar_destinatarios_saldo', { p_query: query });
  return { data: data || { conductores: [], clientes: [] }, error };
}

export async function ajustarSaldoCliente(phone, nombre, monto, motivo) {
  const { data, error } = await supabase.rpc('ajustar_saldo_cliente', {
    p_phone: phone,
    p_nombre: nombre || '',
    p_monto: Number(monto),
    p_motivo: motivo,
  });
  return { data, error };
}

export async function listarAjustesClientes() {
  const { data } = await supabase.rpc('listar_ajustes_clientes');
  return Array.isArray(data) ? data : [];
}
