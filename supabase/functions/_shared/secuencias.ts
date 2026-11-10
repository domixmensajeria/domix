// Secuencias de correo de onboarding por rol (taxi, placa blanca, repartidor) y para clientes.
// Mismo sistema de diseño que el resto de correos (emailkit.ts): hero oscuro, tarjeta limpia,
// un icono grande que alude al rol y UN solo botón por correo.
import { armazon, boton, esc, separador, tonal, T } from './emailkit.ts';

const FUENTE = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

export type Rol = 'taxi' | 'placa_blanca' | 'repartidor' | 'cliente';

const ROL: Record<Rol, { icono: string; nombre: string; anillo: string; etiqueta: string }> = {
  taxi: { icono: '🚕', nombre: 'taxista', anillo: '#FEE715', etiqueta: 'Taxi' },
  placa_blanca: { icono: '🚐', nombre: 'conductor de placa blanca', anillo: '#FFFFFF', etiqueta: 'Placa blanca' },
  repartidor: { icono: '🛵', nombre: 'repartidor', anillo: T.verdeVivo, etiqueta: 'Repartidor' },
  cliente: { icono: '📦', nombre: 'cliente', anillo: T.verdeVivo, etiqueta: 'Domix' },
};

/** Icono grande dentro del hero oscuro. */
const insignia = (rol: Rol) =>
  `<div style="margin-top:22px;"><span style="display:inline-block;width:72px;height:72px;line-height:72px;text-align:center;font-size:36px;border-radius:24px;background:rgba(255,255,255,.08);border:2px solid ${ROL[rol].anillo};">${ROL[rol].icono}</span></div>`;

const parrafo = (t: string) => `<p class="ink" style="margin:0 0 14px;font:400 15px/1.6 ${FUENTE};color:${T.texto};">${t}</p>`;

