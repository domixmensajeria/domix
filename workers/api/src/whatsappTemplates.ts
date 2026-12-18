/**
 * Catálogo completo de plantillas Meta WhatsApp Cloud API para Domix Mensajería:
 * - 1 plantilla AUTHENTICATION (`domix_otp_verificacion`) para OTP de acceso y validación.
 * - 16 plantillas UTILITY cubriendo Tracking, Mandados, Recargas Wallet Wompi, Retiros,
 *   Bonos/Puntos Domix, Viajes y Encomiendas Cali, Registro de Conductores, Bodegaje B2B
 *   y Recordatorios operativos.
 *
 * Cumplimiento Meta Cloud API:
 * - Ninguna plantilla UTILITY inicia ni termina con variables {{N}}.
 * - Sin redacción promocional en UTILITY (solo información operativa y transaccional).
 * - Todo parámetro es sanitizado contra vacíos, saltos de línea o espacios múltiples.
 */

export const META_GRAPH_VERSION = 'v21.0';
export const DEFAULT_META_APP_ID = '2070877146950875';
export const DEFAULT_WHATSAPP_WABA_ID = '2748057355667871';
export const DEFAULT_WHATSAPP_PHONE_NUMBER_ID = '1423563494182012';

export type WhatsAppTemplateName =
  | 'domix_otp_verificacion'
  | 'domix_pedido_confirmado_pin'
  | 'domix_conductor_asignado'
  | 'domix_tracking_estado'
  | 'domix_servicio_entregado'
  | 'domix_wallet_recarga_aprobada'
  | 'domix_wallet_recarga_rechazada'
  | 'domix_pago_servicio_confirmado'
  | 'domix_retiro_resuelto'
  | 'domix_wallet_bono_acreditado'
  | 'domix_cali_reserva_confirmada'
  | 'domix_cali_encomienda_estado'
  | 'domix_cali_recordatorio_salida'
  | 'domix_conductor_aprobado'
  | 'domix_conductor_accion_requerida'
  | 'domix_almacenamiento_ingreso'
  | 'domix_recordatorio_domix';

export type MetaTemplateCreateComponent =
  | {
      type: 'HEADER';
      format: 'TEXT';
      text: string;
    }
  | {
      type: 'BODY';
      text?: string;
      add_security_recommendation?: boolean;
      example?: {
        body_text: string[][];
      };
    }
  | {
      type: 'FOOTER';
      text?: string;
      code_expiration_minutes?: number;
    }
  | {
      type: 'BUTTONS';
      buttons: Array<{
        type: 'OTP';
        otp_type: 'COPY_CODE';
        text?: string;
      }>;
    };

export interface WhatsAppTemplateDefinition {
  name: WhatsAppTemplateName;
  category: 'AUTHENTICATION' | 'UTILITY';
  language: 'es';
  description: string;
  paramNames: string[];
  headerText?: string;
  bodyText: string;
  footerText?: string;
  codeExpirationMinutes?: number;
  exampleParams: string[];
  renderSms: (params: string[]) => string;
  emailSubject: (params: string[]) => string;
  renderEmailBody: (params: string[]) => {
    eyebrow: string;
    title: string;
    summary: string;
    ctaLabel?: string;
    ctaUrl?: string;
  };
}

/**
 * Meta Cloud rechaza parámetros vacíos, saltos de línea o más de 4 espacios seguidos.
 */
