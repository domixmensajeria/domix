// Secuencias de onboarding por rol (taxi, placa blanca, repartidor) y para clientes.
// Diseño: _shared/fino.ts (claro, tipo Notion, panel de cristal). Textos escritos como los
// escribiría una persona del equipo: cortos, directos y sin tono de formulario.
import { esc } from './emailkit.ts';
import { shellFino, parrafo, pasos, nota, boton, firma, pequeno, type Acento } from './fino.ts';

export type Rol = 'taxi' | 'placa_blanca' | 'repartidor' | 'cliente';
export type PasoId = 'terminar_1' | 'terminar_2' | 'dia1' | 'dia3' | 'dia7' | 'dia14' | 'cliente_dia3' | 'cliente_dia10';
export interface Ctx { nombre?: string | null; sitio: string; app: string; baja: string; wallet?: boolean }

const ROL: Record<Rol, { marca: string; quien: string; acento: Acento }> = {
  taxi: { marca: 'Taxi', quien: 'taxista', acento: 'ambar' },
  placa_blanca: { marca: 'Placa blanca', quien: 'conductor de placa blanca', acento: 'pizarra' },
  repartidor: { marca: 'Repartidor', quien: 'repartidor', acento: 'verde' },
  cliente: { marca: '', quien: 'cliente', acento: 'verde' },
};

const DOCS: Record<string, string> = {
  taxi: 'cédula, licencia de conducción, tarjeta de propiedad, SOAT, tarjeta de operación y una foto de tu taxi',
  placa_blanca: 'cédula, licencia, tarjeta de propiedad, SOAT, el extracto de contrato vigente y una foto del vehículo',
  repartidor: 'cédula, licencia (si vas en moto) y una foto tuya con tu vehículo',
};

const primerNombre = (n?: string | null) => (n ? esc(String(n).trim().split(/\s+/)[0]) : '');