/** Lista de pasos numerados, minimalista. */
const pasos = (items: { t: string; s: string }[]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">` +
  items.map((it, i) => `<tr><td valign="top" width="40" style="padding:0 0 16px;"><span style="display:inline-block;width:30px;height:30px;line-height:30px;text-align:center;border-radius:99px;background:${T.superficie};border:1px solid ${T.linea};font:800 13px/30px ${FUENTE};color:${T.texto};" class="soft ink">${i + 1}</span></td>` +
    `<td style="padding:0 0 16px;"><div class="ink" style="font:800 15px/1.3 ${FUENTE};color:${T.texto};">${it.t}</div><div class="muted" style="font:500 13.5px/1.55 ${FUENTE};color:${T.gris};margin-top:3px;">${it.s}</div></td></tr>`).join('') +
  `</table>`;

const consejo = (icono: string, t: string, s: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 10px;"><tr><td class="soft" style="background:${T.superficie};border:1px solid ${T.linea};border-radius:18px;padding:14px 16px;">` +
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="40" valign="top" style="font-size:24px;line-height:1;">${icono}</td>` +
  `<td><div class="ink" style="font:800 14.5px/1.3 ${FUENTE};color:${T.texto};">${t}</div><div class="muted" style="font:500 13px/1.55 ${FUENTE};color:${T.gris};margin-top:3px;">${s}</div></td></tr></table></td></tr></table>`;

const DOCS: Record<string, string> = {
  taxi: 'cédula, licencia de conducción, tarjeta de propiedad, SOAT, tarjeta de operación y una foto de tu taxi',
  placa_blanca: 'cédula, licencia, tarjeta de propiedad, SOAT, extracto de contrato vigente y una foto de tu vehículo',
  repartidor: 'cédula, licencia (si usas moto) y una foto tuya y de tu vehículo',
};

export type PasoId = 'terminar_1' | 'terminar_2' | 'dia1' | 'dia3' | 'dia7' | 'dia14' | 'cliente_dia3' | 'cliente_dia10';

export interface Ctx { nombre?: string | null; sitio: string; app: string; baja: string; wallet?: boolean }

/** Devuelve { asunto, html, texto } para el paso de la secuencia del rol. */
export function correoPaso(rol: Rol, paso: PasoId, c: Ctx): { asunto: string; html: string; texto: string } | null {
  const r = ROL[rol];
  const nom = c.nombre ? esc(String(c.nombre).split(' ')[0]) : '';
  const hola = nom ? `${nom}, ` : '';
  const pie = `Recibes estos consejos de Domix como ${r.nombre}. <a href="${esc(c.baja)}" style="color:#6B7280;text-decoration:underline;">Dejar de recibirlos</a>`;
  const mk = (o: { preheader: string; etiqueta: string; titulo: string; subtitulo?: string; cuerpo: string; asunto: string; texto: string }) => ({
    asunto: o.asunto,
    texto: o.texto,
    html: armazon({ sitio: c.sitio, preheader: o.preheader, etiqueta: o.etiqueta, titulo: o.titulo, subtitulo: o.subtitulo, hero: insignia(rol), cuerpo: o.cuerpo, pie }),
  });

  const esConductor = rol !== 'cliente';
  const wallet = (rol === 'taxi' || rol === 'placa_blanca');

  if (paso === 'terminar_1' && esConductor) return mk({
    asunto: `${hola}te falta poco para empezar a ganar con Domix`,
    preheader: 'Tu inscripción quedó a medias. Termínala en 5 minutos desde el celular.',
    etiqueta: `Inscripción · ${r.etiqueta}`, titulo: 'Tu inscripción está casi lista',
    subtitulo: 'Dejaste tus datos a medias. Retomarla toma pocos minutos y se guarda todo lo que ya escribiste.',
    cuerpo: parrafo(`Para terminar necesitas tener a la mano: <b>${DOCS[rol]}</b>.`) +
      pasos([{ t: 'Entra con tu celular', s: 'Te enviamos un código por SMS. Sin contraseñas.' }, { t: 'Sube tus documentos', s: 'Con la cámara del celular, una foto clara por documento.' }, { t: 'Envía y listo', s: 'Domix los revisa y te avisa por correo cuando estés aprobado.' }]) +
      separador(6) + boton('Terminar mi inscripción', `${c.app}/registro`, 'verde'),
    texto: `Tu inscripción en Domix está casi lista. Termínala en ${c.app}/registro`,
  });

  if (paso === 'terminar_2' && esConductor) return mk({
    asunto: `¿Te ayudamos con tu inscripción${nom ? ', ' + nom : ''}?`,
    preheader: 'Si algo se complicó con los documentos, escríbenos por WhatsApp.',
    etiqueta: `Inscripción · ${r.etiqueta}`, titulo: '¿Algo se complicó?',
    subtitulo: 'Estamos para ayudarte a terminar. Es normal que un documento no salga bien a la primera.',
    cuerpo: parrafo('Las dudas más comunes: fotos borrosas, un documento vencido o no saber cuál subir. Escríbenos y lo resolvemos contigo.') +
      tonal(`<div class="ink" style="font:800 14.5px/1.3 ${FUENTE};color:${T.texto};">Consejo</div><div class="muted" style="font:500 13.5px/1.55 ${FUENTE};color:${T.gris};margin-top:4px;">Toma las fotos con buena luz, sobre una superficie plana y con el documento completo dentro del cuadro.</div>`) +
      separador(14) + boton('Retomar mi inscripción', `${c.app}/registro`, 'verde') + separador(10) + boton('Escribir por WhatsApp', 'https://wa.me/573157924906', 'tonal'),
    texto: `¿Te ayudamos con tu inscripción? Escríbenos al 315 792 4906 o retómala en ${c.app}/registro`,
  });

  if (paso === 'dia1' && esConductor) return mk({
    asunto: `Tu primer día en Domix${nom ? ', ' + nom : ''}`,
    preheader: 'Tres pasos para recibir tu primer servicio hoy.',
    etiqueta: `Primer día · ${r.etiqueta}`, titulo: 'Hoy recibes tu primer servicio',
    subtitulo: 'Así de simple es empezar.',
    cuerpo: pasos([
      { t: 'Abre la app y ponte en línea', s: 'El interruptor verde arriba. Mantén la app abierta y el GPS activo.' },
      { t: rol === 'repartidor' ? 'Acepta un pedido cercano' : rol === 'taxi' ? 'Acepta una carrera cerca de ti' : 'Revisa las salidas a Cali', s: rol === 'placa_blanca' ? 'En Viajes a Cali ves las salidas y los puestos apartados.' : 'Te llegan con la ganancia clara antes de aceptar.' },
      { t: 'Cierra con el código del cliente', s: 'Al entregar o llegar, el cliente te da su código y el servicio queda registrado.' },
    ]) + separador(6) + boton('Abrir la app', c.app, 'verde'),
    texto: `Tu primer día en Domix: abre ${c.app}, ponte en línea y acepta tu primer servicio.`,
  });

  if (paso === 'dia3' && esConductor) {
    const tips = rol === 'taxi'
      ? consejo('⏰', 'Aprovecha las horas pico', 'Mañana temprano, mediodía y salida de oficinas concentran más carreras.') + consejo('📍', 'Quédate cerca del centro', 'Estar cerca de zonas de alta demanda te acerca más ofertas.') + consejo('⭐', 'Cuida tu calificación', 'Saludo amable, ruta clara y puntualidad: los clientes lo notan.')
      : rol === 'placa_blanca'
        ? consejo('🗓️', 'Publica tus salidas con tiempo', 'Mientras antes aparezca tu salida, más puestos se apartan.') + consejo('📦', 'Suma encomiendas en los dos sentidos', 'Buenaventura → Cali y Cali → Buenaventura: ingreso extra en el mismo viaje.') + consejo('✅', 'Verifica el código al subir', 'Cada pasajero te muestra su código: así queda registrado y protegido.')
        : consejo('📸', 'Foto de entrega siempre', 'Te protege a ti y le da tranquilidad al cliente.') + consejo('💬', 'Usa el chat de la app', 'Resuelve dudas de dirección sin compartir tu número personal.') + consejo('💡', 'Propinas', 'Un trato amable y puntual es lo que más las genera.');
    return mk({
      asunto: `3 consejos para ganar más como ${r.nombre}`,
      preheader: 'Pequeños hábitos que marcan la diferencia en tus ingresos.',
      etiqueta: `Consejos · ${r.etiqueta}`, titulo: 'Gana más, con lo que ya haces',
      subtitulo: 'Tres hábitos de los conductores mejor calificados.',
      cuerpo: tips + separador(10) + boton('Ver mis servicios', c.app, 'verde'),
      texto: `3 consejos para ganar más como ${r.nombre} en Domix: ${c.app}`,
    });
  }

  if (paso === 'dia7' && esConductor) return mk({
    asunto: `Tu primera semana en Domix${nom ? ', ' + nom : ''}`,
    preheader: wallet ? 'Cómo funciona tu saldo y cómo recargarlo.' : 'Cómo ver y retirar tus ganancias.',
    etiqueta: `Tu dinero · ${r.etiqueta}`, titulo: wallet ? 'Tu saldo, claro y simple' : 'Tus ganancias, claras',
    subtitulo: wallet ? 'Así funciona la comisión y cómo mantenerte disponible.' : 'Ves lo que ganas en cada entrega y retiras cuando quieras.',
    cuerpo: (wallet
      ? pasos([{ t: 'La comisión sale de tu saldo', s: 'Se descuenta al recoger al pasajero. El resto del pago es 100% tuyo.' }, { t: 'Recarga cuando quieras', s: 'Desde Ganancias → Recargar saldo, con Nequi o Bancolombia.' }, { t: 'Mantén saldo para seguir recibiendo', s: 'Te avisamos cuando te queden pocas carreras.' }])
      : pasos([{ t: 'Ves tu ganancia por entrega', s: 'Antes de aceptar sabes cuánto te queda.' }, { t: 'Pide tu retiro', s: 'Desde Ganancias → Retirar mi dinero.' }, { t: 'Lo consignamos a tu cuenta', s: 'Llega en cerca de 24 horas.' }])) +
      separador(6) + boton(wallet ? 'Ir a mi saldo' : 'Ir a mis ganancias', `${c.app}/ganancias`, 'verde'),
    texto: `Tu primera semana en Domix. Revisa tus ganancias en ${c.app}/ganancias`,
  });

  if (paso === 'dia14' && esConductor) return mk({
    asunto: 'Dos semanas con Domix: gracias',
    preheader: 'Cuéntanos cómo vas y suma a un colega.',
    etiqueta: `Dos semanas · ${r.etiqueta}`, titulo: 'Gracias por ser parte de Domix',
    subtitulo: 'Queremos que te vaya cada vez mejor.',
    cuerpo: parrafo('¿Cómo te ha ido? Si algo en la app o en los pagos se puede mejorar, escríbenos: leemos todo.') +
      parrafo('Y si conoces a un colega con carro, taxi o moto que quiera generar ingresos, comparte este enlace: se inscribe desde el celular, paso a paso.') +
      boton('Compartir con un colega', `${c.app}/registro`, 'verde') + separador(10) + boton('Contarnos cómo vamos', 'https://wa.me/573157924906', 'tonal'),
    texto: `Gracias por ser parte de Domix. Comparte ${c.app}/registro con un colega.`,
  });

  if (paso === 'cliente_dia3' && rol === 'cliente') return mk({
    asunto: 'Pide más rápido la próxima vez',
    preheader: 'Tres ajustes que te ahorran tiempo en cada pedido.',
    etiqueta: 'Consejos', titulo: 'Tu próxima vez, en un toque',
    subtitulo: 'Pequeños ajustes que hacen Domix más tuyo.',
    cuerpo: consejo('📲', 'Instala Domix', 'Agrégala a tu pantalla de inicio y pide sin buscar el navegador.') + consejo('📍', 'Guarda tus lugares', 'Casa, trabajo, la tienda: tus direcciones frecuentes a la mano.') + consejo('🔔', 'Activa los avisos', 'Te enteramos cuando tu conductor llega o te escribe.') +
      separador(10) + boton('Pedir ahora', c.sitio, 'primario'),
    texto: `Pide más rápido con Domix: ${c.sitio}`,
  });

  if (paso === 'cliente_dia10' && rol === 'cliente') return mk({
    asunto: 'Buenaventura ⇄ Cali, sin complicaciones',
    preheader: 'Puestos en carros de placa blanca y encomiendas en los dos sentidos.',
    etiqueta: 'Viajes a Cali', titulo: 'También te llevamos a Cali',
    subtitulo: 'Y traemos lo que necesites de vuelta.',
    cuerpo: consejo('🚐', 'Aparta tu puesto', 'Elige la salida y el puesto. Sin filas, con precio claro.') + consejo('📦', 'Encomiendas en los dos sentidos', 'Envía a Cali o recibe de Cali, con seguimiento.') +
      separador(10) + boton('Ver salidas a Cali', `${c.sitio}/cali`, 'primario'),
    texto: `Viaja o envía entre Buenaventura y Cali: ${c.sitio}/cali`,
  });

  return null;
}