export function sanitizeTemplateParam(value: unknown, fallback = 'Domix', maxLen = 120): string {
  const cleaned = String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

const FOOTER_DOMIX = 'Domix Mensajeria S.A.S.';

export const WHATSAPP_TEMPLATES: Record<WhatsAppTemplateName, WhatsAppTemplateDefinition> = {
  domix_otp_verificacion: {
    name: 'domix_otp_verificacion',
    category: 'AUTHENTICATION',
    language: 'es',
    description:
      'Codigo OTP de 6 digitos para acceso y verificacion telefonica de clientes y conductores.',
    paramNames: ['codigo'],
    bodyText: '{{1}} es tu codigo de verificacion para Domix Mensajeria.',
    codeExpirationMinutes: 10,
    exampleParams: ['482910'],
    renderSms: ([codigo]) =>
      `${codigo} es tu codigo de Domix. Vence en 10 minutos. No lo compartas con nadie.\n\n@domixmensajeria.com #${codigo}`,
    emailSubject: ([codigo]) => `Tu codigo de verificacion Domix: ${codigo}`,
    renderEmailBody: ([codigo]) => ({
      eyebrow: 'Verificacion de seguridad',
      title: `Codigo: ${codigo}`,
      summary:
        'Usa este código de un solo uso para confirmar tu acceso en Domix. Vence en 10 minutos y nadie de nuestro equipo te lo pedirá.',
    }),
  },

  domix_pedido_confirmado_pin: {
    name: 'domix_pedido_confirmado_pin',
    category: 'UTILITY',
    language: 'es',
    description:
      'Confirmacion de servicio urbano o mandado con total y PIN de seguridad de entrega.',
    paramNames: ['tracking_code', 'total_cop', 'pin_entrega', 'tracking_url'],
    headerText: 'Pedido confirmado en Domix',
    bodyText:
      'Hola, tu servicio #{{1}} quedo confirmado por valor de {{2}}. La referencia asignada para la entrega es {{3}}. Consulta el estado en {{4}} cuando lo necesites.',
    footerText: FOOTER_DOMIX,
    exampleParams: [
      'DX-4821',
      '$13.600',
      '4829',
      'https://domixmensajeria.com/seguimiento/DX-4821',
    ],
    renderSms: ([code, total, pin, url]) =>
      `Domix: Servicio #${code} confirmado por ${total}. Tu PIN de entrega es ${pin}. Seguimiento: ${url}`,
    emailSubject: ([code, total]) => `Pedido #${code} confirmado · ${total} · PIN ${code}`,
    renderEmailBody: ([code, total, pin, url]) => ({
      eyebrow: 'Pedido confirmado',
      title: `Servicio #${code}`,
      summary: `Confirmamos tu servicio por valor de ${total}. Entrega el PIN ${pin} únicamente al repartidor al recibir tu pedido.`,
      ctaLabel: 'Seguir pedido en vivo',
      ctaUrl: url,
    }),
  },

  domix_conductor_asignado: {
    name: 'domix_conductor_asignado',
    category: 'UTILITY',
    language: 'es',
    description: 'Aviso al cliente cuando un repartidor o taxista toma el servicio.',
    paramNames: ['tracking_code', 'driver_name', 'vehicle_info', 'tracking_url'],
    headerText: 'Domiciliario asignado',
    bodyText:
      'Tu servicio #{{1}} fue asignado a {{2}} ({{3}}) y ya esta en curso. Sigue tu recorrido en tiempo real desde {{4}} en la app.',
    footerText: FOOTER_DOMIX,
    exampleParams: [
      'DX-4821',
      'Carlos Riascos',
      'Moto ABC12D',
      'https://domixmensajeria.com/seguimiento/DX-4821',
    ],
    renderSms: ([code, driver, vehicle, url]) =>
      `Domix: Tu servicio #${code} fue asignado a ${driver} (${vehicle}). Sigue la ruta: ${url}`,
    emailSubject: ([code, driver]) => `Conductor asignado a tu servicio #${code}: ${driver}`,
    renderEmailBody: ([code, driver, vehicle, url]) => ({
      eyebrow: 'Repartidor en camino',
      title: `Servicio #${code} asignado`,
      summary: `${driver} (${vehicle}) ya tomó tu servicio. Puedes seguir su ubicación en vivo y escribir por el chat interno.`,
      ctaLabel: 'Ver recorrido en vivo',
      ctaUrl: url,
    }),
  },

  domix_tracking_estado: {
    name: 'domix_tracking_estado',
    category: 'UTILITY',
    language: 'es',
    description:
      'Actualizaciones intermedias de tracking (en punto de compra, recogido, en ruta o proximo a llegar).',
    paramNames: ['tracking_code', 'status_label', 'status_detail', 'tracking_url'],
    headerText: 'Actualizacion de tu servicio',
    bodyText:
      'Tu servicio #{{1}} cambio al estado {{2}}: {{3}}. Revisa el mapa y los detalles actualizados en {{4}} en tiempo real.',
    footerText: FOOTER_DOMIX,
    exampleParams: [
      'DX-4821',
      'En camino al destino',
      'El repartidor ya recogio tu paquete y avanza hacia tu direccion',
      'https://domixmensajeria.com/seguimiento/DX-4821',
    ],
    renderSms: ([code, status, detail, url]) =>
      `Domix #${code} (${status}): ${detail}. Seguimiento: ${url}`,
    emailSubject: ([code, status]) => `Servicio #${code}: ${status}`,
    renderEmailBody: ([code, status, detail, url]) => ({
      eyebrow: 'Seguimiento en vivo',
      title: `#${code} · ${status}`,
      summary: detail ?? '',
      ctaLabel: 'Abrir seguimiento',
      ctaUrl: url,
    }),
  },

  domix_servicio_entregado: {
    name: 'domix_servicio_entregado',
    category: 'UTILITY',
    language: 'es',
    description: 'Comprobante y recibo digital al completarse un servicio urbano o mandado.',
    paramNames: ['tracking_code', 'total_cop', 'receipt_url'],
    headerText: 'Servicio completado',
    bodyText:
      'Confirmamos la entrega de tu servicio #{{1}} por un valor total de {{2}}. Consulta el comprobante digital en {{3}} cuando desees.',
    footerText: FOOTER_DOMIX,
    exampleParams: ['DX-4821', '$13.600', 'https://domixmensajeria.com/seguimiento/DX-4821'],
    renderSms: ([code, total, url]) =>
      `Domix: Tu servicio #${code} fue entregado (${total}). Recibo digital: ${url}`,
    emailSubject: ([code, total]) => `Tu viaje con Domix · ${total} · #${code}`,
    renderEmailBody: ([code, total, url]) => ({
      eyebrow: 'Servicio completado',
      title: `Recibo #${code}`,
      summary: `Tu servicio fue completado exitosamente por valor total de ${total}.`,
      ctaLabel: 'Ver recibo en Domix',
      ctaUrl: url,
    }),
  },

  domix_wallet_recarga_aprobada: {
    name: 'domix_wallet_recarga_aprobada',
    category: 'UTILITY',
    language: 'es',
    description:
      'Confirmacion de recarga de billetera Wallet aprobada por Wompi para clientes o conductores.',
    paramNames: ['account_name', 'amount_cop', 'reference_code', 'portal_url'],
    headerText: 'Recarga de billetera aprobada',
    bodyText:
      'Hola {{1}}, tu recarga de billetera por {{2}} bajo la referencia {{3}} fue aprobada correctamente. Ya puedes ver tu saldo disponible en {{4}} para usar tus servicios.',
    footerText: FOOTER_DOMIX,
    exampleParams: ['Carlos', '$50.000', 'DXC-9A12F3B4', 'https://domixmensajeria.com/cuenta'],
    renderSms: ([name, amount, ref, url]) =>
      `Domix Wallet: Hola ${name}, recarga aprobada por ${amount} (Ref ${ref}). Tu saldo ya esta disponible en ${url}`,
    emailSubject: ([, amount, ref]) => `Recarga aprobada en Domix Wallet · ${amount} · ${ref}`,
    renderEmailBody: ([name, amount, ref, url]) => ({
      eyebrow: 'Billetera Domix',
      title: `Recarga acreditada: ${amount}`,
      summary: `Hola ${name}, acreditamos tu recarga por ${amount} con referencia ${ref} mediante Wompi.`,
      ctaLabel: 'Ver mi billetera',
      ctaUrl: url,
    }),
  },

  domix_wallet_recarga_rechazada: {
    name: 'domix_wallet_recarga_rechazada',
    category: 'UTILITY',
    language: 'es',
    description:
      'Aviso operativo cuando una recarga o pago por Wompi fue rechazado, anulado o fallo.',
    paramNames: ['account_name', 'amount_cop', 'status_reason', 'reference_code'],
    headerText: 'Pago no procesado en Domix',
    bodyText:
      'Hola {{1}}, el intento de pago por {{2}} presento estado {{3}} para la referencia {{4}}. Puedes reintentar con otro medio desde la aplicacion sin cargos aplicados.',
    footerText: FOOTER_DOMIX,
    exampleParams: ['Carlos', '$50.000', 'Rechazado por entidad', 'DXC-9A12F3B4'],
    renderSms: ([name, amount, reason, ref]) =>
      `Domix: Hola ${name}, tu pago por ${amount} (Ref ${ref}) no fue aprobado (${reason}). Puedes reintentarlo en la app.`,
    emailSubject: ([, amount, reason, ref]) => `Pago no aprobado · ${amount} · ${ref} (${reason})`,
    renderEmailBody: ([name, amount, reason, ref]) => ({
      eyebrow: 'Estado de transaccion',
      title: `Pago no aprobado (${ref})`,
      summary: `Hola ${name}, tu intento por ${amount} registró estado "${reason}". No se realizó ningún cobro en tu billetera.`,
      ctaLabel: 'Ir a mi cuenta',
      ctaUrl: 'https://domixmensajeria.com/cuenta',
    }),
  },

  domix_pago_servicio_confirmado: {
    name: 'domix_pago_servicio_confirmado',
    category: 'UTILITY',
    language: 'es',
    description: 'Confirmacion de pago previo obligatorio de un pedido por Wompi o Saldo Domix.',
    paramNames: ['tracking_code', 'amount_cop', 'payment_method', 'pin_or_status'],
    headerText: 'Pago de servicio confirmado',
    bodyText:
      'Confirmamos el pago de tu servicio #{{1}} por {{2}} mediante {{3}}. La referencia registrada para la entrega es {{4}} dentro de la plataforma.',
    footerText: FOOTER_DOMIX,
    exampleParams: ['DX-4821', '$13.600', 'Wompi', 'PIN 4829'],
    renderSms: ([code, amount, method, pin]) =>
      `Domix: Pago de #${code} (${amount}, ${method}) confirmado. Referencia operativa: ${pin}.`,
    emailSubject: ([code, amount]) => `Pago confirmado servicio #${code} · ${amount}`,
    renderEmailBody: ([code, amount, method, pin]) => ({
      eyebrow: 'Pago verificado',
      title: `Servicio #${code} habilitado`,
      summary: `Recibimos tu pago previo de ${amount} vía ${method}. Referencia operativa: ${pin}.`,
      ctaLabel: 'Seguir servicio',
      ctaUrl: `https://domixmensajeria.com/seguimiento/${encodeURIComponent(code ?? '')}`,
    }),
  },

  domix_retiro_resuelto: {
    name: 'domix_retiro_resuelto',
    category: 'UTILITY',
    language: 'es',
    description:
      'Notificacion a conductores/repartidores cuando administracion aprueba o rechaza su retiro.',
    paramNames: ['driver_name', 'amount_cop', 'payout_status', 'reference_note'],
    headerText: 'Estado de retiro Domix',
    bodyText:
      'Hola {{1}}, tu solicitud de retiro por {{2}} fue marcada como {{3}}. Detalle operativo: {{4}} disponible en tu historial de ganancias.',
    footerText: FOOTER_DOMIX,
    exampleParams: ['Carlos', '$120.000', 'Consignado', 'Transferencia Nequi comp. 90218'],
    renderSms: ([name, amount, status, note]) =>
      `Domix Ganancias: Hola ${name}, tu retiro de ${amount} fue ${status}. Detalle: ${note}.`,
    emailSubject: ([, amount, status]) => `Retiro ${status} · ${amount} · Domix`,
    renderEmailBody: ([name, amount, status, note]) => ({
      eyebrow: 'Retiro de ganancias',
      title: `Retiro ${status}: ${amount}`,
      summary: `Hola ${name}, tu solicitud por ${amount} cambió a estado ${status}. Detalle: ${note}.`,
      ctaLabel: 'Ver mis ganancias',
      ctaUrl: 'https://app.domixmensajeria.com/ganancias',
    }),
  },

  domix_wallet_bono_acreditado: {
    name: 'domix_wallet_bono_acreditado',
    category: 'UTILITY',
    language: 'es',
    description:
      'Aviso transaccional al acreditarse abono de bienvenida, Puntos Domix o bono por reto en billetera.',
    paramNames: ['account_name', 'amount_cop', 'credit_reason', 'portal_url'],
    headerText: 'Abono acreditado en billetera',
    bodyText:
      'Hola {{1}}, informamos que se acredito un saldo de {{2}} en tu billetera Domix por concepto de {{3}}. Verifica tu movimiento actualizado en {{4}} directamente.',
    footerText: FOOTER_DOMIX,
    exampleParams: [
      'Andrea',
      '$5.000',
      'Puntos Domix redimidos',
      'https://domixmensajeria.com/cuenta',
    ],
    renderSms: ([name, amount, reason, url]) =>
      `Domix Wallet: Hola ${name}, acreditamos ${amount} en tu saldo por ${reason}. Consulta tu cuenta en ${url}`,
    emailSubject: ([, amount, reason]) => `Abono en tu billetera Domix: ${amount} (${reason})`,
    renderEmailBody: ([name, amount, reason, url]) => ({
      eyebrow: 'Saldo acreditado',
      title: `${amount} añadidos a tu billetera`,
      summary: `Hola ${name}, registramos un abono de ${amount} bajo el concepto: ${reason}.`,
      ctaLabel: 'Consultar billetera',
      ctaUrl: url,
    }),
  },

  domix_cali_reserva_confirmada: {
    name: 'domix_cali_reserva_confirmada',
    category: 'UTILITY',
    language: 'es',
    description: 'Tiquete digital y codigo QR de reserva confirmada en ruta Buenaventura <-> Cali.',
    paramNames: ['ticket_code', 'route_label', 'schedule_label', 'seat_label'],
    headerText: 'Reserva confirmada Cali - B/tura',
    bodyText:
      'Tu tiquete #{{1}} quedo confirmado para la ruta {{2}} con salida {{3}} en {{4}}. Presenta este codigo al conductor antes de abordar.',
    footerText: FOOTER_DOMIX,
    exampleParams: ['DX-7192A', 'Buenaventura -> Cali', '19 dic 06:00 a. m.', 'Puesto 2'],
    renderSms: ([code, route, schedule, seat]) =>
      `Domix Viajes Cali: Tiquete #${code} confirmado (${route}, ${schedule}, ${seat}). Presentalo al abordar.`,
    emailSubject: ([code, route]) => `Tiquete #${code} confirmado · ${route}`,
    renderEmailBody: ([code, route, schedule, seat]) => ({
      eyebrow: 'Viajes a Cali',
      title: `Tiquete #${code} confirmado`,
      summary: `Ruta ${route} · Salida ${schedule} · ${seat}. Presenta este código al conductor al momento de abordar.`,
      ctaLabel: 'Ver mi tiquete',
      ctaUrl: `https://domixmensajeria.com/viajes-cali?ticket=${encodeURIComponent(code ?? '')}`,
    }),
  },

  domix_cali_encomienda_estado: {
    name: 'domix_cali_encomienda_estado',
    category: 'UTILITY',
    language: 'es',
    description:
      'Confirmacion y trazabilidad de encomiendas Buenaventura <-> Cali con codigo de entrega.',
    paramNames: ['guide_code', 'route_label', 'parcel_status', 'delivery_code'],
    headerText: 'Estado de encomienda Cali',
    bodyText:
      'Tu encomienda guia #{{1}} en ruta {{2}} presenta el estado {{3}}. La referencia asignada para entrega es {{4}} en el sistema.',
    footerText: FOOTER_DOMIX,
    exampleParams: ['ENC-204', 'Buenaventura -> Cali', 'En transito', '7F3A'],
    renderSms: ([guide, route, status, code]) =>
      `Domix Encomiendas #${guide} (${route}): ${status}. Codigo de entrega: ${code}.`,
    emailSubject: ([guide, , status]) => `Encomienda #${guide}: ${status}`,
    renderEmailBody: ([guide, route, status, code]) => ({
      eyebrow: 'Encomiendas Cali <-> Buenaventura',
      title: `Guía #${guide} · ${status}`,
      summary: `Ruta ${route}. Tu encomienda registra estado ${status}. Código de verificación de entrega: ${code}.`,
      ctaLabel: 'Consultar estado',
      ctaUrl: 'https://domixmensajeria.com/cali-encomienda',
    }),
  },

  domix_cali_recordatorio_salida: {
    name: 'domix_cali_recordatorio_salida',
    category: 'UTILITY',
    language: 'es',
    description:
      'Recordatorio previo a salida, traslado de vehiculo o confirmacion de llegada en Viajes Cali.',
    paramNames: ['passenger_name', 'route_schedule', 'meeting_point', 'ticket_code'],
    headerText: 'Aviso de tu viaje Cali - B/tura',
    bodyText:
      'Hola {{1}}, te informamos sobre tu salida {{2}} con punto {{3}} para el tiquete #{{4}}. Verifica los detalles actualizados en la aplicacion.',
    footerText: FOOTER_DOMIX,
    exampleParams: [
      'Laura',
      'Buenaventura -> Cali (19 dic 06:00 a. m.)',
      'Muelle El Pinal · Placa WMK412',
      'DX-7192A',
    ],
    renderSms: ([name, routeSchedule, point, ticket]) =>
      `Domix Viajes Cali: Hola ${name}, aviso de tu tiquete #${ticket} (${routeSchedule}) en ${point}.`,
    emailSubject: ([, routeSchedule, , ticket]) => `Aviso de viaje #${ticket} · ${routeSchedule}`,
    renderEmailBody: ([name, routeSchedule, point, ticket]) => ({
      eyebrow: 'Aviso de viaje a Cali',
      title: `Tiquete #${ticket}`,
      summary: `Hola ${name}, actualización de tu viaje ${routeSchedule} · Punto/referencia: ${point}.`,
      ctaLabel: 'Ver detalles del viaje',
      ctaUrl: `https://domixmensajeria.com/viajes-cali?ticket=${encodeURIComponent(ticket ?? '')}`,
    }),
  },

  domix_conductor_aprobado: {
    name: 'domix_conductor_aprobado',
    category: 'UTILITY',
    language: 'es',
    description:
      'Activacion oficial de cuenta aprobada para repartidores, motorratones, taxis y placa blanca.',
    paramNames: ['driver_name', 'vehicle_category', 'portal_url'],
    headerText: 'Cuenta habilitada en Domix',
    bodyText:
      'Hola {{1}}, tu registro en la categoria {{2}} fue aprobado por nuestro equipo. Ya puedes iniciar sesion en {{3}} para operar.',
    footerText: FOOTER_DOMIX,
    exampleParams: ['Carlos', 'Placa Blanca', 'https://app.domixmensajeria.com'],
    renderSms: ([name, category, url]) =>
      `Domix: Hola ${name}, tu cuenta como ${category} fue aprobada. Ingresa a ${url} para operar.`,
    emailSubject: () => 'Tu inscripcion en Domix fue aprobada',
    renderEmailBody: ([name, category, url]) => ({
      eyebrow: 'Cuenta aprobada',
      title: `¡Bienvenido a Domix, ${name}!`,
      summary: `Ya puedes iniciar sesión como ${category} en la app de operadores y comenzar a tomar servicios.`,
      ctaLabel: 'Abrir Domix Operadores',
      ctaUrl: url,
    }),
  },

  domix_conductor_accion_requerida: {
    name: 'domix_conductor_accion_requerida',
    category: 'UTILITY',
    language: 'es',
    description: 'Aviso de correccion de documentos rechazados o solicitud pendiente de completar.',
    paramNames: ['driver_name', 'ticket_code', 'review_note', 'portal_url'],
    headerText: 'Actualizacion de tu solicitud',
    bodyText:
      'Hola {{1}}, informamos sobre tu solicitud #{{2}} que presenta la siguiente novedad: {{3}}. Consulta y actualiza tus datos en {{4}} directamente.',
    footerText: FOOTER_DOMIX,
    exampleParams: [
      'Carlos',
      'SOL-2041',
      'Documento de respaldo con imagen poco nitida en el sistema',
      'https://app.domixmensajeria.com/registro',
    ],
    renderSms: ([name, ticket, note, url]) =>
      `Domix Registro: Hola ${name}, tu solicitud #${ticket} requiere ajuste (${note}). Retomala en ${url}`,
    emailSubject: ([, ticket]) => `Accion requerida en tu registro Domix #${ticket}`,
    renderEmailBody: ([name, ticket, note, url]) => ({
      eyebrow: 'Revision de documentos',
      title: `Solicitud #${ticket}`,
      summary: `Hola ${name}, nuestro equipo dejó esta observación en tu solicitud: ${note}.`,
      ctaLabel: 'Corregir documentos',
      ctaUrl: url,
    }),
  },

  domix_almacenamiento_ingreso: {
    name: 'domix_almacenamiento_ingreso',
    category: 'UTILITY',
    language: 'es',
    description: 'Acta operativa de recepcion de inventario B2B en Almacenamiento y Distribucion.',
    paramNames: ['batch_code', 'unit_count', 'inspection_note'],
    headerText: 'Ingreso de bodega Domix',
    bodyText:
      'Registramos el ingreso de mercancia lote #{{1}} con {{2}} unidades en bodega Domix. Novedad de recepcion: {{3}} segun acta de control.',
    footerText: FOOTER_DOMIX,
    exampleParams: ['ALM-2026-014', '600', 'Cajas selladas sin novedad'],
    renderSms: ([batch, units, note]) =>
      `Domix Bodega: Lote #${batch} ingresado (${units} uds). Estado de recepcion: ${note}.`,
    emailSubject: ([batch, units]) => `Acta de ingreso a bodega #${batch} (${units} uds)`,
    renderEmailBody: ([batch, units, note]) => ({
      eyebrow: 'Almacenamiento y Distribucion',
      title: `Ingreso a bodega #${batch}`,
      summary: `Se recibieron ${units} unidades en custodia Domix. Registro de inspección física: ${note}.`,
      ctaLabel: 'Ir al portal comercial',
      ctaUrl: 'https://negocios.domixmensajeria.com',
    }),
  },

  domix_recordatorio_domix: {
    name: 'domix_recordatorio_domix',
    category: 'UTILITY',
    language: 'es',
    description:
      'Recordatorios programados de onboarding incompleto, activacion operativa o seguimiento de cuenta.',
    paramNames: ['recipient_name', 'reminder_topic', 'reminder_detail', 'portal_url'],
    headerText: 'Recordatorio Domix',
    bodyText:
      'Hola {{1}}, te compartimos un recordatorio sobre {{2}}: {{3}}. Puedes revisar todos los detalles en {{4}} cuando desees.',
    footerText: FOOTER_DOMIX,
    exampleParams: [
      'Carlos',
      'tu inscripcion en Domix',
      'Tus datos siguen guardados, solo falta confirmar tus documentos para habilitar tu cuenta',
      'https://app.domixmensajeria.com/registro',
    ],
    renderSms: ([name, topic, detail, url]) =>
      `Domix: Hola ${name}, recordatorio sobre ${topic}: ${detail}. Mas info: ${url}`,
    emailSubject: ([name, topic]) => `${name ? `${name}, ` : ''}recordatorio sobre ${topic}`,
    renderEmailBody: ([name, topic, detail, url]) => ({
      eyebrow: 'Recordatorio operativo',
      title: topic ?? 'Recordatorio Domix',
      summary: `Hola ${name}, ${detail}`,
      ctaLabel: 'Abrir en Domix',
      ctaUrl: url,
    }),
  },
};

export const WHATSAPP_TEMPLATE_LIST = Object.values(WHATSAPP_TEMPLATES);

/**
 * Construye el payload JSON oficial que exige `POST /{WABA_ID}/message_templates`
 * tanto para AUTHENTICATION (OTP) como para UTILITY.
 */
export function buildMetaTemplateCreatePayload(def: WhatsAppTemplateDefinition): {
  name: WhatsAppTemplateName;
  category: 'AUTHENTICATION' | 'UTILITY';
  language: 'es';
  allow_category_change?: boolean;
  components: MetaTemplateCreateComponent[];
} {
  if (def.category === 'AUTHENTICATION') {
    return {
      name: def.name,
      category: 'AUTHENTICATION',
      language: def.language,
      components: [
        {
          type: 'BODY',
          add_security_recommendation: true,
        },
        {
          type: 'FOOTER',
          code_expiration_minutes: def.codeExpirationMinutes ?? 10,
        },
        {
          type: 'BUTTONS',
          buttons: [
            {
              type: 'OTP',
              otp_type: 'COPY_CODE',
            },
          ],
        },
      ],
    };
  }

  const components: MetaTemplateCreateComponent[] = [];
  if (def.headerText) {
    components.push({
      type: 'HEADER',
      format: 'TEXT',
      text: def.headerText,
    });
  }
  components.push({
    type: 'BODY',
    text: def.bodyText,
    example: {
      body_text: [def.exampleParams],
    },
  });
  if (def.footerText) {
    components.push({
      type: 'FOOTER',
      text: def.footerText,
    });
  }

  return {
    name: def.name,
    category: 'UTILITY',
    language: def.language,
    allow_category_change: false,
    components,
  };
}

export function resolveTemplateParams(
  def: WhatsAppTemplateDefinition,
  input: Record<string, unknown>,
): string[] {
  return def.paramNames.map((key, idx) =>
    sanitizeTemplateParam(input[key], def.exampleParams[idx] ?? 'Domix'),
  );
}
