import { useSyncExternalStore } from 'react';
import { telIntl } from '@domix/core/format';
import { cotizarMandado, DEFAULT_PER_SERVICE, quote } from '@domix/core';
import {
  liquidarConductorCali,
  retiros48hPanel,
  saldoRepartidor,
  buscarDirecciones,
  calcularRuta,
  adminAsignarClave,
  ajustarSaldo,
  ajustarSaldoCliente,
  apiGatewayFetch,
  aprobarSolicitudConductor,
  buscarDestinatariosSaldo,
  caliCrearEncomienda,
  crearCuentaPanel,
  crearEntregaMasiva,
  crearSolicitud,
  getSupabaseClient,
  guardarTarifasSede,
  listarComisiones,
  listarEquipoPanel,
  rechazarSolicitudConductor,
  registrarDispersion48h,
  setComision,
  toggleUsuarioPanel,
} from '@domix/api';

export interface PanelDriver {
  id: string;
  name: string;
  phone: string;
  /** Última posición GPS (solo si reportó en los últimos 5 minutos). */
  lat: number | null;
  lon: number | null;
}

export interface PanelOrder {
  id: string;
  createdAt: string;
  courierId: string | null;
  /** Punto de recogida, para el mapa. */
  lat: number | null;
  lon: number | null;
  code: string;
  meta: string;
  route: string;
  payment: string;
  age: string;
  zone: 'Isla' | 'Continente';
  service: 'domicilio' | 'mensajeria' | 'mandado' | 'encomienda';
  turbo?: boolean;
  driver?: string;
  status:
    | 'Por pagar'
    | 'Por verificar'
    | 'Sin repartidor'
    | 'Buscando'
    | 'Recogiendo'
    | 'En camino'
    | 'Entregado';
  pin: string;
  totalCop: number;
}

export interface PanelCaliDeparture {
  id: string;
  hora: string;
  placa: string;
  conductor: string;
  ruta: string;
  ocupacion: string;
  /** Valor total de los puestos vendidos. */
  venta: number;
  /** Abonos ya cobrados por Domix. */
  abono30: number;
  netoConductor: number;
  comisionDomix: number;
  /** Abonos menos la comisión: lo que Domix le debe enviar al conductor. */
  enviar48: number;
  estado: 'En ruta' | 'Abordando' | 'Abierta';
  dispersado: boolean;
}

export interface PanelCaliParcel {
  guia: string;
  destinatario: string;
  medidas: string;
  cobro: number;
  domix30: number;
  estado: 'A bordo' | 'Recibida' | 'Entregada';
}

export interface PanelMasivaBatch {
  id: string;
  empresa: string;
  titulo: string;
  entregas: number;
  completadas: number;
  tarifaUnidad: number;
  estado: 'En reparto' | 'Programado' | 'Completado';
  zona: string;
}

export interface PanelThreadMessage {
  from: 'cliente' | 'agente';
  text: string;
  time: string;
}

export interface PanelInboxThread {
  id: string;
  /** Número tal como lo usa WhatsApp. */
  waId: string;
  initials: string;
  name: string;
  phone: string;
  time: string;
  preview: string;
  unread: boolean;
  messages: PanelThreadMessage[];
}

export interface PanelApplicantDoc {
  key: string;
  label: string;
  detail: string;
  verified: boolean;
}

export interface PanelApplicant {
  id: string;
  initials: string;
  name: string;
  vehicle: string;
  phone: string;
  zone: string;
  plate: string;
  submittedAt: string;
  note: string;
  status: 'pendiente' | 'aprobado' | 'rechazado';
  docs: PanelApplicantDoc[];
}

export interface PanelPayout48h {
  id: string;
  courierId: string;
  conductor: string;
  role: string;
  cuenta: string;
  servicio: string;
  vence: string;
  urgente: boolean;
  monto: number;
  dispersado: boolean;
  referencia?: string;
}

export interface PanelTeamMember {
  id: string;
  initials: string;
  name: string;
  usuario: string;
  rol: 'Super admin' | 'Practicante' | 'Coordinación';
  sede: string;
  active: boolean;
  lastAccess: string;
}

export interface PanelRateRow {
  key: 'domicilio' | 'mensajeria' | 'mandado' | 'encomienda';
  label: string;
  sublabel: string;
  base: number;
  baseKm: number;
  perKm: number;
  minFare: number;
  courierPct: number;
  waitMinutesIncluded?: number;
  waitPerMinute?: number;
}

export interface PanelCommissionRow {
  serviceType: string;
  label: string;
  group: string;
  courierPct: number;
}

export const DEFAULT_PANEL_COMMISSIONS: PanelCommissionRow[] = [
  { serviceType: 'domicilio', label: 'Domicilios urbanos', group: 'Urbano', courierPct: 60 },
  { serviceType: 'mensajeria', label: 'Mensajería urbana', group: 'Urbano', courierPct: 60 },
  { serviceType: 'mandado', label: 'Mandados y compras', group: 'Urbano', courierPct: 60 },
  {
    serviceType: 'distribucion_masiva',
    label: 'Distribución masiva',
    group: 'Urbano / B2B',
    courierPct: 60,
  },
  { serviceType: 'encomienda', label: 'Encomienda urbana', group: 'Urbano', courierPct: 60 },
  {
    serviceType: 'encomienda_cali',
    label: 'Encomienda a Cali',
    group: 'Corredor Cali',
    courierPct: 60,
  },
  {
    serviceType: 'placa_blanca',
    label: 'Placa blanca (30% online / 70% conductor)',
    group: 'Corredor Cali',
    courierPct: 90,
  },
];

export interface PanelTriggerNotice {
  id: string;
  title: string;
  subtitle: string;
  active: boolean;
  channel: 'WhatsApp' | 'SMS' | 'Push';
  template: string;
}

export interface PanelWalletMatch {
  id: string;
  name: string;
  kind: 'cliente' | 'repartidor';
  phone: string;
  balance: number;
}

