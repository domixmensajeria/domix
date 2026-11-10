// Correos de Domix que no son el recibo: código de verificación, ticket de inscripción
// de conductores y aviso al equipo de operaciones. Usan el sistema de diseño de emailkit.ts.
import { armazon, boton, cajaCodigo, chip, esc, fila, separador, tonal, T } from './emailkit.ts';

const FUENTE = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

const parrafo = (t: string) => `<p class="ink" style="margin:0 0 14px;font:400 15px/1.6 ${FUENTE};color:${T.texto};">${t}</p>`;
const nota = (t: string) => `<p class="muted" style="margin:14px 0 0;font:500 13px/1.6 ${FUENTE};color:${T.gris};">${t}</p>`;

/** Código de 6 dígitos para confirmar el correo al inscribirse. */
export function htmlCodigoCorreo(o: { nombre: string; codigo: string; sitio: string }) {
  return armazon({
    sitio: o.sitio,
    preheader: `Tu código de Domix es ${o.codigo}. Vence en 30 minutos.`,
    etiqueta: 'Confirma tu correo',
    titulo: 'Tu código de verificación',
    subtitulo: 'Escríbelo en la pantalla de inscripción para seguir con tus documentos.',
    cuerpo:
      parrafo(`Hola <b>${esc(o.nombre)}</b>, usa este código para confirmar que este correo es tuyo:`) +
      cajaCodigo(o.codigo, 'Código de 6 dígitos') +
      nota('Vence en <b>30 minutos</b>. Si tú no empezaste una inscripción en Domix, ignora este mensaje: nadie puede usar tu correo sin este código.'),
    pie: 'Te escribimos porque alguien inició una inscripción con este correo.',
  });
}

const PASOS = [
  ['Solicitud recibida', 'Ya tienes tu ticket. Guárdalo con una captura de pantalla.', true],
  ['Revisión de documentos', 'Domix verifica tus papeles y tu vehículo. Toma cerca de 24 horas.', false],
  ['Cuenta aprobada', 'Entras con tu celular: te mandamos un código por SMS.', false],
  ['Empiezas a recibir viajes', 'Te llegan los servicios que corresponden a tu categoría.', false],
] as const;

/** Ticket que recibe el conductor al terminar su inscripción. */
export function htmlTicketInscripcion(o: { nombre: string; ticket: string; categoria: string; sitio: string; app: string }) {
  const pasos = PASOS.map(([t, d, ok], i) => `
    <tr><td width="40" valign="top" style="padding:0 0 18px;">
      <div style="width:28px;height:28px;border-radius:50%;text-align:center;font:800 13px/28px ${FUENTE};${ok ? `background:${T.verde};color:#fff;` : `background:#EEF0F4;color:${T.gris};`}">${ok ? '✓' : i + 1}</div></td>
      <td valign="top" style="padding:0 0 18px;">
        <div class="ink" style="font:700 14.5px/1.35 ${FUENTE};color:${T.texto};">${t}</div>
        <div class="muted" style="font:500 13px/1.5 ${FUENTE};color:${T.gris};margin-top:2px;">${d}</div></td></tr>`).join('');
  return armazon({
    sitio: o.sitio,
    preheader: `Tu ticket es ${o.ticket}. Estamos revisando tu inscripción como ${o.categoria}.`,
    etiqueta: 'Solicitud recibida',
    titulo: `¡Gracias, ${esc(o.nombre)}!`,
    subtitulo: `Recibimos tu inscripción como <b style="color:#fff;">${esc(o.categoria)}</b>. La estamos revisando y te avisamos por WhatsApp.`,
    cuerpo:
      cajaCodigo(o.ticket, 'Tu ticket de inscripción') +
      separador(26) +
      `<div class="ink" style="font:800 16px/1.3 ${FUENTE};color:${T.texto};margin-bottom:16px;">Qué sigue</div>` +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${pasos}</table>` +
      separador(6) +
      boton('Ver el estado de mi solicitud', `${o.app}/registro`, 'primario') +
      nota('Para consultarla necesitas este ticket y el celular con el que te inscribiste. Cuando te aprueben, entras con tu celular (te llega un código por SMS) en <b>app.domixmensajeria.com</b>.'),
    pie: 'Recibiste este correo porque te inscribiste como conductor en Domix.',
  });
}

/** Aviso al equipo de operaciones cuando llega una inscripción nueva. */
export function htmlAvisoOperaciones(o: {
  categoria: string; nombre: string; telefono: string; email: string | null; ticket: string;
  vehiculo: string; admin: string; sitio: string;
}) {
  const tel = o.telefono.replace(/\D/g, '').slice(-10);
  return armazon({
    sitio: o.sitio,
    preheader: `${o.nombre} quiere unirse como ${o.categoria}. Ticket ${o.ticket}.`,
    etiqueta: 'Nueva inscripción',
    titulo: 'Un conductor quiere unirse',
    subtitulo: `${esc(o.nombre)} completó su solicitud y subió sus documentos. Espera tu revisión.`,
    cuerpo:
      `<div style="margin-bottom:16px;">${chip(o.categoria, 'azul')}&nbsp;${chip('En revisión', 'ambar')}</div>` +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">` +
      fila('Nombre', esc(o.nombre)) +
      fila('Celular', esc(o.telefono)) +
      fila('Correo', o.email ? esc(o.email) : '—') +
      fila('Vehículo', esc(o.vehiculo || '—')) +
      fila('Ticket', `<span style="font-family:'SF Mono',ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;">${esc(o.ticket)}</span>`, { ultima: true }) +
      `</table>` +
      separador(26) +
      boton('Revisar en el panel', `${o.admin}/solicitudes`, 'primario') +
      separador(10) +
      boton('Escribirle por WhatsApp', `https://wa.me/57${tel}`, 'tonal') +
      nota('Revisa que los documentos se vean claros y estén vigentes (licencia, SOAT, técnico-mecánica). Si falta algo, usa “Pedir cambios”: el conductor ve tu nota al consultar su ticket.'),
    pie: 'Aviso interno de operaciones de Domix.',
  });
}

const tarjetaBeneficio = (icono: string, titulo: string, detalle: string) => `
  <tr><td width="46" valign="top" style="padding:0 0 16px;">
    <div style="width:36px;height:36px;border-radius:12px;background:#EAF3E6;text-align:center;font:400 18px/36px ${FUENTE};">${icono}</div></td>
    <td valign="top" style="padding:0 0 16px;">
      <div class="ink" style="font:700 14.5px/1.35 ${FUENTE};color:${T.texto};">${titulo}</div>
      <div class="muted" style="font:500 13px/1.5 ${FUENTE};color:${T.gris};margin-top:2px;">${detalle}</div></td></tr>`;

// Los correos de bienvenida, primer servicio y aprobación usan el diseño fino (secuencias.ts).
export { htmlBienvenidaCliente, htmlPrimerServicio, htmlConductorAprobado } from './secuencias.ts';
