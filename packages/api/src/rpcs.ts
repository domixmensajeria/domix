import type { ServiceType } from '@domix/core/pricing';
import { getDeviceToken } from './storage';
import { callRpc } from './client';
import type { PanelRole } from './storage';

// ───────────── Autenticación y Equipo ─────────────

export const iniciarSesion = (p_usuario: string, p_clave: string) =>
  callRpc('iniciar_sesion', { p_usuario, p_clave });

export const iniciarSesionVerificada = (p_usuario: string, p_token: string) =>
  callRpc('iniciar_sesion_verificada', { p_usuario, p_token });

export const validarSesion = (p_token: string) => callRpc('validar_sesion', { p_token });

export const cerrarSesion = (p_token: string) => callRpc('cerrar_sesion', { p_token });

export const asignarClave = (p_profile_id: string, p_clave: string) =>
  callRpc('asignar_clave', { p_profile_id, p_clave });

export const adminAsignarClave = (p_profile_id: string, p_clave: string) =>
  callRpc('admin_asignar_clave', { p_profile_id, p_clave });

export const listarEquipoPanel = () => callRpc('listar_equipo_panel');

export const crearCuentaPanel = (params: {
  p_nombre: string;
  p_apellido: string;
  p_celular: string;
  p_correo: string;
  p_clave: string;
  p_rol: PanelRole;
}) => callRpc('crear_cuenta_panel', params);

export const toggleUsuarioPanel = (p_profile_id: string, p_activo: boolean) =>
  callRpc('toggle_usuario_panel', { p_profile_id, p_activo });

export const estadoVerificacion = (p_phone: string, p_token: string) =>
  callRpc('estado_verificacion', { p_phone, p_token });

export const revocarDispositivo = (p_token: string) => callRpc('revocar_dispositivo', { p_token });

// ───────────── Pedidos Urbanos, PIN y Chat ─────────────

export interface CrearSolicitudPayload {
  service_type: ServiceType;
  /** Se paga en línea: el pedido espera la aprobación antes de despacharse. */
  pago_online?: boolean;
  contact_name: string;
  contact_phone: string;
  cliente_email?: string;
  description?: string;
  instrucciones_detalladas?: string;
  servicio_especial?: Record<string, unknown>;
  pickup_address: string;
  dropoff_address: string;
  pickup_lat: number;
  pickup_lon: number;
  dropoff_lat: number;
  dropoff_lon: number;
  distance_km: number;
  eta_minutes: number;
  price: number;
  price_breakdown?: Record<string, unknown>;
  max_budget?: number;
  payment_method: 'cash' | 'transfer' | 'wallet';
  turbo?: boolean;
  branch_id?: string;
  device_token?: string | null;
  wait_minutes?: number;
  included_wait_minutes?: number;
  wait_per_minute?: number;
}

export const crearSolicitud = (p: CrearSolicitudPayload) => callRpc('crear_solicitud', { p });

export const calcularTarifaMandado = (params: {
  p_distance_km: number;
  p_wait_minutes?: number;
  p_base_fare?: number;
  p_included_wait_minutes?: number;
  p_per_km?: number;
  p_wait_per_minute?: number;
}) => callRpc('calcular_tarifa_mandado', params);

export const actualizarEsperaMandado = (p_request_id: string, p_wait_minutes: number) =>
  callRpc('actualizar_espera_mandado', { p_request_id, p_wait_minutes });

/** Puntos y datos opcionales del cliente; exige el celular verificado en este equipo. */
export const clienteBeneficios = (
  p_phone: string,
  p_device_token: string,
  p_documento?: string,
  p_nacimiento?: string,
) =>
  callRpc<{ ok: boolean; error?: string; puntos?: number; completo?: boolean }>(
    'cliente_beneficios',
    {
      p_phone,
      p_device_token,
      p_documento: p_documento || null,
      p_nacimiento: p_nacimiento || null,
    },
  );

export const canjearPuntosDomix = (p_phone: string, p_puntos: number, p_device_token: string) =>
  callRpc<{ ok: boolean; error?: string; canjeado_cop?: number; puntos_restantes?: number }>(
    'canjear_puntos_domix',
    { p_phone, p_puntos, p_device_token },
  );

