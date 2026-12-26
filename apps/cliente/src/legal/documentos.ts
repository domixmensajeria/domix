/**
 * Textos legales de Domix. Única fuente: de aquí salen las páginas de la app, las ventanas
 * emergentes y los Google Docs. Al cambiar un texto hay que subir VERSION_LEGAL en @domix/core.
 */
export const FECHA = '25 de diciembre de 2026';

/** Datos del negocio. `nit` y `direccion` se muestran cuando estén completos. */
export const EMPRESA = {
  nombre: 'Domix Mensajería & Logística S.A.S.',
  nit: '',
  direccion: '',
  ciudad: 'Buenaventura, Valle del Cauca, Colombia',
  correo: 'domixmensajeriasas@gmail.com',
  whatsapp: '+57 315 792 4906',
  sitio: 'domixmensajeria.com',
};

export type IdLegal =
  | 'terminos'
  | 'privacidad'
  | 'reembolsos'
  | 'cookies'
  | 'mis-datos'
  | 'menores'
  | 'publicidad'
  | 'precios'
  | 'accesibilidad'
  | 'proveedores'
  | 'imagenes'
  | 'empresa';

/** Un texto es un párrafo; una lista de textos se muestra con viñetas. */
export type Bloque = string | string[];
export interface DocumentoLegal {
  id: IdLegal;
  titulo: string;
  /** Una frase para el índice y para quien no va a leer todo. */
  resumen: string;
  secciones: Array<{ t: string; c: Bloque[] }>;
}

const contacto = `Escríbenos a ${EMPRESA.correo} o por WhatsApp al ${EMPRESA.whatsapp}.`;