/** Correo de la secuencia para ese rol y paso. Devuelve null si el paso no existe para el rol. */
export function correoPaso(rol: Rol, paso: PasoId, c: Ctx): { asunto: string; html: string; texto: string } | null {
  const r = ROL[rol];
  const nom = primerNombre(c.nombre);
  const hola = nom ? `Hola ${nom},` : 'Hola,';
  const pie = `Te escribimos porque te registraste en Domix. <a href="${esc(c.baja)}" style="color:#9A9A96;text-decoration:underline;">No quiero recibir estos consejos</a>`;
  const mk = (o: { asunto: string; preheader: string; etiqueta: string; titulo: string; entrada?: string; cuerpo: string; texto: string }) => ({
    asunto: o.asunto,
    texto: o.texto,
    html: shellFino({ sitio: c.sitio, preheader: o.preheader, etiqueta: o.etiqueta, titulo: o.titulo, entrada: o.entrada, cuerpo: o.cuerpo + firma(), acento: r.acento, marca: r.marca, pie }),
  });
  const conductor = rol !== 'cliente';
  const wallet = rol === 'taxi' || rol === 'placa_blanca';

  if (paso === 'terminar_1' && conductor) return mk({
    asunto: nom ? `${nom}, te quedó algo a medias` : 'Te quedó algo a medias en Domix',
    preheader: 'Retomas justo donde lo dejaste. Toma unos minutos.',
    etiqueta: 'Tu inscripción', titulo: 'Casi estás adentro',
    entrada: 'Empezaste a inscribirte y no alcanzaste a terminar. Todo lo que escribiste sigue guardado.',
    cuerpo: parrafo(`${hola} para cerrar solo necesitas tener a la mano ${DOCS[rol]}.`) +
      pasos([
        { t: 'Entra con tu celular', s: 'Te llega un código por SMS. No hay contraseñas que recordar.' },
        { t: 'Sube tus documentos', s: 'Con la cámara del celular. Una foto clara por documento es suficiente.' },
        { t: 'Envía y espera nuestro aviso', s: 'Revisamos y te escribimos a este correo apenas estés aprobado.' },
      ]) + boton('Terminar mi inscripción', `${c.app}/registro`),
    texto: `Te quedó una inscripción a medias en Domix. Retómala en ${c.app}/registro`,
  });

  if (paso === 'terminar_2' && conductor) return mk({
    asunto: '¿Se te complicó algo con los documentos?',
    preheader: 'Si algo no salió, lo resolvemos juntos por WhatsApp.',
    etiqueta: 'Tu inscripción', titulo: 'Si algo se complicó, cuéntanos',
    entrada: 'A casi todos nos pasa que un documento no sale bien a la primera. No pasa nada.',
    cuerpo: parrafo(`${hola} vimos que todavía no terminas. Lo más común es una foto borrosa, un documento vencido o no saber cuál subir. Escríbenos por WhatsApp y lo revisamos contigo.`) +
      nota('Un truco que funciona: toma la foto con buena luz, sobre una mesa, y con el documento completo dentro del cuadro.', r.acento) +
      boton('Retomar mi inscripción', `${c.app}/registro`) + `<div style="height:8px"></div>` + boton('Escribirnos por WhatsApp', 'https://wa.me/573157924906', 'suave'),
    texto: `¿Se te complicó algo? Escríbenos al 315 792 4906 o retoma en ${c.app}/registro`,
  });

  if (paso === 'dia1' && conductor) return mk({
    asunto: nom ? `${nom}, hoy puede ser tu primer servicio` : 'Hoy puede ser tu primer servicio',
    preheader: 'Tres pasos y ya estás recibiendo servicios.',
    etiqueta: 'Tu primer día', titulo: 'Hoy puede ser tu primer servicio',
    entrada: 'Empezar es más simple de lo que parece.',
    cuerpo: pasos([
      { t: 'Abre la app y ponte en línea', s: 'Es el interruptor de arriba. Deja la app abierta y el GPS encendido.' },
      rol === 'placa_blanca'
        ? { t: 'Mira las salidas a Cali', s: 'En Viajes a Cali ves las salidas y los puestos que ya apartaron.' }
        : { t: rol === 'taxi' ? 'Acepta una carrera cerca' : 'Acepta un pedido cerca', s: 'Antes de aceptar ves cuánto vas a ganar, sin sorpresas.' },
      { t: 'Cierra con el código del cliente', s: 'Al llegar, el cliente te da su código y el servicio queda registrado.' },
    ]) + boton('Abrir la app', c.app),
    texto: `Hoy puede ser tu primer servicio. Abre ${c.app} y ponte en línea.`,
  });

  if (paso === 'dia3' && conductor) {
    const cuerpo = rol === 'taxi'
      ? pasos([
        { t: 'Las horas pico mandan', s: 'Mañana temprano, mediodía y la salida de las oficinas concentran la mayoría de las carreras.' },
        { t: 'Quédate cerca de donde hay movimiento', s: 'Estar cerca del centro y de zonas comerciales te acerca más ofertas.' },
        { t: 'Cuida tu calificación', s: 'Un saludo amable, la ruta clara y puntualidad. Los clientes lo notan y lo recuerdan.' },
      ])
      : rol === 'placa_blanca'
        ? pasos([
          { t: 'Publica tus salidas con tiempo', s: 'Mientras más pronto aparezca tu salida, más puestos se apartan.' },
          { t: 'Aprovecha las encomiendas', s: 'Buenaventura a Cali y Cali a Buenaventura: ingreso extra en el mismo viaje.' },
          { t: 'Verifica el código al subir', s: 'Cada pasajero te muestra su código. Así queda registrado y tú quedas protegido.' },
        ])
        : pasos([
          { t: 'Foto de entrega, siempre', s: 'Te protege a ti y le da tranquilidad al cliente.' },
          { t: 'Resuelve dudas por el chat', s: 'Puedes preguntar la dirección sin compartir tu número personal.' },
          { t: 'El trato se paga solo', s: 'Un buen servicio es lo que más propinas genera.' },
        ]);
    return mk({
      asunto: 'Tres hábitos de los que mejor ganan',
      preheader: 'Lo que hacen distinto los conductores mejor calificados.',
      etiqueta: 'Para ganar más', titulo: 'Tres hábitos de los que mejor ganan',
      entrada: 'No hay trucos: son costumbres pequeñas que suman todos los días.',
      cuerpo: cuerpo + boton('Ver mis servicios', c.app),
      texto: `Tres hábitos para ganar más como ${r.quien} en Domix: ${c.app}`,
    });
  }

  if (paso === 'dia7' && conductor) return mk({
    asunto: wallet ? 'Cómo funciona tu saldo en Domix' : 'Cómo ver y retirar lo que ganas',
    preheader: wallet ? 'La comisión, tu saldo y cómo recargar.' : 'Tus ganancias, claras, y cómo retirarlas.',
    etiqueta: 'Tu dinero', titulo: wallet ? 'Tu saldo, sin letra pequeña' : 'Lo que ganas, claro y a tu cuenta',
    entrada: 'Ya llevas una semana. Esto es lo único que conviene tener claro sobre el dinero.',
    cuerpo: (wallet
      ? pasos([
        { t: 'La comisión sale de tu saldo', s: 'Se descuenta al recoger al pasajero. Lo que te paga el cliente es completo para ti.' },
        { t: 'Recargas cuando quieras', s: 'Ganancias, Recargar saldo, y pagas con Nequi, tarjeta o PSE. Se acredita solo.' },
        { t: 'Te avisamos antes de que se acabe', s: 'Cuando te queden pocas carreras lo ves en la app, para que no te quedes sin servicios.' },
      ])
      : pasos([
        { t: 'Ves tu ganancia en cada servicio', s: 'Antes de aceptar sabes cuánto te queda.' },
        { t: 'Pides tu retiro cuando quieras', s: 'Ganancias, Retirar mi dinero.' },
        { t: 'Te lo consignamos', s: 'Llega a tu cuenta en cerca de 24 horas.' },
      ])) + boton(wallet ? 'Ir a mi saldo' : 'Ir a mis ganancias', `${c.app}/ganancias`),
    texto: `Cómo funciona tu dinero en Domix: ${c.app}/ganancias`,
  });

  if (paso === 'dia14' && conductor) return mk({
    asunto: 'Dos semanas juntos',
    preheader: 'Cuéntanos cómo te ha ido, y súmale un colega al equipo.',
    etiqueta: 'Dos semanas', titulo: 'Gracias por quedarte',
    entrada: 'Llevas dos semanas con nosotros y queremos saber cómo vas.',
    cuerpo: parrafo(`${hola} si algo de la app o de los pagos se puede mejorar, dínoslo. Leemos cada mensaje y casi todo lo que hemos mejorado salió de conductores como tú.`) +
      parrafo('Y si conoces a alguien con carro, taxi o moto que quiera generar ingresos, pásale este enlace. Se inscribe desde el celular, sin papeleo.') +
      boton('Compartir con un colega', `${c.app}/registro`) + `<div style="height:8px"></div>` + boton('Contarnos cómo vas', 'https://wa.me/573157924906', 'suave'),
    texto: `Gracias por estos 14 días en Domix. Comparte ${c.app}/registro con un colega.`,
  });

  if (paso === 'cliente_dia3' && rol === 'cliente') return mk({
    asunto: 'Para pedir más rápido la próxima vez',
    preheader: 'Tres ajustes que te ahorran tiempo en cada pedido.',
    etiqueta: 'Un consejo', titulo: 'La próxima vez, en un toque',
    entrada: 'Tres ajustes de un minuto que hacen Domix más tuyo.',
    cuerpo: pasos([
      { t: 'Instala Domix en tu celular', s: 'Agrégala a la pantalla de inicio y pide sin buscar el navegador.' },
      { t: 'Guarda tus lugares', s: 'Tu casa, tu trabajo, la tienda de siempre: a la mano para repetir un pedido.' },
      { t: 'Activa los avisos', s: 'Te enteras cuando tu conductor llega o te escribe por el chat.' },
    ]) + boton('Pedir ahora', c.sitio),
    texto: `Pide más rápido con Domix: ${c.sitio}`,
  });

  if (paso === 'cliente_dia10' && rol === 'cliente') return mk({
    asunto: 'También te llevamos a Cali',
    preheader: 'Puestos en carro de placa blanca y encomiendas en los dos sentidos.',
    etiqueta: 'Buenaventura y Cali', titulo: 'También llegamos a Cali',
    entrada: 'Si algún día necesitas ir o mandar algo, ya sabes con quién.',
    cuerpo: pasos([
      { t: 'Aparta tu puesto', s: 'Eliges la salida y el puesto. Sin filas y con el precio claro.' },
      { t: 'Encomiendas en los dos sentidos', s: 'Envía a Cali o trae de Cali, con seguimiento del paquete.' },
    ]) + boton('Ver salidas a Cali', `${c.sitio}/cali`),
    texto: `Viaja o envía entre Buenaventura y Cali: ${c.sitio}/cali`,
  });

  return null;
}