export interface PanelState {
  branch: 'Buenaventura' | 'Cali';
  zoneFilter: 'Todas' | 'Isla' | 'Continente';
  orderSearch: string;
  orders: PanelOrder[];
  drivers: PanelDriver[];
  caliDepartures: PanelCaliDeparture[];
  caliParcels: PanelCaliParcel[];
  masivaBatches: PanelMasivaBatch[];
  threads: PanelInboxThread[];
  selectedThreadId: string;
  onlyUnreadThreads: boolean;
  applicants: PanelApplicant[];
  selectedApplicantId: string;
  payouts: PanelPayout48h[];
  walletTargets: PanelWalletMatch[];
  selectedWalletId: string;
  walletQuery: string;
  team: PanelTeamMember[];
  commissions: PanelCommissionRow[];
  rates: PanelRateRow[];
  surcharges: { turbo: boolean; noche: boolean; lluvia: boolean; surge: number };
  simDistanceKm: number;
  simWaitMinutes: number;
  notices: PanelTriggerNotice[];
  selectedNoticeId: string;
}

const INITIAL_STATE: PanelState = {
  branch: 'Buenaventura',
  zoneFilter: 'Todas',
  orderSearch: '',
  orders: [],
  drivers: [],
  caliDepartures: [],
  caliParcels: [],
  masivaBatches: [],
  threads: [],
  selectedThreadId: '',
  onlyUnreadThreads: false,
  applicants: [],
  selectedApplicantId: '',
  payouts: [],
  walletTargets: [],
  selectedWalletId: '',
  walletQuery: '',
  team: [],
  commissions: DEFAULT_PANEL_COMMISSIONS.map((c) => ({ ...c })),
  rates: [
    {
      key: 'domicilio',
      label: 'Domicilio',
      sublabel: 'Comidas, farmacia y paquetes cortos',
      base: DEFAULT_PER_SERVICE.domicilio.baseFare,
      baseKm: DEFAULT_PER_SERVICE.domicilio.baseKm,
      perKm: DEFAULT_PER_SERVICE.domicilio.perKm,
      minFare: DEFAULT_PER_SERVICE.domicilio.minFare,
      courierPct: DEFAULT_PER_SERVICE.domicilio.courierSharePct,
    },
    {
      key: 'mensajeria',
      label: 'Mensajería',
      sublabel: 'Sobres, firmas y diligencias',
      base: DEFAULT_PER_SERVICE.mensajeria.baseFare,
      baseKm: DEFAULT_PER_SERVICE.mensajeria.baseKm,
      perKm: DEFAULT_PER_SERVICE.mensajeria.perKm,
      minFare: DEFAULT_PER_SERVICE.mensajeria.minFare,
      courierPct: DEFAULT_PER_SERVICE.mensajeria.courierSharePct,
    },
    {
      key: 'mandado',
      label: 'Mandado / Compras',
      sublabel: 'Base 15 min + Km × Tarifa + Min extra × $250',
      base: DEFAULT_PER_SERVICE.mandado.baseFare,
      baseKm: DEFAULT_PER_SERVICE.mandado.baseKm,
      perKm: DEFAULT_PER_SERVICE.mandado.perKm,
      minFare: DEFAULT_PER_SERVICE.mandado.minFare,
      courierPct: DEFAULT_PER_SERVICE.mandado.courierSharePct,
      waitMinutesIncluded: DEFAULT_PER_SERVICE.mandado.includedWaitMinutes ?? 15,
      waitPerMinute: DEFAULT_PER_SERVICE.mandado.waitPerMinute ?? 250,
    },
    {
      key: 'encomienda',
      label: 'Encomienda urbana',
      sublabel: 'Cajas medianas en ciudad',
      base: DEFAULT_PER_SERVICE.encomienda.baseFare,
      baseKm: DEFAULT_PER_SERVICE.encomienda.baseKm,
      perKm: DEFAULT_PER_SERVICE.encomienda.perKm,
      minFare: DEFAULT_PER_SERVICE.encomienda.minFare,
      courierPct: DEFAULT_PER_SERVICE.encomienda.courierSharePct,
    },
  ],
  surcharges: {
    turbo: false,
    noche: false,
    lluvia: false,
    surge: 1.0,
  },
  simDistanceKm: 3,
  simWaitMinutes: 35,
  notices: [
    {
      id: 'av-1',
      title: 'Código de verificación',
      subtitle: 'Al ingresar o pedir por primera vez',
      active: true,
      channel: 'WhatsApp',
      template: 'Tu código de verificación de Domix es {código}. Si WhatsApp falla, sale por SMS.',
    },
    {
      id: 'av-2',
      title: 'Pedido confirmado',
      subtitle: 'Al confirmar el pedido o aprobarse el pago',
      active: true,
      channel: 'WhatsApp',
      template: 'Confirma el servicio, el valor y el PIN de entrega, con el enlace de seguimiento.',
    },
    {
      id: 'av-3',
      title: 'Repartidor asignado',
      subtitle: 'Cuando alguien toma el servicio',
      active: true,
      channel: 'WhatsApp',
      template: 'Le dice al cliente quién va y en qué vehículo.',
    },
    {
      id: 'av-4',
      title: 'Pedido en camino',
      subtitle: 'Cuando el repartidor recoge',
      active: true,
      channel: 'WhatsApp',
      template: 'Avisa que va en camino, con el enlace para verlo en el mapa.',
    },
    {
      id: 'av-5',
      title: 'Pedido entregado',
      subtitle: 'Al entregar con el PIN',
      active: true,
      channel: 'WhatsApp',
      template: 'Envía el comprobante del servicio.',
    },
    {
      id: 'av-6',
      title: 'Pago o recarga',
      subtitle: 'Cuando la pasarela aprueba o rechaza',
      active: true,
      channel: 'WhatsApp',
      template: 'Informa el valor y si el pago quedó aprobado o rechazado.',
    },
    {
      id: 'av-7',
      title: 'Puesto a Cali confirmado',
      subtitle: 'Al confirmar la reserva',
      active: true,
      channel: 'WhatsApp',
      template: 'Envía el tiquete con el código QR.',
    },
    {
      id: 'av-8',
      title: 'Estado para conductores',
      subtitle: 'Al aprobar o corregir una solicitud',
      active: true,
      channel: 'WhatsApp',
      template: 'Le dice al conductor si ya puede trabajar o qué documento falta.',
    },
    {
      id: 'av-9',
      title: 'Avisos en el celular',
      subtitle: 'En cada cambio del pedido',
      active: true,
      channel: 'Push',
      template: 'Notificación en el equipo del cliente y de los repartidores disponibles.',
    },
  ],
  selectedNoticeId: 'av-1',
};