export const vincularGoogleSesion = (p_phone?: string) =>
  callRpc('vincular_google_sesion', { p_phone: p_phone ?? null });

export const nearbyRequestsForCourier = (p_lat: number, p_lon: number, p_radius_meters: number) =>
  callRpc('nearby_requests_for_courier', { p_lat, p_lon, p_radius_meters });

/** El PIN y las señas solo llegan al dispositivo que confirmó el celular del pedido. */
export const trackServiceRequest = (p_tracking_code: string) =>
  callRpc('track_service_request', { p_tracking_code, p_token: getDeviceToken()?.token ?? null });

export const misViajes = (p_phone: string, p_token?: string | null) =>
  callRpc('mis_viajes', { p_phone, p_token: p_token ?? null });

export const calificarServicio = (
  p_codigo: string,
  p_estrellas: number,
  p_comentario: string,
  p_permite = false,
) => callRpc('calificar_servicio', { p_codigo, p_estrellas, p_comentario, p_permite });
export interface OpinionPublica {
  nombre: string;
  servicio: string;
  estrellas: number;
  texto: string;
  fecha: string;
}
export const opinionesPublicas = () =>
  callRpc<{ total: number; promedio: number | null; opiniones: OpinionPublica[] }>(
    'opiniones_publicas',
  );
export interface OpinionPanel extends Omit<OpinionPublica, 'texto'> {
  id: string;
  texto: string | null;
  permite: boolean;
  visible: boolean;
}
export const opinionesPanel = () => callRpc<OpinionPanel[]>('opiniones_panel');
export const opinionMostrar = (p_id: string, p_visible: boolean) =>
  callRpc<{ ok: boolean }>('opinion_mostrar', { p_id, p_visible });

export const correosPanel = () =>
  callRpc<{
    bajas: number;
    pasos: Array<{ rol: string; paso: string; enviados: number; esperan: number }>;
  }>('correos_panel');
/** Consejos y novedades por correo. Sin `acepta` solo consulta. */
export const clienteNovedades = (p_phone: string, p_correo?: string, p_acepta?: boolean) =>
  callRpc<{ ok: boolean; error?: string; correo?: string | null; activo?: boolean }>(
    'cliente_novedades',
    {
      p_phone,
      p_token: getDeviceToken()?.token ?? null,
      p_correo: p_correo ?? null,
      p_acepta: p_acepta ?? null,
    },
  );

export const misPedidos = (p_phone: string) => callRpc('mis_pedidos', { p_phone });

export const confirmDelivery = (p_request_id: string, p_pin: string) =>
  callRpc('confirm_delivery', { p_request_id, p_pin });

export const adminDeliveryPin = (p_request_id: string) =>
  callRpc('admin_delivery_pin', { p_request_id });

export const guardarTarifasSede = (p_branch_id: string, p_rules: Record<string, unknown>) =>
  callRpc('guardar_tarifas_sede', { p_branch_id, p_rules });

export const chatListar = (
  p_codigo: string,
  p_phone?: string | null,
  p_token?: string | null,
  p_desde?: string | null,
) => callRpc('chat_listar', { p_codigo, p_phone, p_token, p_desde });

export const chatEnviar = (params: Record<string, unknown>) => callRpc('chat_enviar', params);
export const chatAudio = (params: Record<string, unknown>) => callRpc('chat_audio', params);
export const chatNoLeidos = (params: Record<string, unknown>) => callRpc('chat_no_leidos', params);
export const chatContexto = (params: Record<string, unknown>) => callRpc('chat_contexto', params);

// ───────────── Viajes y Encomiendas Cali ─────────────

export const caliSalidasPublicas = (p_origen?: string) =>
  callRpc('cali_salidas_publicas', p_origen ? { p_origen } : undefined);

/** Horario, cada cuánto sale un carro y los tres precios. */
export const caliConfig = () => callRpc('cali_config');
export const caliGuardarConfig = (p: Record<string, unknown>) =>
  callRpc('cali_guardar_config', { p });