/* ----------------------- Correos de evento (no de secuencia) ----------------------- */

/** Bienvenida al crearse la cuenta del cliente con su celular. */
export function htmlBienvenidaCliente(o: { nombre?: string | null; sitio: string }) {
  const nom = primerNombre(o.nombre);
  return shellFino({
    sitio: o.sitio, acento: 'verde',
    preheader: 'Tu cuenta ya está lista. Pide cuando quieras.',
    etiqueta: 'Bienvenido', titulo: nom ? `Hola ${nom}, ya estás dentro` : 'Ya estás dentro',
    entrada: 'Creamos tu cuenta con tu número de celular. No hay contraseñas ni formularios largos.',
    cuerpo: parrafo('Con Domix ves el precio <b>antes</b> de confirmar, sigues tu pedido en vivo y le escribes a tu conductor sin compartir tu número.') +
      pasos([
        { t: 'Taxi y viajes a Cali', s: 'Taxi en Buenaventura y puestos Buenaventura ⇄ Cali con salidas programadas.' },
        { t: 'Encomiendas y mandados', s: 'Envíos en la ciudad y entre Buenaventura y Cali, con seguimiento.' },
      ]) + boton('Hacer mi primer pedido', o.sitio) +
      pequeno('Más adelante puedes completar tu nombre y correo desde Cuenta. Tu historial te acompaña: basta verificar este mismo número en otro teléfono.') + firma(),
    pie: 'Recibiste este correo porque creaste tu cuenta en Domix.',
  });
}

