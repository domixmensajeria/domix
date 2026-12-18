import { useSyncExternalStore } from 'react';
import { copFormatter, cotizarMandado, DEFAULT_PER_SERVICE } from '@domix/core';
import {
  adminAsignarClave,
  ajustarSaldo,
  ajustarSaldoCliente,
  aprobarSolicitudConductor,
  buscarDestinatariosSaldo,
  caliCrearEncomienda,
  caliProgramarMiSalida,
  crearCuentaPanel,
  crearEntregaMasiva,
  crearSolicitud,
  guardarTarifasSede,
  rechazarSolicitudConductor,
  registrarDispersion48h,
  toggleUsuarioPanel,
} from '@domix/api';

export interface PanelOrder {
  code: string;
  meta: string;
  route: string;
  payment: string;
  age: string;
  zone: 'Isla' | 'Continente';
  service: 'domicilio' | 'mensajeria' | 'mandado' | 'encomienda';
  turbo?: boolean;
  driver?: string;
  status: 'Sin repartidor' | 'Buscando' | 'Recogiendo' | 'En camino' | 'Entregado';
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
  abono30: number;
  netoConductor: number;
  comisionDomix: number;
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
  initials: string;
  name: string;
  phone: string;
  time: string;
  preview: string;
  unread: boolean;
  aiDraft: string;
  parsedPickup: string;
  parsedDropoff: string;
  parsedService: 'domicilio' | 'mensajeria' | 'mandado';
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
  rates: PanelRateRow[];
  surcharges: { turbo: boolean; noche: boolean; lluvia: boolean; surge: number };
  simDistanceKm: number;
  simWaitMinutes: number;
  notices: PanelTriggerNotice[];
  selectedNoticeId: string;
}

const DRIVERS = ['Kevin Riascos', 'Jhon Mosquera', 'Maryuri Rentería', 'Brayan Cuero'];