let state: PanelState = INITIAL_STATE;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function updateState(updater: (prev: PanelState) => PanelState) {
  state = updater(state);
  emit();
}

export function getPanelState(): PanelState {
  return state;
}

export function usePanelStore(): PanelState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => INITIAL_STATE,
  );
}

/**
 * Lanza el motivo real si el servidor rechaza, para que la pantalla nunca dé por hecho algo que no
 * pasó. `ErrorVisible` hace que el aviso se muestre aunque la acción venga de un botón suelto.
 */
async function exigir(
  peticion: PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<unknown> {
  const { data, error } = await peticion;
  const fila = (Array.isArray(data) ? data[0] : data) as
    { ok?: boolean; error?: string; motivo?: string } | boolean | null | undefined;
  const rechazo =
    fila === false || (typeof fila === 'object' && fila !== null && fila.ok === false);
  if (error || rechazo) {
    const detalle =
      error?.message ??
      (typeof fila === 'object' && fila ? (fila.error ?? fila.motivo) : undefined);
    const e = new Error(detalle ?? 'El servidor no aceptó la operación.');
    e.name = 'ErrorVisible';
    throw e;
  }
  return data;
}

type FilaSolicitud = {
  id: string;
  pickup_lat: number | null;
  pickup_lon: number | null;
  tracking_code: string;
  service_type: string;
  status: string;
  turbo: boolean | null;
  price: number | null;
  pickup_address: string | null;
  dropoff_address: string | null;
  dropoff_lon: number | null;
  payment_method: string | null;
  contact_name: string | null;
  courier_id: string | null;
  created_at: string;
};

const SERVICIOS: PanelOrder['service'][] = ['domicilio', 'mensajeria', 'mandado', 'encomienda'];
const PAGO_TXT: Record<string, string> = {
  cash: 'Efectivo',
  transfer: 'Wompi',
  wallet: 'Saldo Domix',
};

function haceCuanto(iso: string): string {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.round(min / 60)} h`;
  return `${Math.round(min / 1440)} d`;
}

function estadoPanel(f: FilaSolicitud): PanelOrder['status'] {
  switch (f.status) {
    case 'delivered':
      return 'Entregado';
    case 'picked_up':
    case 'in_progress':
      return 'En camino';
    case 'assigned':
      return 'Recogiendo';
    case 'pending_payment':
      return 'Por pagar';
    case 'pending_verification':
      return 'Por verificar';
    default:
      return f.courier_id ? 'Recogiendo' : 'Sin repartidor';
  }
}

const horaSalida = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });

async function cargarSalidasCali(): Promise<PanelCaliDeparture[] | null> {
  const desde = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data, error } = await getSupabaseClient()
    .from('cali_salidas')
    .select(
      'id,origen,destino,hora_programada,puestos_totales,placa,estado,precio_por_puesto,conductor_id,liquidacion_conductor_pagada,cali_reservas(estado,abono_pagado,precio)',
    )
    .neq('estado', 'cancelada')
    .gt('hora_programada', desde)
    .order('hora_programada', { ascending: true })
    .limit(60);
  if (error || !data) return null;
  return (
    data as unknown as Array<{
      id: number;
      origen: string;
      destino: string;
      hora_programada: string;
      puestos_totales: number;
      placa: string | null;
      estado: string;
      precio_por_puesto: number;
      conductor_id: string | null;
      liquidacion_conductor_pagada: boolean | null;
      cali_reservas: Array<{
        estado: string;
        abono_pagado: number | null;
        precio: number | null;
      }> | null;
    }>
  ).map((x) => {
    const activas = (x.cali_reservas ?? []).filter(
      (r) => r.estado === 'confirmada' || r.estado === 'abordado',
    );
    // Cada puesto se vendió al precio de su momento.
    const venta = activas.reduce((t, r) => t + Number(r.precio ?? x.precio_por_puesto), 0);
    const abono = activas.reduce((acc, r) => acc + Number(r.abono_pagado ?? 0), 0);
    const pbPct = state.commissions.find((c) => c.serviceType === 'placa_blanca')?.courierPct ?? 90;
    const comision = Math.round((venta * (100 - pbPct)) / 100);
    return {
      id: String(x.id),
      hora: horaSalida(x.hora_programada),
      placa: x.placa ?? 'Por asignar',
      conductor: x.conductor_id ? 'Asignado' : 'Sin asignar',
      ruta: `a ${x.destino}`,
      ocupacion: `${activas.length} de ${x.puestos_totales}`,
      venta,
      abono30: abono,
      netoConductor: venta - comision,
      comisionDomix: comision,
      enviar48: Math.max(0, abono - comision),
      estado:
        x.estado === 'en_ruta'
          ? 'En ruta'
          : x.estado === 'lista_para_salir'
            ? 'Abordando'
            : 'Abierta',
      dispersado: Boolean(x.liquidacion_conductor_pagada),
    };
  });
}

async function cargarSolicitudes(): Promise<PanelApplicant[] | null> {
  const { data, error } = await getSupabaseClient()
    .from('solicitudes_conductor')
    .select('id,ticket,tipo,nombre,apellido,telefono,vehiculo,estado,notas,enviada_at,created_at')
    .neq('estado', 'cancelada')
    .order('created_at', { ascending: false })
    .limit(80);
  if (error || !data) return null;
  return (
    data as Array<{
      id: string;
      ticket: string;
      tipo: string;
      nombre: string;
      apellido: string | null;
      telefono: string;
      vehiculo: { placa?: string } | null;
      estado: string;
      notas: string | null;
      enviada_at: string | null;
      created_at: string;
    }>
  ).map((x) => {
    const name = `${x.nombre} ${x.apellido ?? ''}`.trim();
    return {
      id: x.id,
      initials: name
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join(''),
      name,
      vehicle: x.tipo.replace('_', ' '),
      phone: x.telefono,
      zone: 'Buenaventura',
      plate: x.vehiculo?.placa ?? 'Sin placa',
      submittedAt: new Date(x.enviada_at ?? x.created_at).toLocaleString('es-CO'),
      note:
        x.estado === 'borrador'
          ? `Ticket ${x.ticket}. Inscripción incompleta: faltan documentos, contáctalo.`
          : (x.notas ?? `Ticket ${x.ticket}`),
      status:
        x.estado === 'aprobada' ? 'aprobado' : x.estado === 'rechazada' ? 'rechazado' : 'pendiente',
      docs: [],
    };
  });
}

async function cargarPagos(): Promise<PanelPayout48h[] | null> {
  const { data, error } = await retiros48hPanel();
  if (error || !Array.isArray(data)) return null;
  return (
    data as Array<{
      id: string;
      nombre: string;
      work_zone: string | null;
      payout_method: string | null;
      payout_account: string | null;
      disponible: number;
      horas_restantes: number;
    }>
  )
    .filter((x) => Number(x.disponible) > 0)
    .map((x) => ({
      id: x.id,
      courierId: x.id,
      conductor: x.nombre || 'Sin nombre',
      role: x.work_zone ?? 'Repartidor',
      cuenta: x.payout_account
        ? `${x.payout_method ?? ''} ${x.payout_account}`.trim()
        : 'Sin cuenta registrada',
      servicio: 'Ganancias acumuladas',
      vence: x.horas_restantes ? `${x.horas_restantes} h` : 'Sin plazo en curso',
      urgente: Number(x.horas_restantes) > 0 && Number(x.horas_restantes) <= 12,
      monto: Number(x.disponible),
      dispersado: false,
    }));
}

async function cargarRepartidores(): Promise<PanelDriver[] | null> {
  const sb = getSupabaseClient();
  const { data: perfiles, error } = await sb
    .from('profiles')
    .select('id,first_name,last_name,phone_number')
    .eq('role', 'courier')
    .eq('is_active', true)
    .limit(300);
  if (error || !perfiles) return null;
  const { data: gps } = await sb
    .from('courier_profiles')
    .select('id,last_lat,last_lon,last_seen_at');
  const reciente = Date.now() - 5 * 60000;
  const porId = new Map(
    (
      (gps ?? []) as Array<{
        id: string;
        last_lat: number | null;
        last_lon: number | null;
        last_seen_at: string | null;
      }>
    ).map((g) => [g.id, g]),
  );
  return (
    perfiles as Array<{
      id: string;
      first_name: string | null;
      last_name: string | null;
      phone_number: string | null;
    }>
  ).map((p) => {
    const g = porId.get(p.id);
    const vivo = g?.last_seen_at ? new Date(g.last_seen_at).getTime() > reciente : false;
    return {
      id: p.id,
      name:
        [p.first_name, p.last_name].filter(Boolean).join(' ') || (p.phone_number ?? 'Sin nombre'),
      phone: p.phone_number ?? '',
      lat: vivo ? (g?.last_lat ?? null) : null,
      lon: vivo ? (g?.last_lon ?? null) : null,
    };
  });
}

async function cargarEncomiendas(): Promise<PanelCaliParcel[] | null> {
  const { data, error } = await getSupabaseClient()
    .from('cali_encomiendas')
    .select(
      'id,destinatario_nombre,direccion_entrega,descripcion_paquete,tarifa_envio,comision_domix,estado',
    )
    .neq('estado', 'cancelada')
    .order('created_at', { ascending: false })
    .limit(60);
  if (error || !data) return null;
  return (
    data as Array<{
      id: number;
      destinatario_nombre: string;
      direccion_entrega: string;
      descripcion_paquete: string;
      tarifa_envio: number;
      comision_domix: number | null;
      estado: string;
    }>
  ).map((x) => ({
    guia: `ENC-${x.id}`,
    destinatario: `${x.destinatario_nombre} · ${x.direccion_entrega}`,
    medidas: x.descripcion_paquete,
    cobro: Number(x.tarifa_envio),
    domix30: Number(x.comision_domix ?? Math.round(Number(x.tarifa_envio) * 0.3)),
    estado:
      x.estado === 'entregada' ? 'Entregada' : x.estado === 'en_transito' ? 'A bordo' : 'Recibida',
  }));
}

async function cargarHilos(): Promise<PanelInboxThread[] | null> {
  const { data, error } = await getSupabaseClient()
    .from('whatsapp_conversations')
    .select(
      'id,wa_id,display_name,last_message_at,last_message_preview,whatsapp_messages(direction,body,media_type,created_at)',
    )
    .order('last_message_at', { ascending: false, nullsFirst: false })
    .order('created_at', { referencedTable: 'whatsapp_messages', ascending: false })
    .limit(40, { referencedTable: 'whatsapp_messages' })
    .limit(50);
  if (error || !data) return null;
  const hora = (x: string | null) =>
    x
      ? new Date(x).toLocaleString('es-CO', {
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
        })
      : '';
  return (
    data as Array<{
      id: string;
      wa_id: string;
      display_name: string | null;
      last_message_at: string | null;
      last_message_preview: string | null;
      whatsapp_messages: Array<{
        direction: string;
        body: string | null;
        media_type: string | null;
        created_at: string;
      }>;
    }>
  ).map((x) => {
    const mensajes = [...x.whatsapp_messages].reverse();
    const nombre = x.display_name || telIntl(x.wa_id);
    return {
      id: x.id,
      waId: x.wa_id,
      initials: nombre.replace(/^\+/, '').slice(0, 2).toUpperCase(),
      name: nombre,
      phone: telIntl(x.wa_id),
      time: hora(x.last_message_at),
      preview: x.last_message_preview ?? mensajes.at(-1)?.body ?? '',
      unread: mensajes.at(-1)?.direction === 'entrante',
      messages: mensajes.map((m) => ({
        from: m.direction === 'entrante' ? ('cliente' as const) : ('agente' as const),
        text: m.body || m.media_type || 'Mensaje',
        time: hora(m.created_at),
      })),
    };
  });
}

async function cargarLotes(): Promise<PanelMasivaBatch[] | null> {
  const { data, error } = await getSupabaseClient()
    .from('entregas_masivas')
    .select(
      'codigo,nombre_comercio,descripcion_carga,direccion_recogida,fecha_programada,cantidad_unidades,precio_unitario_estimado,estado',
    )
    .neq('estado', 'cancelada')
    .order('created_at', { ascending: false })
    .limit(60);
  if (error || !data) return null;
  return (
    data as Array<{
      codigo: string;
      nombre_comercio: string;
      descripcion_carga: string;
      direccion_recogida: string;
      fecha_programada: string;
      cantidad_unidades: number;
      precio_unitario_estimado: number;
      estado: string;
    }>
  ).map((x) => ({
    id: x.codigo,
    empresa: x.nombre_comercio,
    titulo: `${x.fecha_programada} · ${x.descripcion_carga}`,
    entregas: x.cantidad_unidades,
    completadas: x.estado === 'completada' ? x.cantidad_unidades : 0,
    tarifaUnidad: Number(x.precio_unitario_estimado),
    estado:
      x.estado === 'completada'
        ? 'Completado'
        : x.estado === 'en_ruta'
          ? 'En reparto'
          : 'Programado',
    zona: x.direccion_recogida,
  }));
}

/** Busca repartidores y clientes para abonar o descontar saldo. */
async function buscarSaldos(q: string): Promise<void> {
  const { data } = await buscarDestinatariosSaldo(q);
  const r = data as {
    conductores?: Array<{ id: string; nombre: string; telefono: string }>;
    clientes?: Array<{ phone10: string; nombre: string; saldo: number }>;
  } | null;
  if (!r || state.walletQuery.trim() !== q) return;
  const conductores = await Promise.all(
    (r.conductores ?? []).slice(0, 8).map(async (c): Promise<PanelWalletMatch> => {
      const saldo = await saldoRepartidor(c.id);
      const fila = (Array.isArray(saldo.data) ? saldo.data[0] : saldo.data) as {
        disponible?: number;
      } | null;
      return {
        id: c.id,
        name: c.nombre,
        kind: 'repartidor',
        phone: c.telefono,
        balance: Number(fila?.disponible ?? 0),
      };
    }),
  );
  const clientes: PanelWalletMatch[] = (r.clientes ?? []).slice(0, 8).map((c) => ({
    id: c.phone10,
    name: c.nombre,
    kind: 'cliente',
    phone: c.phone10,
    balance: Number(c.saldo ?? 0),
  }));
  const walletTargets = [...conductores, ...clientes];
  updateState((prev) => ({
    ...prev,
    walletTargets,
    selectedWalletId: walletTargets[0]?.id ?? '',
  }));
}

/**
 * Carga datos reales del backend (con la sesión de personal): pedidos recientes y equipo.
 * Lo que el usuario no puede ver por RLS simplemente llega vacío.
 */
export async function hidratarPanel(): Promise<void> {
  const sb = getSupabaseClient();
  const { data: filas } = await sb
    .from('service_requests')
    .select(
      'id,tracking_code,service_type,status,turbo,price,pickup_address,dropoff_address,pickup_lat,pickup_lon,dropoff_lon,payment_method,contact_name,courier_id,created_at',
    )
    .neq('status', 'cancelled')
    .order('created_at', { ascending: false })
    .limit(150);
  const drivers = (await cargarRepartidores().catch(() => null)) ?? state.drivers;
  const nombres = new Map(drivers.map((d) => [d.id, d.name]));
  const orders: PanelOrder[] = ((filas ?? []) as FilaSolicitud[]).map((f) => ({
    id: f.id,
    createdAt: f.created_at,
    courierId: f.courier_id,
    lat: f.pickup_lat,
    lon: f.pickup_lon,
    code: f.tracking_code,
    meta: `${f.service_type}${f.contact_name ? ` · ${f.contact_name}` : ''}`,
    route: `${f.pickup_address ?? '—'} → ${f.dropoff_address ?? '—'}`,
    payment: PAGO_TXT[f.payment_method ?? ''] ?? f.payment_method ?? '—',
    age: haceCuanto(f.created_at),
    zone: (f.dropoff_lon ?? 0) < -77.05 ? 'Isla' : 'Continente',
    service: (SERVICIOS as string[]).includes(f.service_type)
      ? (f.service_type as PanelOrder['service'])
      : 'domicilio',
    ...(f.turbo ? { turbo: true } : {}),
    ...(f.courier_id ? { driver: nombres.get(f.courier_id) ?? 'Asignado' } : {}),
    status: estadoPanel(f),
    pin: '',
    totalCop: Number(f.price ?? 0),
  }));

  const equipoRes = await listarEquipoPanel();
  const equipoRows = Array.isArray(equipoRes.data)
    ? (equipoRes.data as Array<{
        id: string;
        first_name: string | null;
        last_name: string | null;
        phone_number: string | null;
        email: string | null;
        role: string;
        is_active: boolean;
        last_login_at: string | null;
      }>)
    : null;

  const [caliDepartures, applicants, payouts, caliParcels, masivaBatches, comisionesRes, threads] =
    await Promise.all([
      cargarSalidasCali(),
      cargarSolicitudes(),
      cargarPagos().catch(() => null),
      cargarEncomiendas(),
      cargarLotes(),
      listarComisiones(),
      cargarHilos().catch(() => null),
    ]);

  const comMap = new Map<string, number>();
  if (Array.isArray(comisionesRes.data)) {
    for (const row of comisionesRes.data as Array<{
      service_type?: string;
      courier_pct?: number;
    }>) {
      if (row.service_type && Number.isFinite(Number(row.courier_pct))) {
        comMap.set(row.service_type, Number(row.courier_pct));
      }
    }
  }

  updateState((prev) => ({
    ...prev,
    orders,
    drivers,
    ...(comMap.size > 0
      ? {
          commissions: prev.commissions.map((c) =>
            comMap.has(c.serviceType) ? { ...c, courierPct: comMap.get(c.serviceType)! } : c,
          ),
          rates: prev.rates.map((r) =>
            comMap.has(r.key) ? { ...r, courierPct: comMap.get(r.key)! } : r,
          ),
        }
      : {}),
    ...(threads ? { threads } : {}),
    ...(caliParcels ? { caliParcels } : {}),
    ...(masivaBatches ? { masivaBatches } : {}),
    ...(caliDepartures ? { caliDepartures } : {}),
    ...(applicants
      ? {
          applicants,
          selectedApplicantId: applicants.some((a) => a.id === prev.selectedApplicantId)
            ? prev.selectedApplicantId
            : (applicants[0]?.id ?? ''),
        }
      : {}),
    ...(payouts ? { payouts } : {}),
    ...(equipoRows
      ? {
          team: equipoRows.map((m): PanelTeamMember => {
            const name = [m.first_name, m.last_name].filter(Boolean).join(' ') || 'Sin nombre';
            return {
              id: m.id,
              initials: name
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() ?? '')
                .join(''),
              name,
              usuario: m.phone_number ?? m.email ?? '—',
              rol:
                m.role === 'admin'
                  ? 'Super admin'
                  : m.role === 'coordinador'
                    ? 'Coordinación'
                    : 'Practicante',
              sede: 'Buenaventura',
              active: m.is_active,
              lastAccess: m.last_login_at
                ? new Date(m.last_login_at).toLocaleString('es-CO')
                : 'Nunca',
            };
          }),
        }
      : {}),
  }));
}

/** Sin pagar o sin confirmar todavía no es una venta ni hay que atenderlo. */
export const estaFirme = (o: PanelOrder) =>
  o.status !== 'Por pagar' && o.status !== 'Por verificar';

export function getPanelBadges(s: PanelState) {
  const liveOrders = s.orders.filter((o) => estaFirme(o) && o.status !== 'Entregado').length;
  const unassignedOrders = s.orders.filter((o) => o.status === 'Sin repartidor').length;
  const unreadInbox = s.threads.filter((t) => t.unread).length;
  const pendingApplicants = s.applicants.filter((a) => a.status === 'pendiente').length;
  return { liveOrders, unassignedOrders, unreadInbox, pendingApplicants };
}

export const panelActions = {
  setBranch(branch: 'Buenaventura' | 'Cali') {
    updateState((prev) => ({ ...prev, branch }));
  },
  setZoneFilter(zoneFilter: 'Todas' | 'Isla' | 'Continente') {
    updateState((prev) => ({ ...prev, zoneFilter }));
  },
  setOrderSearch(orderSearch: string) {
    updateState((prev) => ({ ...prev, orderSearch }));
  },
  async assignOrder(code: string, courierId: string) {
    const o = state.orders.find((x) => x.code === code);
    if (!o) return;
    const filas = await exigir(
      getSupabaseClient()
        .from('service_requests')
        .update({ courier_id: courierId, status: 'assigned' })
        .eq('id', o.id)
        .in('status', ['requested', 'assigned'])
        .select('id'),
    );
    await hidratarPanel().catch(() => undefined);
    if (!Array.isArray(filas) || filas.length === 0) {
      throw new Error('No se asignó: el pedido ya cambió de estado.');
    }
  },
  /** Avance manual desde el panel (la entrega normal la confirma el repartidor con el PIN). */
  async advanceOrder(code: string) {
    const o = state.orders.find((x) => x.code === code);
    if (!o || o.status === 'Entregado' || !o.courierId) {
      throw new Error('Primero asigna un repartidor.');
    }
    const siguiente = o.status === 'En camino' ? 'delivered' : 'picked_up';
    const filas = await exigir(
      getSupabaseClient()
        .from('service_requests')
        .update({ status: siguiente })
        .eq('id', o.id)
        .select('id'),
    );
    await hidratarPanel().catch(() => undefined);
    if (!Array.isArray(filas) || filas.length === 0) {
      throw new Error('El servidor no cambió el estado.');
    }
  },
  /**
   * Crea el pedido en el backend (sin simular nada en local): geocodifica las dos direcciones,
   * calcula la ruta real y envía el precio. Si algo falla, lanza el error para mostrarlo.
   */
  async createOrder(input: {
    origin: string;
    destination: string;
    service: PanelOrder['service'];
    zone: 'Isla' | 'Continente';
    phone: string;
    /** 0 = usar la tarifa calculada por distancia. */
    totalCop: number;
    driver?: string;
  }): Promise<PanelOrder> {
    const celular = input.phone.replace(/\D/g, '').slice(-10);
    if (celular.length !== 10) throw new Error('Escribe el celular del cliente (10 dígitos).');
    const [o] = await buscarDirecciones(input.origin);
    const [d] = await buscarDirecciones(input.destination);
    if (!o) throw new Error(`No encontramos la dirección de recogida "${input.origin}".`);
    if (!d) throw new Error(`No encontramos la dirección de entrega "${input.destination}".`);
    const ruta = await calcularRuta(o, d);
    if (!ruta) throw new Error('No pudimos calcular la ruta entre las dos direcciones.');
    const sugerida = quote({ distanceKm: ruta.km, serviceType: input.service }).total;
    const price = input.totalCop > 0 ? input.totalCop : sugerida;
    const { data, error } = await crearSolicitud({
      service_type: input.service,
      contact_name: 'Pedido desde Panel',
      contact_phone: celular,
      pickup_address: o.label,
      dropoff_address: d.label,
      pickup_lat: o.lat,
      pickup_lon: o.lon,
      dropoff_lat: d.lat,
      dropoff_lon: d.lon,
      distance_km: ruta.km,
      eta_minutes: ruta.minutos,
      price,
      payment_method: 'cash',
    });
    const fila = data as { tracking_code?: string; delivery_pin?: string } | null;
    if (error || !fila?.tracking_code) {
      throw new Error(error?.message ?? 'El servidor no creó el pedido.');
    }
    await hidratarPanel().catch(() => undefined);
    return {
      id: '',
      createdAt: new Date().toISOString(),
      courierId: null,
      lat: o.lat,
      lon: o.lon,
      code: fila.tracking_code,
      meta: input.service,
      route: `${o.label} → ${d.label}`,
      payment: 'Efectivo',
      age: '0 min',
      zone: input.zone,
      service: input.service,
      status: 'Sin repartidor',
      pin: fila.delivery_pin ?? '',
      totalCop: price,
    };
  },
  async createCaliDeparture(input: {
    /** 0 = hoy, 1 = mañana, 2 = pasado mañana */
    dia: number;
    /** 'HH:MM' en 24 h */
    hora: string;
    placa: string;
    ruta: string;
    cupos: number;
  }) {
    const [h = 0, m = 0] = input.hora.split(':').map(Number);
    const base = new Date();
    const cuando = new Date(base.getFullYear(), base.getMonth(), base.getDate() + input.dia, h, m);
    if (cuando.getTime() < Date.now()) throw new Error('Esa hora ya pasó. Elige otra.');
    const origen = input.ruta === 'a Buenaventura' ? 'Cali' : 'Buenaventura';
    const placa = input.placa.toUpperCase().trim();
    await exigir(
      getSupabaseClient()
        .from('cali_salidas')
        .insert({
          origen,
          destino: origen === 'Cali' ? 'Buenaventura' : 'Cali',
          hora_programada: cuando.toISOString(),
          puestos_totales: input.cupos,
          placa,
          estado: 'programada',
        }),
    );
    await hidratarPanel().catch(() => undefined);
    return { hora: horaSalida(cuando.toISOString()), placa };
  },
  /** Los nombres de los campos son los que espera `cali_crear_encomienda` en el servidor. */
  async createCaliParcel(input: Record<string, string>) {
    const data = (await exigir(caliCrearEncomienda(input))) as { id?: number } | null;
    await hidratarPanel().catch(() => undefined);
    return { guia: data?.id ? `ENC-${data.id}` : 'ENC' };
  },
  async dispersarCaliDriver(id: string) {
    await exigir(liquidarConductorCali(Number(id), true, 'Liquidación registrada desde el panel'));
    updateState((prev) => ({
      ...prev,
      caliDepartures: prev.caliDepartures.map((d) =>
        d.id === id ? { ...d, dispersado: true } : d,
      ),
    }));
  },
  /** Los nombres de los campos son los que espera `crear_entrega_masiva` en el servidor. */
  async createMasivaBatch(input: Record<string, string | number>) {
    const data = (await exigir(crearEntregaMasiva(input))) as {
      codigo?: string;
      total_estimado?: number;
    } | null;
    await hidratarPanel().catch(() => undefined);
    return { codigo: data?.codigo ?? '', total: Number(data?.total_estimado ?? 0) };
  },
  selectThread(selectedThreadId: string) {
    updateState((prev) => ({ ...prev, selectedThreadId }));
  },
  toggleOnlyUnreadThreads() {
    updateState((prev) => ({ ...prev, onlyUnreadThreads: !prev.onlyUnreadThreads }));
  },
  /** Envía por WhatsApp de verdad; lanza el motivo si Meta no lo aceptó. */
  async sendThreadReply(id: string, text: string) {
    const clean = text.trim();
    const hilo = state.threads.find((t) => t.id === id);
    if (!clean || !hilo) return;
    const { error } = await apiGatewayFetch('/api/responder', {
      method: 'POST',
      body: JSON.stringify({ conversation_id: id, to: hilo.waId, body: clean }),
    });
    if (error) {
      throw new Error(
        'WhatsApp no aceptó el mensaje. Solo se puede responder dentro de las 24 horas del último mensaje del cliente.',
      );
    }
    const threads = await cargarHilos();
    if (threads) updateState((prev) => ({ ...prev, threads }));
  },
  selectApplicant(selectedApplicantId: string) {
    updateState((prev) => ({ ...prev, selectedApplicantId }));
  },
  toggleApplicantDoc(applicantId: string, docKey: string) {
    updateState((prev) => ({
      ...prev,
      applicants: prev.applicants.map((a) =>
        a.id === applicantId
          ? {
              ...a,
              docs: a.docs.map((d) => (d.key === docKey ? { ...d, verified: !d.verified } : d)),
            }
          : a,
      ),
    }));
  },
  async decideApplicant(applicantId: string, decision: 'aprobado' | 'rechazado', reason?: string) {
    await exigir(
      decision === 'aprobado'
        ? aprobarSolicitudConductor(applicantId)
        : rechazarSolicitudConductor(applicantId, reason || 'Documentación pendiente'),
    );
    updateState((prev) => ({
      ...prev,
      applicants: prev.applicants.map((a) =>
        a.id === applicantId
          ? { ...a, status: decision, note: reason ? `Motivo: ${reason}` : a.note }
          : a,
      ),
    }));
  },
  async dispersarPayout(id: string, referencia?: string) {
    const p = state.payouts.find((item) => item.id === id);
    if (!p) return;
    const ref = referencia?.trim() ?? '';
    await exigir(registrarDispersion48h(p.courierId, p.monto, ref, p.servicio));
    updateState((prev) => ({
      ...prev,
      payouts: prev.payouts.map((item) =>
        item.id === id ? { ...item, dispersado: true, referencia: ref } : item,
      ),
    }));
  },
  async dispersarVencidos() {
    const targets = state.payouts.filter((p) => !p.dispersado && p.urgente);
    const ref = `LOTE-48H-${Date.now().toString().slice(-4)}`;
    let hechos = 0;
    for (const p of targets) {
      await exigir(registrarDispersion48h(p.courierId, p.monto, ref, p.servicio));
      hechos += 1;
      updateState((prev) => ({
        ...prev,
        payouts: prev.payouts.map((item) =>
          item.id === p.id ? { ...item, dispersado: true, referencia: ref } : item,
        ),
      }));
    }
    return hechos;
  },
  setWalletQuery(walletQuery: string) {
    updateState((prev) => {
      const q = walletQuery.trim().toLowerCase();
      const hit = prev.walletTargets.find(
        (w) => w.name.toLowerCase().includes(q) || w.phone.includes(q),
      );
      return {
        ...prev,
        walletQuery,
        selectedWalletId: hit ? hit.id : prev.selectedWalletId,
      };
    });
    if (walletQuery.trim().length >= 3) void buscarSaldos(walletQuery.trim());
  },
  selectWalletTarget(selectedWalletId: string) {
    updateState((prev) => ({ ...prev, selectedWalletId }));
  },
  async applyWalletAdjustment(targetId: string, monto: number, motivo: string) {
    const target = state.walletTargets.find((w) => w.id === targetId);
    if (!target || !Number.isFinite(monto) || monto === 0) return null;
    await exigir(
      target.kind === 'repartidor'
        ? ajustarSaldo(target.id, monto, motivo || 'Ajuste desde panel')
        : ajustarSaldoCliente(target.phone, target.name, monto, motivo || 'Bono desde panel'),
    );
    const balance = Math.max(0, target.balance + monto);
    updateState((prev) => ({
      ...prev,
      walletTargets: prev.walletTargets.map((w) => (w.id === targetId ? { ...w, balance } : w)),
    }));
    return { ...target, balance };
  },
  updateRateField(
    key: PanelRateRow['key'],
    field: keyof Omit<PanelRateRow, 'key' | 'label' | 'sublabel'>,
    value: number,
  ) {
    updateState((prev) => ({
      ...prev,
      rates: prev.rates.map((r) => (r.key === key ? { ...r, [field]: Math.max(0, value) } : r)),
      ...(field === 'courierPct'
        ? {
            commissions: prev.commissions.map((c) =>
              c.serviceType === key ? { ...c, courierPct: Math.min(100, Math.max(0, value)) } : c,
            ),
          }
        : {}),
    }));
  },
  updateCommissionPct(serviceType: string, courierPct: number) {
    const clamped = Math.min(100, Math.max(0, Math.round(courierPct * 100) / 100));
    updateState((prev) => ({
      ...prev,
      commissions: prev.commissions.map((c) =>
        c.serviceType === serviceType ? { ...c, courierPct: clamped } : c,
      ),
      rates: prev.rates.map((r) => (r.key === serviceType ? { ...r, courierPct: clamped } : r)),
    }));
  },
  async saveCommission(serviceType: string, courierPct: number) {
    const clamped = Math.min(100, Math.max(0, Math.round(courierPct * 100) / 100));
    await exigir(setComision(serviceType, clamped));
    updateState((prev) => ({
      ...prev,
      commissions: prev.commissions.map((c) =>
        c.serviceType === serviceType ? { ...c, courierPct: clamped } : c,
      ),
      rates: prev.rates.map((r) => (r.key === serviceType ? { ...r, courierPct: clamped } : r)),
    }));
  },
  toggleSurcharge(key: 'turbo' | 'noche' | 'lluvia') {
    updateState((prev) => ({
      ...prev,
      surcharges: { ...prev.surcharges, [key]: !prev.surcharges[key] },
    }));
  },
  setSurge(surge: number) {
    updateState((prev) => ({
      ...prev,
      surcharges: { ...prev.surcharges, surge },
    }));
  },
  setSimValues(simDistanceKm: number, simWaitMinutes: number) {
    updateState((prev) => ({ ...prev, simDistanceKm, simWaitMinutes }));
  },
  async saveRates() {
    const rules = Object.fromEntries(state.rates.map((r) => [r.key, r]));
    await exigir(
      guardarTarifasSede(state.branch.toLowerCase(), { rules, surcharges: state.surcharges }),
    );
    await Promise.all(
      state.rates.map((r) => exigir(setComision(r.key, Math.min(100, Math.max(0, r.courierPct))))),
    );
  },
  selectNotice(selectedNoticeId: string) {
    updateState((prev) => ({ ...prev, selectedNoticeId }));
  },
  async createTeamMember(input: {
    name: string;
    /** Celular (10 dígitos) o correo con el que la persona entrará. */
    usuario: string;
    clave: string;
    rol: 'coordinador' | 'admin';
  }) {
    const usuario = input.usuario.trim().toLowerCase();
    const esCorreo = usuario.includes('@');
    const celular = esCorreo ? '' : usuario.replace(/\D/g, '');
    if (!esCorreo && celular.length !== 10) {
      throw new Error('Escribe un correo o un celular de 10 dígitos.');
    }
    const [nombre = '', ...resto] = input.name.trim().split(/\s+/);
    await exigir(
      crearCuentaPanel({
        p_nombre: nombre,
        p_apellido: resto.join(' '),
        p_celular: celular,
        p_correo: esCorreo ? usuario : '',
        p_clave: input.clave,
        p_rol: input.rol,
      }),
    );
    await hidratarPanel().catch(() => undefined);
    return { usuario: esCorreo ? usuario : celular };
  },
  async toggleTeamActive(id: string) {
    const member = state.team.find((m) => m.id === id);
    if (!member) return null;
    const nextActive = !member.active;
    await exigir(toggleUsuarioPanel(id, nextActive));
    updateState((prev) => ({
      ...prev,
      team: prev.team.map((m) => (m.id === id ? { ...m, active: nextActive } : m)),
    }));
    return nextActive;
  },
  async changeTeamPassword(id: string, clave: string) {
    if (clave.length < 6) throw new Error('La clave debe tener al menos 6 caracteres.');
    await exigir(adminAsignarClave(id, clave));
  },
};

export function computeMandadoPreview(s: PanelState) {
  const m = s.rates.find((r) => r.key === 'mandado');
  const q = cotizarMandado({
    distanceKm: s.simDistanceKm,
    waitMinutes: s.simWaitMinutes,
    baseFare: m?.base,
    perKm: m?.perKm,
    includedWaitMinutes: m?.waitMinutesIncluded ?? 15,
    waitPerMinute: m?.waitPerMinute ?? 250,
  });
  const sur = s.surcharges;
  let extra = 0;
  if (sur.lluvia) extra += 2500;
  if (sur.turbo) extra += 3500;
  if (sur.noche) extra += Math.round(q.total * 0.2);
  const totalWithSurcharges = Math.round((q.total * sur.surge + extra) / 100) * 100;
  return { ...q, totalWithSurcharges };
}