/** Al terminar el primer servicio. */
export function htmlPrimerServicio(o: { nombre?: string | null; sitio: string; app: string }) {
  const nom = primerNombre(o.nombre);
  return shellFino({
    sitio: o.sitio, acento: 'verde',
    preheader: 'Terminó tu primer servicio. Gracias por confiar en nosotros.',
    etiqueta: 'Tu primer servicio', titulo: nom ? `Gracias, ${nom}` : 'Gracias por tu primer servicio',
    entrada: 'Así empieza una buena costumbre: pedir fácil, con precio claro y seguimiento en vivo.',
    cuerpo: parrafo('Si te gustó, la próxima vez es todavía más rápido: tus lugares quedan guardados y puedes repetir un pedido en segundos.') +
      boton('Pedir otra vez', o.sitio) +
      nota(`¿Tienes carro, taxi o moto? También puedes generar ingresos con Domix. <a href="${esc(o.app)}/registro" style="color:#111111;font-weight:600;">Inscribirme como conductor</a>.`, 'verde') + firma(),
    pie: 'Recibiste este correo porque terminó tu primer servicio en Domix.',
  });
}

/** Al aprobar la inscripción del conductor. */
export function htmlConductorAprobado(o: { nombre?: string | null; categoria: string; app: string; sitio: string; wallet?: boolean; tipo?: string }) {
  const nom = primerNombre(o.nombre);
  const acento: Acento = o.tipo === 'taxi' ? 'ambar' : o.tipo === 'placa_blanca' ? 'pizarra' : 'verde';
  return shellFino({
    sitio: o.sitio, acento, marca: o.categoria,
    preheader: 'Tu inscripción fue aprobada. Ya puedes entrar.',
    etiqueta: 'Aprobado', titulo: nom ? `Bienvenido, ${nom}` : 'Bienvenido a Domix',
    entrada: 'Revisamos tus documentos y todo está en orden. Ya eres parte del equipo.',
    cuerpo: pasos([
      { t: 'Entra con tu celular', s: 'Abre la app, escribe tu número y te llega un código por SMS.' },
      { t: 'Ponte en línea', s: 'Cuando estés disponible, activa el interruptor y empiezan a llegar servicios.' },
      o.wallet
        ? { t: 'Mira tu saldo', s: 'La comisión se descuenta de tu saldo al recoger al pasajero. Recarga desde Ganancias con Nequi, tarjeta o PSE, y se acredita solo.' }
        : { t: 'Retira tus ganancias', s: 'Desde Ganancias pides tu retiro cuando quieras.' },
    ]) + boton('Abrir la app', o.app) +
      pequeno('¿Dudas? Escríbenos al 315 792 4906, respondemos rápido.') + firma(),
    pie: 'Recibiste este correo porque tu inscripción como conductor en Domix fue aprobada.',
  });
}