/** El conductor toma el siguiente turno libre (sin hora) o el que elija. */
export const caliPonermeDisponible = (p_origen: string, p_hora: string | null, p_puestos: number) =>
  callRpc<{ ok?: boolean; id?: number; hora?: string }>('cali_ponerme_disponible', {
    p_origen,
    p_hora,
    p_puestos,
  });
export const caliRetirarMiSalida = (p_id: number) => callRpc('cali_retirar_mi_salida', { p_id });
export const caliAbordarPin = (p_salida: number, p_pin: string) =>
  callRpc<{ ok?: boolean; error?: string; pasajero?: string; puesto?: number; saldo?: number }>(
    'cali_abordar_pin',
    { p_salida, p_pin },
  );

export const caliReservar = (p: Record<string, unknown>) => callRpc('cali_reservar', { p });

export const caliTicket = (p_codigo: string, p_telefono: string) =>
  callRpc('cali_ticket', { p_codigo, p_telefono });

export const caliMisTickets = (p_phone: string, p_token?: string | null) =>
  callRpc('cali_mis_tickets', { p_phone, p_token: p_token ?? null });

/** Mientras nadie haya aceptado; lo pagado vuelve de inmediato al Saldo Domix. */
export const clienteCancelarPedido = (p_codigo: string, p_phone: string, p_token: string | null) =>
  callRpc<{ ok: boolean; error?: string; devuelto?: number; soporte?: boolean }>(
    'cliente_cancelar_pedido',
    { p_codigo, p_phone, p_token },
  );

export const caliCancelar = (p_codigo: string, p_telefono: string) =>
  callRpc('cali_cancelar', { p_codigo, p_telefono });

/** Lista de espera: se avisa al publicarse una salida de ese día. */
export const caliAvisarme = (p: Record<string, unknown>) =>
  callRpc<{ ok?: boolean; codigo?: string; error?: string; ticket?: unknown }>('cali_avisarme', {
    p,
  });

export const caliCancelarSolicitud = (p_codigo: string, p_telefono: string) =>
  callRpc('cali_cancelar_solicitud', { p_codigo, p_telefono });

export interface PaseVerificado {
  ok: boolean;
  estado: 'listo' | 'a_bordo' | 'sin_pagar' | 'otro_viaje' | 'cancelado' | 'no_existe';
  codigo?: string;
  pasajero?: string;
  puesto?: number | null;
  saldo?: number | null;
  abono?: number | null;
  celular?: string | null;
  origen?: string | null;
  hora?: string | null;
  placa?: string | null;
  equipaje_detalle?: unknown;
  nota?: string | null;
}
/** El conductor escanea un pase y ve de quién es y si puede subir. */
export const caliVerificarPase = (p_salida: number, p_codigo: string) =>
  callRpc<PaseVerificado>('cali_verificar_pase', { p_salida, p_codigo });

/** Cuántas personas esperan viaje por día y origen (conductores y equipo). */
export const caliDemanda = () => callRpc('cali_demanda');

export const caliInteresesLista = () => callRpc('cali_intereses_lista');

export const caliMisSalidas = () => callRpc('cali_mis_salidas');

/** Parámetros: p_origen, p_destino, p_hora_inicio, p_hora_fin?, p_puestos?, p_placa? */
export const caliProgramarMiSalida = (params: Record<string, unknown>) =>
  callRpc('cali_programar_mi_salida', params);

/** Parámetros: p_id (salida) y p_estado ('en_ruta' | 'completada'). */
export const caliCambiarEstadoSalida = (params: Record<string, unknown>) =>
  callRpc('cali_cambiar_estado_salida', params);

/** Parámetros: p_codigo del ticket. */
export const caliMarcarAbordado = (params: Record<string, unknown>) =>
  callRpc('cali_marcar_abordado', params);

export const trasladarPasajeroCali = (params: Record<string, unknown>) =>
  callRpc('trasladar_pasajero_cali', params);

export const caliConductoresElegibles = () => callRpc('cali_conductores_elegibles');
export const caliTarifasEncomienda = () => callRpc('cali_tarifas_encomienda');

export const caliGuardarTarifasEncomienda = (p: Record<string, unknown>) =>
  callRpc('cali_guardar_tarifas_encomienda', { p });

