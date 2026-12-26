/**
 * Textos legales de Domix. Única fuente: de aquí salen las páginas de la app, las ventanas
 * emergentes y los Google Docs. Al cambiar un texto hay que subir VERSION_LEGAL en @domix/core.
 */
export const FECHA = '26 de diciembre de 2026';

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
  'terminos' | 'privacidad' | 'reembolsos' | 'cookies' | 'mis-datos' | 'empresa';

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
          'Los pagos en línea se hacen en una pasarela de pagos segura. Domix no ve ni guarda los números completos de tu tarjeta.',
          'El Saldo Domix sirve para pagar servicios. Los bonos y los puntos son beneficios promocionales: no se cambian por efectivo y pueden tener fecha de vencimiento, que verás en la app.',
          'Ganas 1 punto por cada $2.000 en servicios entregados. Cada punto vale $20 al canjearlo y vence a los 60 días.',
        ],
      },
      {
        t: 'Comprobantes y facturas',
        c: [
          'Cada pago deja un comprobante en la app. Si necesitas factura, pídela con tus datos de facturación por nuestros canales.',
          'Si la pasarela o tu banco demoran en confirmar, no pagues dos veces: el pedido se actualiza solo. Si aparece un cobro doble, te devolvemos el que sobra.',
          'Si pagas en efectivo, ten el valor completo. El domiciliario puede no llevar cambio para billetes grandes.',
        ],
      },
      {
        t: 'Menores de edad',
        c: [
          'La cuenta es para mayores de 18 años. Un menor viaja con su padre, madre, representante legal o un adulto autorizado por escrito, con su documento y en su propio puesto.',
          'Quien compra el puesto autoriza el uso de los datos del menor, solo para el viaje y respetando sus derechos.',
          'Rechazamos la explotación y el abuso sexual de niñas, niños y adolescentes, y reportamos cualquier caso. En Colombia puedes llamar a la línea 141 del ICBF o al 123.',
        ],
      },
      {
        t: 'Marca e imágenes',
        c: [
          'El nombre, el logo y el diseño de Domix no pueden copiarse para ofrecer servicios similares. Las fotos son ilustrativas: las personas que aparecen no son clientes ni conductores reales, y el vehículo que llega puede ser distinto.',
        ],
      },
      {
        t: 'Trato y seguridad',
        c: [
          'Pedimos respeto entre clientes, conductores y equipo. No permitimos acoso, amenazas, discriminación ni violencia.',
          'Podemos suspender una cuenta por fraude, pedidos falsos, pagos no reconocidos sin razón o maltrato. Te decimos el motivo y puedes pedir que lo revisemos. Tu saldo de recargas sigue siendo tuyo.',
          'Los mensajes y las llamadas entre clientes, conductores y negocios se hacen dentro de la app. Un filtro automático bloquea los mensajes con teléfonos, otros contactos o tratos por fuera, porque esos acuerdos no tienen respaldo ni devolución.',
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
            'Referencia y estado de tus pagos: para confirmar el servicio y las devoluciones. Los datos de la tarjeta los maneja la pasarela de pagos.',
            'Mensajes, notas de voz, fotos y documentos que envías por el chat o por Soporte: para atenderte y resolver reclamos.',
            'Empresas: además, NIT, inventario, facturas que adjuntes y datos de quien recibe cada envío.',
            'Conductores y domiciliarios: además, licencia, documentos del vehículo, foto y cuenta para pagarles.',
          ],
          'No pedimos datos sensibles, como salud, religión, orientación sexual o datos biométricos. Si en algún caso hicieran falta, te lo explicaremos y no estarás obligado a darlos.',
        ],
      },
      {
        t: 'Tu autorización',
        c: [
          'Antes de guardar tus datos te pedimos que marques una casilla. Nunca aparece marcada de antemano. Guardamos la fecha y la versión de la política que aceptaste.',
          'La autorización para recibir promociones es aparte. Puedes usar Domix sin darla y retirarla gratis cuando quieras: en el correo toca "Darme de baja", en WhatsApp responde BAJA o entra a Cuenta, "Legal y mis datos".',
        ],
      },
      {
        t: 'Con quién los compartimos',
        c: [
          'El conductor o domiciliario ve solo lo necesario para prestar el servicio. Nadie ve tu celular ni tu PIN.',
          'No grabamos las llamadas. Guardamos los mensajes del chat y los que el filtro bloquea, para atender reclamos y cuidar a las dos partes. Los puede revisar nuestro equipo.',
          'Usamos proveedores que tratan datos por encargo nuestro: pagos, mensajes, correo, mapas y alojamiento. Cada uno recibe solo lo que necesita. Algunos están fuera de Colombia y deben proteger la información con niveles adecuados.',
          'No vendemos tus datos. Los entregamos a una autoridad solo cuando la ley lo exige.',
        ],
      },
      {
        t: 'Cuánto tiempo los guardamos',
        c: [
          [
            'Códigos de acceso: 10 minutos.',
            'Pedidos, tiquetes y pagos: el tiempo que exigen las normas contables y comerciales, hasta 10 años.',
            'Conversaciones, casos de Soporte y ubicación del recorrido: mientras se presta el servicio y se atienden posibles reclamos.',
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
          'Son datos pequeños que la app guarda en tu navegador o celular. Algunos hacen que funcione y otros nos ayudan a mejorar la página y a medir la publicidad. Los segundos solo se activan si los aceptas.',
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
            'Visitas y uso de las pantallas.',
            'Saber si un anuncio en redes o buscadores llevó a un pedido. Lo hacen herramientas de esas plataformas, que pueden guardar sus propias cookies.',
            'De dónde llegaste: el anuncio o enlace que abriste.',
            'Grabación de la pantalla: por dónde bajas, qué tocas y dónde se traba. Lo que escribes va siempre tapado, y en la app también los textos. No grabamos tus pedidos, chats, tiquetes, pagos ni tu cuenta.',
          ],
          'Para esto usamos Google Analytics y Microsoft Clarity, que procesan estos datos por encargo de Domix y pueden guardarlos fuera de Colombia.',
          'Si respondes "No", no cargamos esas herramientas ni enviamos esos eventos.',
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