export const DOCUMENTOS: DocumentoLegal[] = [
  {
    id: 'terminos',
    titulo: 'Términos y condiciones',
    resumen: 'Qué hacemos, cómo se paga y qué responsabilidad tiene cada quien.',
    secciones: [
      {
        t: 'Quiénes somos',
        c: [
          `${EMPRESA.nombre} (en adelante, Domix) opera los sitios y aplicaciones de ${EMPRESA.sitio}. Desde aquí puedes pedir domicilios, mandados, mensajería, envíos masivos, bodega, encomiendas y puestos en viajes entre Buenaventura y Cali.`,
          'Al pedir un servicio aceptas estos términos. Te los mostramos antes de pagar y puedes leerlos cuando quieras desde Cuenta.',
        ],
      },
      {
        t: 'Tu cuenta',
        c: [
          'Entras con tu número de celular y un código, o con Google. Debes ser mayor de edad y dar información verdadera.',
          'Eres responsable de lo que se pida desde tu celular. Si lo pierdes o alguien más tuvo acceso, avísanos para cerrar las sesiones abiertas.',
        ],
      },
      {
        t: 'Domicilios, mandados y mensajería',
        c: [
          'El precio depende de la distancia, las paradas y el servicio elegido. Ves el total antes de confirmar.',
          'En los mandados, la tarifa base incluye 15 minutos de espera. Cada minuto adicional cuesta $250 y se informa en la app.',
          'La entrega se cierra con el código que tiene quien recibe o con una foto. No entregues el código antes de tener tu pedido.',
          'Turbo, las paradas adicionales y el valor que quieras sumar para que te atiendan más rápido son opcionales. De noche puede aplicar un recargo. Todo aparece dentro del total antes de confirmar.',
          'El tiempo de llegada es un estimado. Puede cambiar por el clima, el tráfico o el estado de las vías.',
          'Si nadie recibe o la dirección está mal, el domiciliario intentará comunicarse. Si no lo logra, coordinamos la devolución o un nuevo intento, que puede tener costo.',
          'Si el mandado incluye una compra, el dinero de los productos va aparte de la tarifa. Debes acordarlo antes y recibir la factura o el comprobante del comercio. La calidad y la garantía del producto las responde quien lo vendió.',
          'Las medicinas con fórmula se recogen solo si nos la compartes. El licor y el cigarrillo se entregan únicamente a mayores de edad, con documento en mano.',
        ],
      },
      {
        t: 'Viajes entre Buenaventura y Cali',
        c: [
          'Vendemos puestos para salidas de hoy y de mañana. El valor del puesto depende de cuánto falta para salir y se muestra en la pantalla con la hora en que cambia.',
          'Pagas el 30% en línea para apartar y el 70% al subir, en efectivo o por transferencia al conductor. El precio que viste al confirmar es el que se cobra.',
          'Cuando un turno todavía no tiene conductor puedes pedir tu puesto sin pagar. Ese pedido no garantiza la salida: te avisamos si un conductor lo toma y pagas en ese momento.',
          'Llega 15 minutos antes al punto de encuentro. Para subir muestras el código QR o dictas tu PIN. El tiquete es personal y se usa una sola vez.',
          'El transporte lo prestan conductores con vehículo de placa blanca, licencia y seguros vigentes. El conductor puede negar el ingreso a una persona que ponga en riesgo a los demás.',
          'Cuéntanos qué equipaje llevas. Si llevas más de lo que indicaste y no hay espacio, puede quedar por fuera.',
          'Lleva contigo tus documentos, dinero, medicinas y objetos de valor. Si algo de tu equipaje se daña o se pierde, avísale al conductor antes de irte y escríbenos ese mismo día.',
          'En el carro no se fuma ni se consume licor o drogas, y el cinturón es obligatorio. Las mascotas viajan en guacal y se avisan al reservar. Si necesitas ayuda para subir o viajas con silla de ruedas, cuéntanos antes.',
          'Apartar un puesto sin pagarlo lo guarda por pocos minutos, que ves en la pantalla. Si se vence, queda libre para otra persona.',
        ],
      },
      {
        t: 'Cierres de vía y demoras',
        c: [
          'La vía entre Buenaventura y Cali puede cerrarse por derrumbes, lluvias, accidentes, obras o manifestaciones. Si pasa antes de salir, eliges entre otra hora o la devolución del 100%.',
          'Si pasa durante el recorrido, el conductor busca la opción más segura y te mantiene informado. No podemos prometer una hora exacta de llegada: deja margen si tienes un vuelo, una cita o un examen.',
          'Podemos cambiar el carro o el conductor por otro equivalente. Te avisamos con la placa y el nombre nuevos.',
        ],
      },
      {
        t: 'Encomiendas a Cali',
        c: [
          'El precio se calcula con el peso, el tamaño y el valor que declaras. El 1% del valor declarado se cobra como respaldo del envío y aparece aparte en el resumen.',
          'Declara el valor real y empaca bien. Si un envío se pierde o se daña mientras está en nuestras manos, respondemos hasta por el valor declarado más lo que pagaste por el envío.',
          'Podemos pedirte abrir el paquete, frente a ti, para confirmar que se puede transportar. Si no estás de acuerdo, no lo recibimos.',
          'Revisa el paquete al recibirlo. Si llegó golpeado o incompleto, dilo en ese momento y toma fotos.',
          'Si nadie lo reclama, lo guardamos 30 días y te avisamos por tus datos de contacto antes de definir qué hacer con él.',
        ],
      },
      {
        t: 'Bodega y distribución para negocios',
        c: [
          'Cada ingreso de mercancía queda en un acta con conteo y fotos. El inventario del acta es la referencia para cualquier reclamo.',
          'Las condiciones especiales de cada comercio se firman por separado y prevalecen sobre estos términos.',
        ],
      },
      {
        t: 'Lo que no transportamos',
        c: [
          [
            'Armas, explosivos, drogas ilícitas o cualquier objeto prohibido por la ley.',
            'Dinero en efectivo, joyas o títulos valores que no hayan sido declarados y aceptados por escrito.',
            'Sustancias inflamables, tóxicas o corrosivas.',
            'Animales fuera de un guacal adecuado.',
          ],
          'Si detectamos un envío prohibido podemos detener el servicio e informar a las autoridades.',
        ],
      },
      {
        t: 'Pagos, Saldo Domix y puntos',
        c: [
          'Los pagos en línea se hacen en Wompi. Domix no ve ni guarda los números completos de tu tarjeta.',
          'El Saldo Domix sirve para pagar servicios. Los bonos y los puntos son beneficios promocionales: no se cambian por efectivo y pueden tener fecha de vencimiento, que verás en la app.',
          'Ganas 1 punto por cada $2.000 en servicios entregados. Cada punto vale $20 al canjearlo y vence a los 60 días.',
        ],
      },
      {
        t: 'Comprobantes y facturas',
        c: [
          'Cada pago deja un comprobante en la app. Si necesitas factura, pídela con tus datos de facturación por nuestros canales.',
          'Si Wompi o tu banco demoran en confirmar, no pagues dos veces: el pedido se actualiza solo. Si aparece un cobro doble, te devolvemos el que sobra.',
          'Si pagas en efectivo, ten el valor completo. El domiciliario puede no llevar cambio para billetes grandes.',
        ],
      },
      {
        t: 'Trato y seguridad',
        c: [
          'Pedimos respeto entre clientes, conductores y equipo. No permitimos acoso, amenazas, discriminación ni violencia.',
          'Podemos suspender una cuenta por fraude, pedidos falsos, pagos no reconocidos sin razón o maltrato. Te decimos el motivo y puedes pedir que lo revisemos. Tu saldo de recargas sigue siendo tuyo.',
          'En una emergencia llama primero al 123 y después avísanos.',
        ],
      },
      {
        t: 'Conductores y domiciliarios',
        c: [
          'Son personas independientes que usan sus propios vehículos y deben mantener al día su licencia, SOAT y revisión técnico-mecánica. Domix revisa esos documentos antes de activarlos.',
          'Esto no le quita a Domix las responsabilidades que la ley le asigna frente a ti como consumidor.',
        ],
      },
      {
        t: 'Uso de la app',
        c: [
          'La app puede tener pausas por mantenimiento o fallas de internet. Si un pedido quedó a medias por eso, lo resolvemos contigo.',
          'El nombre, el logo, los textos y las imágenes de Domix son nuestros o los usamos con permiso. No los copies para otros negocios.',
          'No está permitido entrar a cuentas ajenas, copiar la información de otras personas ni usar programas que hagan pedidos automáticos.',
          'Los avisos del servicio llegan por la app, WhatsApp, mensaje de texto o correo. Mantén tus datos al día para que te lleguen.',
        ],
      },
      {
        t: 'Hasta dónde respondemos',
        c: [
          'Respondemos por los servicios que prestamos y por lo que dice la ley. No respondemos por hechos que no podíamos prever ni evitar, como desastres naturales, cierres de vía u órdenes de autoridad, pero siempre te ayudamos a encontrar una salida.',
          'Nada de lo escrito aquí te quita derechos que te da la ley.',
        ],
      },
      {
        t: 'Reclamos',
        c: [
          `${contacto} Respondemos en un máximo de 15 días hábiles.`,
          'También puedes acudir a la Superintendencia de Industria y Comercio (www.sic.gov.co).',
        ],
      },
      {
        t: 'Cambios y ley aplicable',
        c: [
          'Si cambiamos estos términos publicamos la nueva versión con su fecha. Los servicios ya pagados conservan las condiciones con las que se compraron.',
          'Se aplican las leyes de la República de Colombia, en especial la Ley 1480 de 2011 (Estatuto del Consumidor) y las normas que la modifican.',
        ],
      },
    ],
  },
  {
    id: 'privacidad',
    titulo: 'Política de privacidad y tratamiento de datos',
    resumen: 'Qué datos pedimos, para qué los usamos y cómo pedir que los corrijamos o borremos.',
    secciones: [
      {
        t: 'Responsable de tus datos',
        c: [
          `${EMPRESA.nombre}, con domicilio en ${EMPRESA.ciudad}, es el responsable del tratamiento según la Ley 1581 de 2012 y sus decretos reglamentarios. ${contacto}`,
        ],
      },
      {
        t: 'Qué datos pedimos y para qué',
        c: [
          [
            'Nombre y celular: para prestarte el servicio, enviarte el código de acceso y que el conductor pueda ubicarte.',
            'Direcciones y ubicación: para calcular el precio, recoger y entregar. La ubicación solo se usa si la autorizas en tu celular.',
            'Correo: para enviarte el tiquete o el recibo. Es opcional.',
            'Datos de quien recibe: para completar la entrega. Compártelos solo si esa persona está de acuerdo.',
            'Equipaje y notas: para que el conductor prepare el espacio.',
            'Fecha de cumpleaños: solo si quieres recibir beneficios ese día. Es opcional.',
            'Referencia y estado de tus pagos: para confirmar el servicio y las devoluciones. Los datos de la tarjeta los maneja Wompi.',
            'Conductores y domiciliarios: además, licencia, documentos del vehículo, foto y cuenta para pagarles.',
          ],
          'No pedimos datos sensibles, como salud, religión, orientación sexual o datos biométricos. Si en algún caso hicieran falta, te lo explicaremos y no estarás obligado a darlos.',
        ],
      },
      {
        t: 'Tu autorización',
        c: [
          'Antes de guardar tus datos te pedimos que marques una casilla. Nunca aparece marcada de antemano. Guardamos la fecha y la versión de la política que aceptaste.',
          'La autorización para recibir promociones es aparte. Puedes usar Domix sin darla.',
        ],
      },
      {
        t: 'Con quién los compartimos',
        c: [
          'El conductor o domiciliario ve solo lo necesario para prestar el servicio. Las demás personas no ven tu celular ni tu PIN.',
          'Usamos proveedores que tratan datos por encargo nuestro: pagos, mensajes, correo, mapas y servidores. La lista completa está en "Proveedores y herramientas". Algunos están fuera de Colombia y deben proteger la información con niveles adecuados.',
          'No vendemos tus datos. Los entregamos a una autoridad solo cuando la ley lo exige.',
        ],
      },
      {
        t: 'Cuánto tiempo los guardamos',
        c: [
          [
            'Códigos de acceso: 10 minutos.',
            'Pedidos, tiquetes y pagos: el tiempo que exigen las normas contables y comerciales, hasta 10 años.',
            'Conversaciones con el conductor y ubicación del recorrido: mientras se presta el servicio y se atienden posibles reclamos.',
            'Cuenta y preferencias: hasta que pidas eliminarlas.',
          ],
        ],
      },
      {
        t: 'Tus derechos',
        c: [
          [
            'Conocer, actualizar y corregir tus datos.',
            'Pedir prueba de la autorización que diste.',
            'Saber qué uso les hemos dado.',
            'Revocar la autorización o pedir que los eliminemos, cuando no haya un deber legal de conservarlos.',
            'Presentar quejas ante la Superintendencia de Industria y Comercio, después de haber reclamado con nosotros.',
          ],
          'Respondemos consultas en máximo 10 días hábiles y reclamos en máximo 15 días hábiles. Si necesitamos más tiempo te diremos por qué: hasta 5 días hábiles más en consultas y 8 en reclamos.',
          'Puedes ejercerlos desde Cuenta, en "Mis datos", o escribiendo a nuestros canales.',
        ],
      },
      {
        t: 'Seguridad',
        c: [
          'La información viaja cifrada. Las claves se guardan de forma que nadie puede leerlas, cada persona del equipo entra solo a lo que necesita y hacemos copias de seguridad diarias.',
          'Si ocurre un incidente que afecte tus datos lo informaremos a la autoridad y a las personas afectadas.',
        ],
      },
      {
        t: 'Vigencia',
        c: [
          `Esta política rige desde el ${FECHA}. Si hacemos un cambio importante te pediremos una nueva autorización.`,
        ],
      },
    ],
  },
  {
    id: 'reembolsos',
    titulo: 'Cancelaciones y devoluciones',
    resumen: 'Cuándo te devolvemos la plata, cuánto y en qué plazo.',
    secciones: [
      {
        t: 'Viajes a Cali',
        c: [
          [
            'Si Domix o el conductor cancelan, o el carro no sale: te devolvemos el 100% de lo que pagaste.',
            'Si cancelas antes de la hora de salida: te devolvemos el 100% del abono.',
            'Si no llegas a la hora de salida: el abono no se devuelve, porque el puesto quedó reservado para ti.',
            'Si pagaste después de que el puesto se venciera: el dinero queda en tu Saldo Domix y puedes pedir que lo devolvamos.',
          ],
        ],
      },
      {
        t: 'Domicilios, mandados y mensajería',
        c: [
          [
            'Antes de que un domiciliario acepte: devolución del 100%.',
            'Cuando ya va en camino: devolvemos la parte del servicio que no se alcanzó a prestar.',
            'Si no llegó, llegó dañado o no era lo pedido: cuéntanos dentro de los 5 días siguientes, con una foto si es posible, y lo resolvemos.',
          ],
        ],
      },
      {
        t: 'Encomiendas y negocios',
        c: [
          'Si la encomienda no ha sido recogida devolvemos el 100%. Si se pierde o se daña en nuestras manos respondemos hasta por el valor declarado más el valor del envío.',
        ],
      },
      {
        t: 'Derecho de retracto',
        c: [
          'En compras hechas por internet puedes retractarte dentro de los 5 días hábiles siguientes, según el artículo 47 de la Ley 1480 de 2011. La ley exceptúa los servicios que ya empezaron a prestarse con tu acuerdo, como un domicilio en camino o un viaje que ya salió.',
        ],
      },
      {
        t: 'Reversión del pago',
        c: [
          'Si pagaste con tarjeta u otro medio electrónico y hubo fraude, una operación que no pediste, un servicio que no recibiste o que no era lo ofrecido, puedes pedir la reversión. Avísanos a nosotros y a tu banco dentro de los 5 días hábiles siguientes a enterarte.',
        ],
      },
      {
        t: 'Cómo pedirla y cuánto tarda',
        c: [
          `Cancela desde tu tiquete o tu pedido, o escríbenos al ${EMPRESA.whatsapp} con el código. No cobramos por tramitarla.`,
          'Puedes recibirla como Saldo Domix o por el mismo medio con el que pagaste. El dinero regresa en un máximo de 15 días calendario; el tiempo que tarde en reflejarse depende de tu banco.',
        ],
      },
    ],
  },
  {
    id: 'cookies',
    titulo: 'Política de cookies',
    resumen: 'Qué guarda la app en tu celular y cómo decidirlo.',
    secciones: [
      {
        t: 'Qué son',
        c: [
          'Son datos pequeños que la app guarda en tu navegador o celular. Algunos hacen que funcione y otros nos ayudan a medir la publicidad. Los segundos solo se activan si los aceptas.',
        ],
      },
      {
        t: 'Necesarios, siempre activos',
        c: [
          [
            'Tu sesión y el celular verificado.',
            'El pedido que estás armando y tu último tiquete.',
            'Idioma, modo claro u oscuro, ciudad y sonidos.',
            'Fotos, mapas y pantallas para que la app abra rápido y sin internet.',
          ],
        ],
      },
      {
        t: 'Medición y publicidad, solo con tu permiso',
        c: [
          [
            'Google Analytics y Google Tag Manager: visitas y uso de las pantallas.',
            'Meta (Facebook e Instagram): saber si un anuncio llevó a un pedido. Puede usar las cookies _fbp y _fbc.',
            'De dónde llegaste: el anuncio o enlace que abriste.',
          ],
          'Si eliges "Solo lo necesario" no cargamos esas herramientas ni enviamos esos eventos.',
        ],
      },
      {
        t: 'Cómo cambiar tu decisión',
        c: [
          'Abre Cuenta, entra a "Legal y mis datos" y toca "Cambiar cookies". También puedes borrar los datos del sitio desde tu navegador; tendrás que volver a entrar.',
        ],
      },
    ],
  },
  {
    id: 'mis-datos',
    titulo: 'Eliminar o corregir mis datos',
    resumen: 'Pide una copia, corrige o elimina tu cuenta sin dar explicaciones.',
    secciones: [
      {
        t: 'Qué puedes pedir',
        c: [
          [
            'Copia de tus datos.',
            'Corrección de un dato equivocado.',
            'Eliminación de tu cuenta y tus datos.',
            'Dejar de recibir promociones.',
          ],
        ],
      },
      {
        t: 'Qué se elimina',
        c: [
          'Tu nombre, celular, correo, fecha de cumpleaños, direcciones guardadas, preferencias, puntos y avisos. Los puntos y bonos se pierden al eliminar la cuenta. Si tienes Saldo Domix de recargas, te lo devolvemos antes.',
        ],
      },
      {
        t: 'Qué debemos conservar',
        c: [
          'Los registros de pagos y servicios que exigen las normas contables, sin usarlos para nada más. También lo que haga falta para un reclamo o una investigación en curso.',
        ],
      },
      {
        t: 'Plazo',
        c: [
          'Confirmamos tu solicitud con un número y la resolvemos en un máximo de 15 días hábiles. Podemos pedirte un código a tu celular para estar seguros de que eres tú.',
        ],
      },
    ],
  },
  {
    id: 'menores',
    titulo: 'Menores de edad',
    resumen: 'La cuenta es para mayores de 18. Así viajan y se protegen los menores.',
    secciones: [
      {
        t: 'Uso de la app',
        c: [
          'Domix es para personas mayores de 18 años. No creamos cuentas a sabiendas para menores ni les enviamos publicidad.',
        ],
      },
      {
        t: 'Viajes',
        c: [
          'Un menor viaja acompañado por su padre, madre, representante legal o un adulto autorizado por escrito. Debe llevar su documento de identidad y ocupar su propio puesto.',
          'El adulto que compra el puesto es quien autoriza el uso de los datos del menor, solo para el viaje.',
        ],
      },
      {
        t: 'Datos de menores',
        c: [
          'Los tratamos únicamente cuando el representante legal lo autoriza y respetando su interés superior y sus derechos, como ordenan la Ley 1581 de 2012 y sus decretos. Siempre que sea posible escuchamos la opinión del menor.',
          `Si crees que un menor nos dio datos sin permiso, avísanos y los eliminamos. ${contacto}`,
        ],
      },
      {
        t: 'Protección',
        c: [
          'Rechazamos la explotación y el abuso sexual de niñas, niños y adolescentes. Reportamos cualquier caso a las autoridades. En Colombia puedes llamar a la línea 141 del ICBF o al 123.',
        ],
      },
    ],
  },
  {
    id: 'publicidad',
    titulo: 'Promociones y cómo dejar de recibirlas',
    resumen: 'Solo te escribimos si aceptas, y te sales con un toque.',
    secciones: [
      {
        t: 'Dos tipos de mensajes',
        c: [
          'Mensajes del servicio: códigos, tiquetes, recibos, estado del pedido y avisos de tu viaje. Llegan mientras uses Domix, porque sin ellos no podríamos atenderte.',
          'Promociones: descuentos, recordatorios y novedades. Llegan solo si las autorizaste.',
        ],
      },
      {
        t: 'Horario y frecuencia',
        c: [
          'Las promociones respetan los horarios y la frecuencia de la Ley 2300 de 2023: de lunes a viernes de 7:00 a. m. a 7:00 p. m. y los sábados de 8:00 a. m. a 3:00 p. m., nunca domingos ni festivos.',
        ],
      },
      {
        t: 'Cómo salir',
        c: [
          [
            'Correo: toca "Darme de baja" al final del mensaje.',
            'WhatsApp: responde BAJA.',
            'Avisos del celular: desactívalos en Avisos o en los ajustes del equipo.',
            'Desde la app: Cuenta, "Legal y mis datos", "Dejar de recibir promociones".',
          ],
          'La baja es gratis. No afecta tus pedidos ni tus tiquetes.',
        ],
      },
    ],
  },
  {
    id: 'precios',
    titulo: 'Precios claros, opiniones reales',
    resumen: 'Sin cobros ocultos, sin reseñas compradas y sin presiones.',
    secciones: [
      {
        t: 'El total antes de pagar',
        c: [
          'Mostramos el precio completo antes de confirmar, en pesos colombianos. Si algo puede sumar, como la espera en un mandado o una parada, lo decimos con su valor.',
          'Nunca agregamos servicios que no elegiste ni dejamos casillas marcadas.',
        ],
      },
      {
        t: 'Precios que cambian con la hora',
        c: [
          'En los viajes a Cali el puesto tiene tres precios según cuánto falta para salir. La cuenta regresiva es real: usa la hora del servidor y es igual para todos. No calculamos precios según quién eres ni qué celular usas.',
        ],
      },
      {
        t: 'Puestos disponibles',
        c: [
          'Los puestos libres salen de las reservas reales. No simulamos ventas ni personas mirando.',
        ],
      },
      {
        t: 'Opiniones y afirmaciones',
        c: [
          'Las calificaciones solo las hacen personas que recibieron el servicio. No compramos, inventamos ni borramos opiniones porque sean malas.',
          'Lo que decimos en la publicidad debe poder demostrarse. Si ves algo que no corresponde, cuéntanos y lo corregimos.',
        ],
      },
      {
        t: 'Salir es tan fácil como entrar',
        c: [
          'Puedes cancelar, darte de baja o eliminar tu cuenta desde la misma app, sin llamadas ni pantallas para convencerte.',
        ],
      },
    ],
  },
  {
    id: 'accesibilidad',
    titulo: 'Accesibilidad',
    resumen: 'Trabajamos para que cualquier persona pueda usar Domix.',
    secciones: [
      {
        t: 'Qué hacemos',
        c: [
          [
            'Descripción de las imágenes para lectores de pantalla.',
            'Contraste de texto revisado en modo claro y oscuro.',
            'Uso completo con teclado y foco visible.',
            'Botones grandes y formularios con su nombre.',
            'Menos movimiento si así lo tienes configurado en tu equipo.',
            'Español e inglés.',
          ],
          'Tomamos como guía las Pautas de Accesibilidad para el Contenido Web (WCAG) 2.1, nivel AA. Todavía hay detalles por mejorar, sobre todo en los mapas; por eso también puedes escribir la dirección.',
        ],
      },
      {
        t: 'Si algo no te funciona',
        c: [
          `Cuéntanos qué pantalla y qué equipo usas, y te ayudamos a completar tu pedido. ${contacto}`,
        ],
      },
    ],
  },
  {
    id: 'proveedores',
    titulo: 'Proveedores y herramientas',
    resumen: 'Quién más participa para que Domix funcione y qué recibe.',
    secciones: [
      {
        t: 'Necesarios para el servicio',
        c: [
          [
            'Wompi: pagos. Recibe el valor, la referencia y los datos que escribes en su página.',
            'WhatsApp de Meta: códigos y avisos. Recibe tu celular y el mensaje.',
            'Inalambria: códigos por SMS. Recibe tu celular y el mensaje.',
            'Resend: correos. Recibe tu correo y el contenido del mensaje.',
            'Google: solo si eliges entrar con Google. Nos entrega tu nombre y correo.',
            'Cloudflare: publica la app y la protege. Procesa la conexión.',
            'Supabase en servidor propio: base de datos de Domix.',
            'OpenStreetMap, OpenFreeMap, Photon y OSRM: mapas, direcciones y rutas. Reciben el punto o el texto que buscas, sin tu nombre ni tu celular.',
            'Apple, Google y Mozilla: entregan los avisos al celular si los activas.',
          ],
        ],
      },
      {
        t: 'Solo con tu permiso',
        c: [['Google Analytics y Google Tag Manager: medición.', 'Meta: medición de anuncios.']],
      },
      {
        t: 'Cómo los revisamos',
        c: [
          'Antes de sumar una herramienta revisamos qué datos recibe, para qué y si hay una opción que use menos. Quitamos las que dejan de hacer falta y actualizamos esta lista.',
        ],
      },
    ],
  },
  {
    id: 'imagenes',
    titulo: 'Imágenes, marcas y licencias',
    resumen: 'De dónde salen las fotos, los íconos y los mapas.',
    secciones: [
      {
        t: 'Material de Domix',
        c: [
          'El nombre, el logo, los textos y el diseño de la app pertenecen a Domix o se usan con autorización. No pueden copiarse para ofrecer servicios similares.',
          'El carro y los puestos de Viajes a Cali son dibujos propios. Representan el servicio: el vehículo que llega puede ser distinto y su modelo y placa aparecen en tu tiquete.',
        ],
      },
      {
        t: 'Fotos ilustrativas',
        c: [
          'Varias fotos fueron creadas con herramientas de diseño para mostrar cómo es el servicio. Las personas que aparecen no son clientes ni conductores reales de Domix.',
        ],
      },
      {
        t: 'Material de otros',
        c: [
          [
            'Mapas: © colaboradores de OpenStreetMap, con licencia ODbL. Diseño de OpenFreeMap y OpenMapTiles.',
            'Íconos: Lucide, con licencia ISC.',
            'Letra Manrope: licencia SIL Open Font.',
            'Las marcas de Wompi, Google, Meta y las demás pertenecen a sus dueños.',
          ],
          `Si crees que usamos algo tuyo sin permiso, escríbenos y lo retiramos mientras lo revisamos. ${contacto}`,
        ],
      },
    ],
  },
  {
    id: 'empresa',
    titulo: 'Datos de la empresa',
    resumen: 'Quién responde por Domix y cómo encontrarnos.',
    secciones: [
      {
        t: 'Identificación',
        c: [
          [
            `Razón social: ${EMPRESA.nombre}`,
            ...(EMPRESA.nit ? [`NIT: ${EMPRESA.nit}`] : []),
            ...(EMPRESA.direccion ? [`Dirección: ${EMPRESA.direccion}`] : []),
            `Ciudad: ${EMPRESA.ciudad}`,
            `Correo: ${EMPRESA.correo}`,
            `WhatsApp: ${EMPRESA.whatsapp}`,
            `Sitio: ${EMPRESA.sitio}`,
          ],
        ],
      },
      {
        t: 'Peticiones, quejas y reclamos',
        c: [
          'Escríbenos con tu nombre, tu celular, el código del servicio y lo que pasó. Te damos un número de caso y respondemos en un máximo de 15 días hábiles.',
        ],
      },
      {
        t: 'Autoridad',
        c: [
          'La Superintendencia de Industria y Comercio protege a los consumidores y los datos personales en Colombia: www.sic.gov.co.',
        ],
      },
    ],
  },
];

export const documento = (id: string | undefined) => DOCUMENTOS.find((d) => d.id === id);