export const caliCalcularTarifaEncomienda = (params: Record<string, unknown>) =>
  callRpc('cali_calcular_tarifa_encomienda', params);

export const caliCrearEncomienda = (p: Record<string, unknown>) =>
  callRpc('cali_crear_encomienda', { p });

export const caliConductorCrearEncomienda = (p: Record<string, unknown>) =>
  callRpc('cali_conductor_crear_encomienda', { p });

export const caliEncomiendaAvanzar = (params: Record<string, unknown>) =>
  callRpc('cali_encomienda_avanzar', params);

export const liquidarConductorCali = (
  p_salida_id: string | number,
  p_pagada: boolean,
  p_nota?: string,
) => callRpc('liquidar_conductor_cali', { p_salida_id, p_pagada, p_nota: p_nota ?? null });

// ───────────── Entrega Masiva B2B ─────────────

export const crearEntregaMasiva = (p: Record<string, unknown>) =>
  callRpc('crear_entrega_masiva', { p });

export const panelActualizarEntregaMasiva = (p_id: string, p_estado: string, p_notas?: string) =>
  callRpc('panel_actualizar_entrega_masiva', { p_id, p_estado, p_notas: p_notas ?? null });

// ───────────── Conductores, Ganancias, Wallets, Wompi y Bonos ─────────────

export const aprobarSolicitudConductor = (p_id: string) =>
  callRpc('aprobar_solicitud_conductor', { p_id });

export const rechazarSolicitudConductor = (p_id: string, p_notas: string) =>
  callRpc('rechazar_solicitud_conductor', { p_id, p_nota: p_notas });

export const registrarDocumento = (params: Record<string, unknown>) =>
  callRpc('registrar_documento', params);

export const revisarDocumento = (params: Record<string, unknown>) =>
  callRpc('revisar_documento', params);

export const guardarVehiculo = (params: Record<string, unknown>) =>
  callRpc('guardar_vehiculo', params);

export const guardarPreferencias = (params: Record<string, unknown>) =>
  callRpc('guardar_preferencias', params);

export const guardarCuentaRetiro = (params: Record<string, unknown>) =>
  callRpc('guardar_cuenta_retiro', params);

export const conductorResumen = (p_dias: number) => callRpc('conductor_resumen', { p_dias });

export const saldoRepartidor = (p_courier_id: string) =>
  callRpc('saldo_repartidor', { p_courier_id });

export const solicitarRetiro = (params: Record<string, unknown>) =>
  callRpc('solicitar_retiro', params);

export const resolverRetiro = (params: Record<string, unknown>) =>
  callRpc('resolver_retiro', params);

export const retiros48hPanel = () => callRpc('retiros_48h_panel');

export const registrarDispersion48h = (
  p_courier_id: string,
  p_monto: number,
  p_referencia: string,
  p_nota?: string,
) =>
  callRpc('registrar_dispersion_48h', {
    p_courier_id,
    p_monto,
    p_referencia,
    p_nota: p_nota ?? '',
  });

export const porcentajesConductor = () => callRpc('porcentajes_conductor');
export const listarComisiones = () => callRpc('listar_comisiones');
export const setComision = (p_tipo: string, p_pct: number) =>
  callRpc('set_comision', { p_tipo, p_pct });
export const quitarComision = (p_tipo: string) => callRpc('quitar_comision', { p_tipo });

export const walletEstado = (p_courier_id: string) => callRpc('wallet_estado', { p_courier_id });
export const walletResumen = () => callRpc('wallet_resumen');
export const setWalletConfig = (p_modo: string, p_tipos: string[], p_minimo: number) =>
  callRpc('set_wallet_config', { p_modo, p_tipos, p_minimo });

export const solicitarRecarga = (params: Record<string, unknown>) =>
  callRpc('solicitar_recarga', params);
export const listarRecargas = () => callRpc('listar_recargas');
export const resolverRecarga = (params: Record<string, unknown>) =>
  callRpc('resolver_recarga', params);
export const ajustarWallet = (params: Record<string, unknown>) => callRpc('ajustar_wallet', params);

export const wompiCrearRecarga = (p_courier_id: string, p_monto: number) =>
  callRpc<{ reference: string; amount_in_cents: number }>('wompi_crear_recarga', {
    p_courier_id,
    p_monto,
  });