const INITIAL_STATE: PanelState = {
  branch: 'Buenaventura',
  zoneFilter: 'Todas',
  orderSearch: '',
  orders: [
    {
      code: 'DMX-4826',
      meta: 'Turbo · Moto · 4,8 km',
      route: 'Pueblo Nuevo → Bellavista',
      payment: 'Cobrar $12.200 en destino',
      age: '9 min',
      zone: 'Isla',
      service: 'encomienda',
      turbo: true,
      status: 'Sin repartidor',
      pin: '6104',
      totalCop: 12200,
    },
    {
      code: 'DMX-4827',
      meta: 'Mandado · Base 15 min · 2,1 km',
      route: 'Centro → Pueblo Nuevo',
      payment: 'Pagado por tarjeta · $7.500',
      age: '2 min',
      zone: 'Isla',
      service: 'mandado',
      status: 'Sin repartidor',
      pin: '3391',
      totalCop: 7500,
    },
    {
      code: 'DMX-4824',
      meta: 'Mensajería · 3,4 km',
      route: 'Terminal Marítimo → Centro',
      payment: 'Wompi aprobado · $8.900',
      age: '4 min',
      zone: 'Isla',
      service: 'mensajeria',
      driver: 'Kevin Hurtado',
      status: 'Buscando',
      pin: '4812',
      totalCop: 8900,
    },
    {
      code: 'DMX-4821',
      meta: 'Domicilio · Turbo',
      route: 'Centro, Cra. 3 #2-10 → Zona Pesquera',
      payment: 'Efectivo contra entrega · $9.400',
      age: '12 min',
      zone: 'Isla',
      service: 'domicilio',
      turbo: true,
      driver: 'Jhon Mosquera',
      status: 'En camino',
      pin: '7390',
      totalCop: 9400,
    },
    {
      code: 'DMX-4819',
      meta: 'Domicilio · 5,2 km',
      route: 'Centro → Independencia',
      payment: 'Efectivo · $11.600',
      age: '17 min',
      zone: 'Continente',
      service: 'domicilio',
      driver: 'Maryuri Angulo',
      status: 'En camino',
      pin: '2904',
      totalCop: 11600,
    },
    {
      code: 'DMX-4818',
      meta: 'Encomienda · 2,4 km',
      route: 'Bellavista → Zona Pesquera',
      payment: 'PIN confirmado · $8.400',
      age: '11:52',
      zone: 'Isla',
      service: 'encomienda',
      driver: 'Carlos Perea',
      status: 'Entregado',
      pin: '9042',
      totalCop: 8400,
    },
    {
      code: 'DMX-4816',
      meta: 'Domicilio · 1,8 km',
      route: 'Centro → Centro',
      payment: 'PIN confirmado · $6.000',
      age: '11:47',
      zone: 'Isla',
      service: 'domicilio',
      driver: 'Sandra Ocoró',
      status: 'Entregado',
      pin: '5180',
      totalCop: 6000,
    },
    {
      code: 'DMX-4815',
      meta: 'Mensajería · 6,0 km',
      route: 'El Piñal → Centro',
      payment: 'PIN confirmado · $14.600',
      age: '11:40',
      zone: 'Isla',
      service: 'mensajeria',
      driver: 'Kevin Riascos',
      status: 'Entregado',
      pin: '7741',
      totalCop: 14600,
    },
  ],
  caliDepartures: [
    {
      id: 'sal-1',
      hora: '5:30 a. m.',
      placa: 'VMQ 735',
      conductor: 'Luis Caicedo',
      ruta: 'a Buenaventura',
      ocupacion: '7 de 11',
      abono30: 490000,
      netoConductor: 441000,
      comisionDomix: 98000,
      estado: 'En ruta',
      dispersado: false,
    },
    {
      id: 'sal-2',
      hora: '2:00 p. m.',
      placa: 'WXK 482',
      conductor: 'Óscar Valencia',
      ruta: 'a Cali',
      ocupacion: '4 de 11',
      abono30: 280000,
      netoConductor: 252000,
      comisionDomix: 56000,
      estado: 'Abordando',
      dispersado: false,
    },
    {
      id: 'sal-3',
      hora: '4:30 p. m.',
      placa: 'SRT 190',
      conductor: 'Nubia Riascos',
      ruta: 'a Cali',
      ocupacion: '9 de 11',
      abono30: 630000,
      netoConductor: 567000,
      comisionDomix: 126000,
      estado: 'Abierta',
      dispersado: false,
    },
    {
      id: 'sal-4',
      hora: '6:00 p. m.',
      placa: 'VMQ 735',
      conductor: 'Luis Caicedo',
      ruta: 'a Cali',
      ocupacion: '0 de 11',
      abono30: 0,
      netoConductor: 0,
      comisionDomix: 0,
      estado: 'Abierta',
      dispersado: false,
    },
  ],
  caliParcels: [
    {
      guia: 'ENC-4F81',
      destinatario: 'Ferretería La Quinta, Cali',
      medidas: '40 × 30 × 30 cm, 8 kg',
      cobro: 32000,
      domix30: 9600,
      estado: 'A bordo',
    },
    {
      guia: 'ENC-4F7C',
      destinatario: 'Diana Cuero, Cali',
      medidas: '60 × 40 × 35 cm, 14 kg',
      cobro: 33500,
      domix30: 10100,
      estado: 'A bordo',
    },
  ],
  masivaBatches: [
    {
      id: 'MAS-9C40B7',
      empresa: 'Variedades del Pacífico',
      titulo: 'Hoy, 8 a 12 · 24 entregas',
      entregas: 24,
      completadas: 18,
      tarifaUnidad: 4000,
      estado: 'En reparto',
      zona: 'Centro · Bellavista',
    },
    {
      id: 'MAS-9C3F12',
      empresa: 'Ferretería El Puerto',
      titulo: 'Hoy, 10 a 14 · 4 entregas',
      entregas: 4,
      completadas: 4,
      tarifaUnidad: 4500,
      estado: 'Completado',
      zona: 'El Piñal · Cascajal',
    },
    {
      id: 'MAS-9C5A08',
      empresa: 'Tienda Mar y Sol',
      titulo: 'Mañana, 8 a 12 · 8 entregas',
      entregas: 8,
      completadas: 2,
      tarifaUnidad: 5000,
      estado: 'Programado',
      zona: 'Continente · Independencia',
    },
  ],
  threads: [
    {
      id: 'thr-lm',
      initials: 'LM',
      name: 'Leidy Montaño',
      phone: '316 402 8819',
      time: '11:24',
      preview: 'Necesito un mandado en Supermercados Olímpica hasta Bellavista…',
      unread: true,
      aiDraft:
        '¡Hola Leidy! Claro, tu mandado desde Olímpica a Bellavista tiene base de $5.000 (incluye 15 min de compra gratis) + $1.200/km. ¿Confirmamos recogida ahora?',
      parsedPickup: 'Olímpica Centro, Buenaventura',
      parsedDropoff: 'Bellavista Mz 4 Casa 12',
      parsedService: 'mandado',
      messages: [
        {
          from: 'cliente',
          text: 'Hola, necesito un mandado en Olímpica del Centro hasta Bellavista, son 4 cosas pequeñas.',
          time: '11:24',
        },
      ],
    },
    {
      id: 'thr-wp',
      initials: 'WP',
      name: 'Wilson Perea',
      phone: '315 889 1022',
      time: '11:18',
      preview: 'Buenas, cuánto sale el pasaje a Cali hoy a las 4:30 pm?',
      unread: true,
      aiDraft:
        'Hola Wilson, tenemos salida a Cali hoy a las 4:30 p. m. por $70.000 el puesto en placa blanca. Separas con el 30% ($21.000) por Wompi o Nequi.',
      parsedPickup: 'Muelle El Piñal, Buenaventura',
      parsedDropoff: 'Terminal de Cali',
      parsedService: 'mensajeria',
      messages: [
        {
          from: 'cliente',
          text: 'Buenas, cuánto sale el pasaje a Cali hoy a las 4:30 pm? Quiero 2 puestos.',
          time: '11:18',
        },
      ],
    },
    {
      id: 'thr-fc',
      initials: 'FC',
      name: 'Farmacia Centro',
      phone: '318 704 3301',
      time: '11:05',
      preview: 'Recoger bolsa sellada en Calle 2 para entregar en Clínica Santa Sofía…',
      unread: true,
      aiDraft:
        'Listo Farmacia Centro, ya creamos el despacho prioritario desde Calle 2 a Clínica Santa Sofía por $8.400. En 3 min asignamos repartidor.',
      parsedPickup: 'Farmacia Centro, Calle 2 #3-14',
      parsedDropoff: 'Clínica Santa Sofía',
      parsedService: 'domicilio',
      messages: [
        {
          from: 'cliente',
          text: 'Recoger bolsa sellada en Calle 2 para entregar urgente en Clínica Santa Sofía.',
          time: '11:05',
        },
      ],
    },
    {
      id: 'thr-ra',
      initials: 'RA',
      name: 'Rosa Angulo',
      phone: '312 511 9480',
      time: '10:51',
      preview: 'Gracias, ya llegó Kevin con el pedido completo.',
      unread: false,
      aiDraft: '¡Con gusto Rosa! Cualquier otro envío estamos a un mensaje en Domix.',
      parsedPickup: 'Centro Comercial Viva',
      parsedDropoff: 'Las Palmas Cra 10',
      parsedService: 'domicilio',
      messages: [
        { from: 'cliente', text: 'Gracias, ya llegó Kevin con el pedido completo.', time: '10:51' },
      ],
    },
    {
      id: 'thr-cv',
      initials: 'CV',
      name: 'Carlos Viáfara',
      phone: '320 671 2245',
      time: '10:33',
      preview: 'Me envías el código de mi encomienda a Cali?',
      unread: false,
      aiDraft: 'Hola Carlos, tu guía es ENC-4F81, ya va a bordo hacia Cali.',
      parsedPickup: 'Buenaventura',
      parsedDropoff: 'Ferretería La Quinta, Cali',
      parsedService: 'mensajeria',
      messages: [
        { from: 'cliente', text: 'Me envías el código de mi encomienda a Cali?', time: '10:33' },
      ],
    },
  ],
  selectedThreadId: 'thr-lm',
  onlyUnreadThreads: false,
  applicants: [
    {
      id: 'sol-1',
      initials: 'NA',
      name: 'Nelson Asprilla',
      vehicle: 'Moto · Bajaj Boxer 150',
      phone: '317 440 8821',
      zone: 'Isla y Continente',
      plate: 'QRT 84F',
      submittedAt: 'Hoy 9:40 a. m.',
      note: '2 años haciendo mensajería en Buenaventura. Nequi activo.',
      status: 'pendiente',
      docs: [
        { key: 'cedula', label: 'Cédula', detail: '1.111.792.410 · Vigente', verified: true },
        { key: 'licencia', label: 'Licencia A2', detail: 'Vence mar 2028', verified: true },
        { key: 'soat', label: 'SOAT', detail: 'Vigente dic 2027', verified: true },
        { key: 'tecno', label: 'Tecnomecánica', detail: 'Aprobada oct 2027', verified: false },
        { key: 'foto', label: 'Foto vehículo', detail: 'Placa visible QRT 84F', verified: true },
        { key: 'nequi', label: 'Cuenta Nequi', detail: '317 440 8821 verificada', verified: true },
      ],
    },
    {
      id: 'sol-2',
      initials: 'DR',
      name: 'Deisy Rentería',
      vehicle: 'Moto · Yamaha NMAX',
      phone: '315 219 0477',
      zone: 'Centro · Bellavista',
      plate: 'KLM 12G',
      submittedAt: 'Hoy 8:55 a. m.',
      note: 'Disponible tiempo completo desde las 7 a. m.',
      status: 'pendiente',
      docs: [
        { key: 'cedula', label: 'Cédula', detail: '1.111.812.309 · Vigente', verified: true },
        { key: 'licencia', label: 'Licencia A2', detail: 'Vence ago 2029', verified: true },
        { key: 'soat', label: 'SOAT', detail: 'Por validar PDF', verified: false },
        { key: 'tecno', label: 'Tecnomecánica', detail: 'Vigente', verified: true },
        { key: 'foto', label: 'Foto vehículo', detail: 'Frontal + trasera', verified: true },
        { key: 'nequi', label: 'Cuenta Nequi', detail: '315 219 0477', verified: true },
      ],
    },
    {
      id: 'sol-3',
      initials: 'JH',
      name: 'Jairo Hinestroza',
      vehicle: 'Placa blanca · Renault Duster',
      phone: '310 558 1903',
      zone: 'Ruta Buenaventura ↔ Cali',
      plate: 'WXP 309',
      submittedAt: 'Ayer 6:12 p. m.',
      note: 'Aire acondicionado, 4 puestos, experiencia en carga liviana.',
      status: 'pendiente',
      docs: [
        { key: 'cedula', label: 'Cédula', detail: '16.942.104 · Vigente', verified: true },
        {
          key: 'licencia',
          label: 'Licencia C1',
          detail: 'Servicio público al día',
          verified: true,
        },
        { key: 'soat', label: 'SOAT', detail: 'Vigente feb 2028', verified: true },
        { key: 'tecno', label: 'Tecnomecánica', detail: 'Vigente ene 2028', verified: true },
        { key: 'foto', label: 'Foto vehículo', detail: 'Placa blanca WXP 309', verified: true },
        { key: 'nequi', label: 'Cuenta Nequi', detail: '310 558 1903', verified: false },
      ],
    },
    {
      id: 'sol-4',
      initials: 'AC',
      name: 'Ana Lucía Campaz',
      vehicle: 'Placa blanca · Kia Sportage',
      phone: '314 990 1266',
      zone: 'Ruta Buenaventura ↔ Cali',
      plate: 'VMT 614',
      submittedAt: 'Ayer 4:05 p. m.',
      note: 'Salidas diarias 6 a. m. desde El Piñal.',
      status: 'pendiente',
      docs: [
        { key: 'cedula', label: 'Cédula', detail: '66.740.812 · Vigente', verified: true },
        {
          key: 'licencia',
          label: 'Licencia C1',
          detail: 'Servicio público al día',
          verified: true,
        },
        { key: 'soat', label: 'SOAT', detail: 'Vigente nov 2027', verified: true },
        { key: 'tecno', label: 'Tecnomecánica', detail: 'Pendiente revisión', verified: false },
        { key: 'foto', label: 'Foto vehículo', detail: 'Interior y baúl ok', verified: true },
        { key: 'nequi', label: 'Cuenta Nequi', detail: '314 990 1266', verified: true },
      ],
    },
  ],
  selectedApplicantId: 'sol-1',
  payouts: [
    {
      id: 'pay-1',
      courierId: 'cour-luis',
      conductor: 'Luis Caicedo',
      role: 'Placa blanca · VMQ 735',
      cuenta: 'Bancolombia',
      servicio: 'Salida 5:30 a. m. · abono 30% menos 10% Domix',
      vence: '9 h',
      urgente: true,
      monto: 98000,
      dispersado: false,
    },
    {
      id: 'pay-2',
      courierId: 'cour-maryuri',
      conductor: 'Maryuri Angulo',
      role: 'Moto · Domicilios y Mandados',
      cuenta: 'Daviplata',
      servicio: 'Entregas pagadas con tarjeta',
      vence: '14 h',
      urgente: true,
      monto: 76300,
      dispersado: false,
    },
    {
      id: 'pay-3',
      courierId: 'cour-jhon',
      conductor: 'Jhon Mosquera',
      role: 'Moto · Domicilios',
      cuenta: 'Nequi',
      servicio: 'Corte semanal entregas',
      vence: '26 h',
      urgente: false,
      monto: 98200,
      dispersado: false,
    },
    {
      id: 'pay-4',
      courierId: 'cour-kevin',
      conductor: 'Kevin Hurtado',
      role: 'Moto · Mensajería',
      cuenta: 'Nequi',
      servicio: 'Corte semanal + bonos',
      vence: '31 h',
      urgente: false,
      monto: 54900,
      dispersado: false,
    },
  ],
  walletTargets: [
    { id: 'w-yuli', name: 'Yuli Riascos', kind: 'cliente', phone: '3157924906', balance: 45000 },
    {
      id: 'w-kevin',
      name: 'Kevin Hurtado',
      kind: 'repartidor',
      phone: '3159201184',
      balance: 142000,
    },
    { id: 'w-leidy', name: 'Leidy Montaño', kind: 'cliente', phone: '3164028819', balance: 8000 },
    { id: 'w-luis', name: 'Luis Caicedo', kind: 'repartidor', phone: '3168042210', balance: 98000 },
  ],
  selectedWalletId: 'w-yuli',
  walletQuery: 'Yuli',
  team: [
    {
      id: 'usr-manuelle',
      initials: 'MA',
      name: 'Manuelle Arboleda',
      usuario: 'manuelle',
      rol: 'Super admin',
      sede: 'Buenaventura · Cali',
      active: true,
      lastAccess: 'En línea ahora',
    },
    {
      id: 'usr-valeria',
      initials: 'VG',
      name: 'Valeria Gómez',
      usuario: 'practicante1',
      rol: 'Practicante',
      sede: 'Buenaventura',
      active: true,
      lastAccess: 'Hoy 10:12 a. m.',
    },
    {
      id: 'usr-camila',
      initials: 'CR',
      name: 'Camila Riascos',
      usuario: 'practicante2',
      rol: 'Practicante',
      sede: 'Cali',
      active: false,
      lastAccess: 'Pendiente de activar',
    },
  ],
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
      title: 'Pedido asignado al cliente',
      subtitle: 'Se envía al aceptar el repartidor',
      active: true,
      channel: 'WhatsApp',
      template:
        'Hola {Nombre}, {Repartidor} ya recogió tu pedido en Domix y llega en aprox {Minutos} min. Entrega con PIN {PIN}.',
    },
    {
      id: 'av-2',
      title: 'Llegada a domicilio con PIN',
      subtitle: 'Cuando el conductor entra a 120 m',
      active: true,
      channel: 'SMS',
      template:
        'Domix: {Repartidor} está afuera de tu dirección. Tu PIN de entrega segura es {PIN}.',
    },
    {
      id: 'av-3',
      title: 'Recordatorio salida Cali',
      subtitle: '30 min antes de salir del Piñal o Terminal',
      active: true,
      channel: 'WhatsApp',
      template:
        'Hola {Nombre}, tu placa blanca {Placa} con {Repartidor} sale en {Minutos} min. Presenta tu ticket Domix.',
    },
    {
      id: 'av-4',
      title: 'Mandado excede 15 min incluidos',
      subtitle: 'Aviso transparente al cliente sobre espera extra',
      active: true,
      channel: 'Push',
      template:
        'Tu repartidor {Repartidor} lleva {Minutos} min en la fila/compra. Después de 15 min corre espera de $250/min.',
    },
    {
      id: 'av-5',
      title: 'Pago 48h y Reto Express',
      subtitle: 'Confirmación Nequi / Daviplata + avance 65 o 73 viajes',
      active: true,
      channel: 'WhatsApp',
      template:
        'Domix te transfirió tu liquidación por placa {Placa} y actualizó tu avance en el Reto Express de 4 días.',
    },
    {
      id: 'av-6',
      title: 'Banner Carrusel · Top 3 y Puntos Domix',
      subtitle: 'Carrusel rotativo mensual + canje de Puntos Domix a Wallet',
      active: true,
      channel: 'Push',
      template:
        '¡Felicidades Top 3 repartidores del mes y ganadores de Puntos Domix en Buenaventura y Cali!',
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

export function getPanelDrivers(): readonly string[] {
  return DRIVERS;
}

export function getPanelBadges(s: PanelState) {
  const liveOrders = s.orders.filter((o) => o.status !== 'Entregado').length;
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
  assignOrder(code: string, driver: string) {
    updateState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.code === code ? { ...o, driver, status: 'Recogiendo', age: 'Asignado recién' } : o,
      ),
    }));
  },
  assignAllUnassigned(driver: string) {
    updateState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.status === 'Sin repartidor'
          ? { ...o, driver, status: 'Recogiendo', age: 'Asignado recién' }
          : o,
      ),
    }));
  },
  advanceOrder(code: string) {
    updateState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.code !== code) return o;
        if (o.status === 'Buscando' || o.status === 'Recogiendo') {
          return { ...o, status: 'En camino' };
        }
        if (o.status === 'En camino') {
          return { ...o, status: 'Entregado', age: 'Entregado ahora' };
        }
        return o;
      }),
    }));
  },
  async createOrder(input: {
    origin: string;
    destination: string;
    service: PanelOrder['service'];
    zone: 'Isla' | 'Continente';
    phone: string;
    totalCop: number;
    driver?: string;
  }): Promise<PanelOrder> {
    const code = `DMX-${4828 + state.orders.length}`;
    const order: PanelOrder = {
      code,
      meta: `Moto · ${input.service} · recién creado`,
      route: `${input.origin} → ${input.destination}`,
      payment: `Cobro ${copFormatter(input.totalCop)} · Tel ${input.phone || '3157924906'}`,
      age: 'hace instantes',
      zone: input.zone,
      service: input.service,
      driver: input.driver || undefined,
      status: input.driver ? 'Recogiendo' : 'Sin repartidor',
      pin: String(Math.floor(1000 + Math.random() * 8999)),
      totalCop: input.totalCop,
    };
    updateState((prev) => ({ ...prev, orders: [order, ...prev.orders] }));
    void crearSolicitud({
      service_type: input.service,
      contact_name: 'Pedido desde Panel',
      contact_phone: input.phone || '3157924906',
      pickup_address: input.origin,
      dropoff_address: input.destination,
      pickup_lat: state.branch === 'Cali' ? 3.4516 : 3.8801,
      pickup_lon: state.branch === 'Cali' ? -76.532 : -77.0312,
      dropoff_lat: state.branch === 'Cali' ? 3.4568 : 3.888,
      dropoff_lon: state.branch === 'Cali' ? -76.5247 : -77.018,
      distance_km: 3.5,
      eta_minutes: 18,
      price: input.totalCop,
      payment_method: 'cash',
    }).catch(() => undefined);
    return order;
  },
  async createCaliDeparture(input: {
    hora: string;
    placa: string;
    conductor: string;
    ruta: string;
    cupos: number;
  }) {
    const item: PanelCaliDeparture = {
      id: `sal-${Date.now()}`,
      hora: input.hora,
      placa: input.placa.toUpperCase(),
      conductor: input.conductor,
      ruta: input.ruta,
      ocupacion: `0 de ${input.cupos}`,
      abono30: 0,
      netoConductor: 0,
      comisionDomix: 0,
      estado: 'Abierta',
      dispersado: false,
    };
    updateState((prev) => ({ ...prev, caliDepartures: [item, ...prev.caliDepartures] }));
    void caliProgramarMiSalida(input).catch(() => undefined);
    return item;
  },
  async createCaliParcel(input: { destinatario: string; medidas: string; cobro: number }) {
    const item: PanelCaliParcel = {
      guia: `ENC-${Math.floor(5000 + Math.random() * 4999)}`,
      destinatario: input.destinatario,
      medidas: input.medidas,
      cobro: input.cobro,
      domix30: Math.round(input.cobro * 0.3),
      estado: 'Recibida',
    };
    updateState((prev) => ({ ...prev, caliParcels: [item, ...prev.caliParcels] }));
    void caliCrearEncomienda(input).catch(() => undefined);
    return item;
  },
  async dispersarCaliDriver(id: string) {
    const target = state.caliDepartures.find((d) => d.id === id);
    updateState((prev) => ({
      ...prev,
      caliDepartures: prev.caliDepartures.map((d) =>
        d.id === id ? { ...d, dispersado: true } : d,
      ),
    }));
    if (target) {
      void registrarDispersion48h(
        target.id,
        target.netoConductor,
        `CALI-${target.placa.replace(/\s+/g, '')}`,
        'Liquidación salida placa blanca',
      ).catch(() => undefined);
    }
  },
  async createMasivaBatch(input: {
    empresa: string;
    titulo: string;
    entregas: number;
    zona: string;
  }) {
    const unit = input.entregas >= 20 ? 4000 : input.entregas >= 10 ? 4500 : 5000;
    const item: PanelMasivaBatch = {
      id: `LOT-${206 + state.masivaBatches.length}`,
      empresa: input.empresa,
      titulo: `${input.titulo} · ${input.entregas} entregas`,
      entregas: input.entregas,
      completadas: 0,
      tarifaUnidad: unit,
      estado: 'Programado',
      zona: input.zona,
    };
    updateState((prev) => ({ ...prev, masivaBatches: [item, ...prev.masivaBatches] }));
    void crearEntregaMasiva(input).catch(() => undefined);
    return item;
  },
  selectThread(selectedThreadId: string) {
    updateState((prev) => ({ ...prev, selectedThreadId }));
  },
  toggleOnlyUnreadThreads() {
    updateState((prev) => ({ ...prev, onlyUnreadThreads: !prev.onlyUnreadThreads }));
  },
  sendThreadReply(id: string, text: string) {
    const clean = text.trim();
    if (!clean) return;
    const now = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
    updateState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === id
          ? {
              ...t,
              unread: false,
              preview: `Tú: ${clean}`,
              time: now,
              messages: [...t.messages, { from: 'agente', text: clean, time: now }],
            }
          : t,
      ),
    }));
  },
  regenerateThreadDraft(id: string) {
    updateState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) => {
        if (t.id !== id) return t;
        const serviceNote =
          t.parsedService === 'mandado'
            ? 'Base $5.000 (incluye 15 min) + $1.200/km y $250/min extra.'
            : 'Tarifa urbana desde $6.000 con seguimiento en vivo.';
        return {
          ...t,
          aiDraft: `Hola ${t.name.split(' ')[0]}, confirmamos recogida en ${t.parsedPickup} hacia ${t.parsedDropoff}. ${serviceNote} ¿Lo despacho ahora?`,
        };
      }),
    }));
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
    updateState((prev) => ({
      ...prev,
      applicants: prev.applicants.map((a) =>
        a.id === applicantId
          ? { ...a, status: decision, note: reason ? `Motivo: ${reason}` : a.note }
          : a,
      ),
    }));
    if (decision === 'aprobado') {
      void aprobarSolicitudConductor(applicantId).catch(() => undefined);
    } else {
      void rechazarSolicitudConductor(applicantId, reason || 'Documentación pendiente').catch(
        () => undefined,
      );
    }
  },
  async dispersarPayout(id: string, referencia?: string) {
    const p = state.payouts.find((item) => item.id === id);
    const ref = referencia?.trim() || `NEQ-${Math.floor(100000 + Math.random() * 899999)}`;
    updateState((prev) => ({
      ...prev,
      payouts: prev.payouts.map((item) =>
        item.id === id ? { ...item, dispersado: true, referencia: ref } : item,
      ),
    }));
    if (p) {
      void registrarDispersion48h(p.courierId, p.monto, ref, p.servicio).catch(() => undefined);
    }
  },
  async dispersarVencidos() {
    const targets = state.payouts.filter((p) => !p.dispersado && p.urgente);
    const ref = `LOTE-48H-${Date.now().toString().slice(-4)}`;
    updateState((prev) => ({
      ...prev,
      payouts: prev.payouts.map((p) =>
        !p.dispersado && p.urgente ? { ...p, dispersado: true, referencia: ref } : p,
      ),
    }));
    for (const p of targets) {
      void registrarDispersion48h(p.courierId, p.monto, ref, p.servicio).catch(() => undefined);
    }
    return targets.length;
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
    if (walletQuery.trim().length >= 3) {
      void buscarDestinatariosSaldo(walletQuery).catch(() => undefined);
    }
  },
  selectWalletTarget(selectedWalletId: string) {
    updateState((prev) => ({ ...prev, selectedWalletId }));
  },
  async applyWalletAdjustment(targetId: string, monto: number, motivo: string) {
    const target = state.walletTargets.find((w) => w.id === targetId);
    if (!target || !Number.isFinite(monto) || monto === 0) return null;
    updateState((prev) => ({
      ...prev,
      walletTargets: prev.walletTargets.map((w) =>
        w.id === targetId ? { ...w, balance: Math.max(0, w.balance + monto) } : w,
      ),
    }));
    if (target.kind === 'repartidor') {
      void ajustarSaldo(target.id, monto, motivo || 'Ajuste desde panel').catch(() => undefined);
    } else {
      void ajustarSaldoCliente(
        target.phone,
        target.name,
        monto,
        motivo || 'Bono desde panel',
      ).catch(() => undefined);
    }
    return { ...target, balance: Math.max(0, target.balance + monto) };
  },
  updateRateField(
    key: PanelRateRow['key'],
    field: keyof Omit<PanelRateRow, 'key' | 'label' | 'sublabel'>,
    value: number,
  ) {
    updateState((prev) => ({
      ...prev,
      rates: prev.rates.map((r) => (r.key === key ? { ...r, [field]: Math.max(0, value) } : r)),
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
    void guardarTarifasSede(state.branch.toLowerCase(), {
      rules,
      surcharges: state.surcharges,
    }).catch(() => undefined);
  },
  selectNotice(selectedNoticeId: string) {
    updateState((prev) => ({ ...prev, selectedNoticeId }));
  },
  toggleNoticeActive(id: string) {
    updateState((prev) => ({
      ...prev,
      notices: prev.notices.map((n) => (n.id === id ? { ...n, active: !n.active } : n)),
    }));
  },
  updateNoticeTemplate(id: string, template: string) {
    updateState((prev) => ({
      ...prev,
      notices: prev.notices.map((n) => (n.id === id ? { ...n, template } : n)),
    }));
  },
  addNotice(title: string, channel: PanelTriggerNotice['channel'], template: string) {
    const item: PanelTriggerNotice = {
      id: `av-${Date.now()}`,
      title,
      subtitle: 'Disparador personalizado desde Panel',
      active: true,
      channel,
      template,
    };
    updateState((prev) => ({
      ...prev,
      notices: [...prev.notices, item],
      selectedNoticeId: item.id,
    }));
    return item;
  },
  async createTeamMember(input: {
    name: string;
    usuario: string;
    clave: string;
    sede: string;
    rol: PanelTeamMember['rol'];
  }) {
    const initials = input.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
    const member: PanelTeamMember = {
      id: `usr-${Date.now()}`,
      initials: initials || 'DX',
      name: input.name,
      usuario: input.usuario,
      rol: input.rol,
      sede: input.sede,
      active: true,
      lastAccess: 'Creada recién',
    };
    updateState((prev) => ({ ...prev, team: [...prev.team, member] }));
    const [firstName, ...rest] = input.name.trim().split(/\s+/);
    void crearCuentaPanel({
      p_nombre: firstName || input.name,
      p_apellido: rest.join(' ') || 'Domix',
      p_celular: '3157924906',
      p_correo: `${input.usuario}@domixmensajeria.com`,
      p_clave: input.clave,
      p_rol: input.rol === 'Practicante' ? 'coordinador' : 'admin',
    }).catch(() => undefined);
    return member;
  },
  async toggleTeamActive(id: string) {
    const member = state.team.find((m) => m.id === id);
    if (!member) return null;
    const nextActive = !member.active;
    updateState((prev) => ({
      ...prev,
      team: prev.team.map((m) =>
        m.id === id
          ? { ...m, active: nextActive, lastAccess: nextActive ? 'Activa ahora' : 'Desactivada' }
          : m,
      ),
    }));
    void toggleUsuarioPanel(id, nextActive).catch(() => undefined);
    return nextActive;
  },
  async changeTeamPassword(id: string, clave: string) {
    void adminAsignarClave(id, clave).catch(() => undefined);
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