/** Encomienda entre Buenaventura y Cali entregada. */
export function htmlEncomiendaEntregada(o: { nombre?: string | null; destinatario?: string | null; ruta?: string | null; sitio: string }) {
  const nom = primerNombre(o.nombre);
  const sentido = o.ruta === 'enviar_a_cali' ? 'a Cali' : o.ruta === 'traer_de_cali' ? 'a Buenaventura' : '';
  return shellFino({
    sitio: o.sitio, acento: 'verde',
    preheader: 'Tu encomienda ya fue entregada.',
    etiqueta: 'Encomienda entregada', titulo: nom ? `${nom}, tu encomienda llegó` : 'Tu encomienda llegó',
    entrada: `Entregamos tu paquete ${sentido ? sentido + ' ' : ''}${o.destinatario ? 'a ' + esc(o.destinatario) : 'al destinatario'}.`.replace('  ', ' '),
    cuerpo: parrafo('Gracias por confiarnos tu envío. Si algo no quedó como esperabas, respóndenos o escríbenos por WhatsApp y lo resolvemos.') +
      boton('Hacer otro envío', `${o.sitio}/cali`) + pequeno('Guardamos el historial de este envío en tu cuenta, ligado a tu número de celular.') + firma(),
    pie: 'Recibiste este correo porque dejaste tu correo al pedir esta encomienda en Domix.',
  });
}

/** Viaje en puesto Buenaventura ⇄ Cali terminado. */
export function htmlViajeCali(o: { nombre?: string | null; sitio: string }) {
  const nom = primerNombre(o.nombre);
  return shellFino({
    sitio: o.sitio, acento: 'pizarra', marca: 'Placa blanca',
    preheader: 'Llegaste. Gracias por viajar con Domix.',
    etiqueta: 'Viaje terminado', titulo: nom ? `Llegaste, ${nom}` : 'Llegaste a tu destino',
    entrada: 'Gracias por viajar con nosotros entre Buenaventura y Cali.',
    cuerpo: parrafo('Esperamos que el viaje haya sido cómodo. Si quieres repetirlo, apartar tu puesto toma un minuto.') +
      boton('Apartar otro puesto', `${o.sitio}/cali`) + pequeno('Si tuviste algún problema durante el viaje, escríbenos por WhatsApp al 315 792 4906.') + firma(),
    pie: 'Recibiste este correo porque dejaste tu correo al apartar tu puesto en Domix.',
  });
}