export const wompiEstado = (p_reference: string) => callRpc('wompi_estado', { p_reference });

export const clienteWalletEstado = (p_phone: string) =>
  callRpc('cliente_wallet_estado', { p_phone, p_token: getDeviceToken()?.token ?? null });
export const clienteMarcarBonosLeidos = (p_phone: string) =>
  callRpc('cliente_marcar_bonos_leidos', { p_phone });

export const clienteWompiCrearRecarga = (p_phone: string, p_nombre: string, p_monto: number) =>
  callRpc<{ reference: string; amount_in_cents: number }>('cliente_wompi_crear_recarga', {
    p_phone,
    p_nombre,
    p_monto,
  });

export const clienteWompiCrearPagoServicio = (
  p_phone: string,
  p_request_id: string,
  p_monto: number,
) =>
  callRpc<{ reference: string; amount_in_cents: number }>('cliente_wompi_crear_pago_servicio', {
    p_phone,
    p_request_id,
    p_monto,
  });

export const wompiClienteEstado = (p_reference: string) =>
  callRpc('wompi_cliente_estado', { p_reference });

export const buscarDestinatariosSaldo = (p_query: string) =>
  callRpc('buscar_destinatarios_saldo', { p_query });

export const ajustarSaldo = (p_courier_id: string, p_monto: number, p_motivo: string) =>
  callRpc('ajustar_saldo', { p_courier_id, p_monto, p_motivo });

export const ajustarSaldoCliente = (
  p_phone: string,
  p_nombre: string,
  p_monto: number,
  p_motivo: string,
) => callRpc('ajustar_saldo_cliente', { p_phone, p_nombre, p_monto, p_motivo });

export const listarAjustes = () => callRpc('listar_ajustes');
export const listarAjustesClientes = () => callRpc('listar_ajustes_clientes');

export const courierBonosNoLeidos = (p_courier_id: string) =>
  callRpc('courier_bonos_no_leidos', { p_courier_id });
export const courierMarcarBonosLeidos = (p_courier_id: string) =>
  callRpc('courier_marcar_bonos_leidos', { p_courier_id });

export const caliGuardarEquipaje = (params: Record<string, unknown>) =>
  callRpc('cali_guardar_equipaje', params);

/** Cobro del abono (`DXV-...`): el monto lo fija la base de datos. */
export const caliWompiCrearPago = (p_codigo: string, p_telefono: string) =>
  callRpc<string>('cali_wompi_crear_pago', { p_codigo, p_telefono });

export const caliEquipajesSalida = (p_salida: number) =>
  callRpc('cali_equipajes_salida', { p_salida });

// ───────────── Datos personales (Ley 1581 de 2012) ─────────────

export const datosAutorizar = (p: {
  telefono?: string;
  correo?: string;
  tipo: 'datos' | 'promociones';
  version: string;
  origen: string;
  acepta: boolean;
}) => callRpc<{ ok?: boolean }>('datos_autorizar', { p });

export const datosSolicitar = (p: {
  tipo: 'copia' | 'corregir' | 'eliminar';
  nombre: string;
  telefono: string;
  detalle?: string;
  device_token?: string | null;
}) => callRpc<{ ok?: boolean; codigo?: string; error?: string }>('datos_solicitar', { p });

export const datosSolicitudesLista = () => callRpc('datos_solicitudes_lista');
export const datosResolver = (p_codigo: string) => callRpc('datos_resolver', { p_codigo });

export interface EncomiendaLibre {
  id: number;
  tipo_ruta: string;
  articulo: string;
  recogida: string;
  entrega: string;
  largo_cm: number | null;
  alto_cm: number | null;
  ancho_cm: number | null;
  peso_kg: number | null;
  tarifa: number | null;
  pago_conductor: number | null;
}
/** Paquetes entre Buenaventura y Cali que ningún conductor ha tomado. */
export const caliEncomiendasLibres = () => callRpc<EncomiendaLibre[]>('cali_encomiendas_libres');
export const caliTomarEncomienda = (p_id: number) =>
  callRpc<{ ok?: boolean; error?: string }>('cali_tomar_encomienda', { p_id });
