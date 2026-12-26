export type Tema = 'clientes' | 'empresas' | 'repartidores' | 'conductores';
export const TEMAS: Record<Tema, { nombre: string; titulo: string }> = {
  clientes: { nombre: 'Clientes', titulo: 'Para pedir y viajar sin afanes' },
  empresas: { nombre: 'Empresas', titulo: 'Ideas para vender y enviar mejor' },
  repartidores: { nombre: 'Repartidores', titulo: 'Para rendir más en la moto' },
  conductores: { nombre: 'Conductores', titulo: 'Para la vía entre Buenaventura y Cali' },
};
export interface Bloque {
  h: string;
  p?: string[];
  li?: string[];
}
export interface Articulo {
  slug: string;
  tema: Tema;
  titulo: string;
  resumen: string;
  foto: string;
  foco: string;
  minutos: number;
  bloques: Bloque[];
  /** `cliente:/…` abre la app de pedidos. */
  accion: { texto: string; ruta: string };
}

export const ARTICULOS: readonly Articulo[] = [
  {
    slug: 'que-llevar-en-tu-viaje-a-cali',
    tema: 'clientes',
    titulo: 'Qué llevar en tu viaje a Cali',
    resumen: 'La maleta justa, los papeles y lo que nadie recuerda.',
    foto: 'equipaje',
    foco: '50% 16%',
    minutos: 3,
    accion: { texto: 'Ver salidas a Cali', ruta: 'cliente:/cali' },
    bloques: [
      {
        h: 'Antes de salir',
        li: [
          'Tu cédula. Los menores viajan con su documento y con un adulto.',
          'El pase con el código QR, guardado en el celular.',
          'El resto del pasaje: el 70% se paga al subir.',
          'Celular cargado y un cable para el camino.',
        ],
      },
      {
        h: 'La maleta',
        p: [
          'Al comprar tu puesto dices qué llevas, y así el conductor guarda el espacio. Una maleta mediana y un bolso de mano suelen ser suficientes.',
          'Lo que vas a usar en el camino va contigo: agua, medicinas, audífonos y un saco. En la parte alta de la vía hace frío.',
        ],
      },
      {
        h: 'Si te mareas',
        p: [
          'La carretera tiene muchas curvas. Come liviano, mira hacia adelante y evita el celular durante las subidas. Los puestos de adelante se mueven menos.',
        ],
      },
      {
        h: 'El día del viaje',
        p: [
          'Llega 15 minutos antes al punto de encuentro. Compara la placa del carro con la de tu tiquete y muestra tu código QR.',
        ],
      },
    ],
  },
  {
    slug: 'enviar-un-paquete-sin-sorpresas',
    tema: 'clientes',
    titulo: 'Enviar un paquete sin sorpresas',
    resumen: 'Medidas, valor declarado y qué hacer al recibirlo.',
    foto: 'encomienda',
    foco: '50% 20%',
    minutos: 3,
    accion: { texto: 'Enviar un paquete', ruta: 'cliente:/cali/encomienda' },
    bloques: [
      {
        h: 'Mide la caja ya cerrada',
        p: [
          'El precio sale de tres datos: medidas, peso y valor. Mide largo, ancho y alto con la caja lista. Si no tienes metro, compárala con las cajas de ejemplo de la app.',
        ],
      },
      {
        h: 'Declara lo que vale de verdad',
        p: [
          'Si algo se pierde o se daña, Domix responde hasta por el valor que declaraste. Poner menos ahorra unos pesos hoy y puede salir caro después.',
        ],
      },
      {
        h: 'Lo que no se puede enviar',
        li: [
          'Dinero en efectivo y joyas sin declarar.',
          'Sustancias inflamables, tóxicas o corrosivas.',
          'Armas, explosivos y cualquier cosa prohibida por la ley.',
        ],
      },
      {
        h: 'Al recibir',
        p: [
          'Mira la caja antes de dar el PIN. Si llegó golpeada, toma una foto en ese momento y abre un caso en Soporte. Es mucho más fácil de resolver así.',
        ],
      },
    ],
  },
  {
    slug: 'pedir-bien-un-domicilio',
    tema: 'clientes',
    titulo: 'Un buen pedido llega más rápido',
    resumen: 'Tres detalles que le ahorran vueltas al repartidor, y tiempo a ti.',
    foto: 'en-casa',
    foco: '50% 22%',
    minutos: 2,
    accion: { texto: 'Pedir ahora', ruta: 'cliente:/pedir' },
    bloques: [
      {
        h: 'Pon el punto en el mapa',
        p: [
          'En muchos barrios la dirección no basta. Escríbela y después mueve el punto hasta tu puerta. El repartidor llega directo.',
        ],
      },
      {
        h: 'Deja una seña',
        p: [
          '«Casa verde, segundo piso, al lado de la panadería» vale más que tres llamadas. Escríbela en las indicaciones.',
        ],
      },
      {
        h: 'Elige según tu afán',
        li: [
          'Turbo, si lo necesitas ya.',
          'Normal, para casi todo.',
          'Entrega masiva, si mandas varios paquetes: cada uno sale más barato.',
        ],
      },
      {
        h: 'Guarda tu PIN',
        p: [
          'Es la prueba de que el pedido llegó a tus manos. Díctalo solo cuando ya lo tengas contigo, nunca por teléfono.',
        ],
      },
    ],
  },
  {
    slug: 'empacar-bien-un-pedido',
    tema: 'empresas',
    titulo: 'Cómo empacar para que nada llegue roto',
    resumen: 'La caja correcta, el relleno justo y la prueba de los cinco segundos.',
    foto: 'empaque',
    foco: '50% 16%',
    minutos: 3,
    accion: { texto: 'Armar mis cajas', ruta: '/empresas' },
    bloques: [
      {
        h: 'Primero el tamaño',
        p: [
          'Una caja muy grande deja que el producto baile. Una muy justa le pasa todos los golpes. Busca que quede un espacio de dos dedos por cada lado para el relleno.',
          'Si vendes varias referencias, mide cada una una sola vez: largo, ancho, alto y peso. Con eso sabes de inmediato qué caja le sirve a cada pedido.',
        ],
      },
      {
        h: 'Protege según lo que va',
        li: [
          'Ropa y textiles: bolsa sellada. Pesa menos y ocupa menos.',
          'Vidrio y cerámica: cada pieza envuelta por separado, y caja dentro de otra caja.',
          'Líquidos: tapa con cinta y bolsa plástica antes de la caja.',
          'Electrónicos: el empaque original y relleno en las esquinas.',
        ],
      },
      {
        h: 'La prueba de los cinco segundos',
        p: [
          'Cierra la caja y agítala suave durante cinco segundos. Si algo se mueve, falta relleno. El papel arrugado funciona muy bien y cuesta poco.',
        ],
      },
      {
        h: 'No pases de 25 kilos',
        p: [
          'Una caja que una sola persona levanta sin ayuda se cae menos. Si pesa más, divídela en dos y numera las cajas: 1 de 2 y 2 de 2.',
        ],
      },
    ],
  },
  {
    slug: 'factura-electronica-y-envios',
    tema: 'empresas',
    titulo: 'Factura electrónica y envío, en un solo lugar',
    resumen: 'Qué es el CUFE y por qué conviene que viaje con cada pedido.',
    foto: 'tienda',
    foco: '50% 20%',
    minutos: 3,
    accion: { texto: 'Conectar mi software', ruta: '/empresas' },
    bloques: [
      {
        h: 'Dos programas que no se hablan',
        p: [
          'Muchos negocios facturan en un programa y despachan por chat. El resultado es escribir dos veces el nombre, el celular y la dirección, y equivocarse en alguno.',
        ],
      },
      {
        h: 'Qué es el CUFE',
        p: [
          'Es el código único de cada factura electrónica: 96 caracteres que permiten encontrarla en la página de la DIAN. Está impreso en la factura y dentro de su código QR.',
          'Cuando guardas el CUFE junto al envío, cualquiera de tu equipo abre la factura con un toque y responde una duda del cliente sin buscar en correos.',
        ],
      },
      {
        h: 'Cómo lo hace Domix',
        li: [
          'Tú sigues facturando con el programa que ya usas. Domix no emite facturas por ti.',
          'Creas una llave en tu panel y se la das a quien maneja tu software.',
          'Cada venta crea el envío con sus productos y descuenta el inventario.',
          'El número y el CUFE quedan guardados en ese envío.',
        ],
      },
      {
        h: 'Si no tienes quién lo conecte',
        p: ['También puedes crear el envío a mano y pegar el CUFE. Toma menos de un minuto.'],
      },
    ],
  },
  {
    slug: 'cuanto-inventario-tener',
    tema: 'empresas',
    titulo: 'Cuánto inventario tener sin congelar tu plata',
    resumen: 'Una cuenta sencilla para saber cuándo pedir más.',
    foto: 'bodega',
    foco: '50% 12%',
    minutos: 4,
    accion: { texto: 'Guardar mi inventario', ruta: '/empresas' },
    bloques: [
      {
        h: 'El error más común',
        p: [
          'Comprar mucho de todo porque «sale más barato». Lo que no se vende ocupa espacio, se daña y es dinero quieto.',
        ],
      },
      {
        h: 'La cuenta',
        p: [
          'Mira cuántas unidades vendes al día de cada producto. Multiplícalo por los días que tarda tu proveedor en entregarte. A eso súmale unos días de reserva.',
          'Ejemplo: vendes 4 camisas al día y tu proveedor tarda 10 días. Necesitas 40. Con 5 días de reserva, son 60. Cuando te queden 60, pide más.',
        ],
      },
      {
        h: 'Pon una alarma por producto',
        p: [
          'En el panel de Domix cada producto tiene un mínimo. Cuando baja de ese número te lo mostramos en la primera pantalla, antes de que te quedes sin nada.',
        ],
      },
      {
        h: 'Revisa cada mes',
        li: [
          'Lo que no se movió en 60 días: haz un combo o una promoción.',
          'Lo que se agotó dos veces: sube el mínimo.',
          'Lo que devuelven mucho: revisa la foto y las medidas de tu publicación.',
        ],
      },
    ],
  },
  {
    slug: 'cuidar-la-moto',
    tema: 'repartidores',
    titulo: 'Cinco revisiones que te ahorran el taller',
    resumen: 'Dos minutos cada mañana, antes de conectarte.',
    foto: 'domi-moto',
    foco: '50% 24%',
    minutos: 3,
    accion: { texto: 'Registrar mi moto', ruta: '/repartidores' },
    bloques: [
      {
        h: 'Antes de arrancar',
        li: [
          'Llantas: presión y que no tengan grietas ni objetos clavados.',
          'Frenos: aprieta los dos. Si la palanca llega hasta el fondo, no salgas.',
          'Cadena: ni floja ni templada, y con lubricante.',
          'Luces y direccionales: que prendan todas.',
          'Aceite: míralo con la moto derecha y fría.',
        ],
      },
      {
        h: 'En Buenaventura llueve, y mucho',
        p: [
          'El agua y la sal del mar gastan más rápido la cadena y los frenos. Lava la moto con agua dulce y vuelve a lubricar la cadena después de un día de lluvia fuerte.',
          'Los primeros minutos de lluvia son los más peligrosos: el agua levanta el aceite de la vía. Baja la velocidad y frena con tiempo.',
        ],
      },
      {
        h: 'Tus papeles también se revisan',
        p: [
          'Pon en el calendario del celular la fecha del SOAT y de la tecnomecánica, con un mes de anticipación. Si se vencen, no puedes recibir pedidos.',
        ],
      },
    ],
  },
  {
    slug: 'mejores-horas-para-repartir',
    tema: 'repartidores',
    titulo: 'A qué horas conviene conectarse',
    resumen: 'Cómo encontrar tus mejores horas y gastar menos gasolina.',
    foto: 'reparto',
    foco: '50% 20%',
    minutos: 3,
    accion: { texto: 'Empezar a repartir', ruta: '/repartidores' },
    bloques: [
      {
        h: 'Piensa en lo que la gente necesita',
        li: [
          'En la mañana: documentos, farmacia y mercado.',
          'Al mediodía: almuerzos.',
          'En la tarde: compras y paquetes de tiendas.',
          'En la noche: comida y medicinas.',
        ],
      },
      {
        h: 'Usa tus propios datos',
        p: [
          'En Ganancias ves lo que hiciste cada día de la semana. Anota durante dos semanas a qué horas te conectaste. Tu mejor horario sale de ahí, no de lo que diga otro.',
        ],
      },
      {
        h: 'Mira la distancia, no solo el valor',
        p: [
          'Antes de aceptar ves cuánto ganas y qué tan lejos te queda la recogida. Un pedido un poco más barato, pero al lado, suele dejar más que uno lejos.',
        ],
      },
      {
        h: 'Espera en un buen lugar',
        p: [
          'Quédate cerca de comercios y con sombra. Dar vueltas mientras esperas gasta gasolina y cansa.',
        ],
      },
    ],
  },
  {
    slug: 'atender-bien-al-cliente',
    tema: 'repartidores',
    titulo: 'Cómo lograr cinco estrellas en cada entrega',
    resumen: 'Pequeños detalles que la gente sí recuerda.',
    foto: 'entrega-sol',
    foco: '50% 24%',
    minutos: 2,
    accion: { texto: 'Trabajar con Domix', ruta: '/repartidores' },
    bloques: [
      {
        h: 'Avisa',
        p: [
          'Un «Voy en camino» por el chat evita una llamada. Si hay trancón o llueve, dilo antes de que te pregunten.',
        ],
      },
      {
        h: 'Cuida lo que llevas',
        li: [
          'La comida va derecha y separada de lo demás.',
          'Revisa el paquete al recogerlo. Si viene golpeado, toma una foto.',
          'Con lluvia, protege la caja antes que tu chaqueta.',
        ],
      },
      {
        h: 'Al llegar',
        p: [
          'Saluda por el nombre, entrega en la mano y pide el PIN con calma. Ese número te protege a ti y al cliente: demuestra que el pedido llegó.',
        ],
      },
    ],
  },
  {
    slug: 'llenar-el-carro',
    tema: 'conductores',
    titulo: 'Cómo salir a Cali con el carro lleno',
    resumen: 'Elige bien el turno y completa con paquetes.',
    foto: 'viajeros',
    foco: '50% 22%',
    minutos: 3,
    accion: { texto: 'Registrar mi carro', ruta: '/conductores' },
    bloques: [
      {
        h: 'Toma el turno con tiempo',
        p: [
          'Mientras más temprano aparezca tu carro, más personas lo ven. En la app se pueden tomar turnos de hoy y de mañana.',
        ],
      },
      {
        h: 'Mira dónde esperan',
        p: [
          'En la pantalla de turnos ves cuántas personas pidieron carro para cada día. Si hay gente esperando, ese es tu turno.',
        ],
      },
      {
        h: 'Un puesto vacío puede llevar un paquete',
        p: [
          'En Envíos hay paquetes esperando carro. Lo mides en la app y ves cuánto te queda antes de aceptarlo.',
        ],
      },
      {
        h: 'Piensa en el regreso',
        p: [
          'Antes de salir de Buenaventura, toma el turno de vuelta desde Cali. Deja un margen para descansar y comer.',
        ],
      },
    ],
  },
  {
    slug: 'antes-de-bajar-a-la-via',
    tema: 'conductores',
    titulo: 'Lista de salida para la vía a Cali',
    resumen: 'Lo que revisa un conductor que viaja todos los días.',
    foto: 'camioneta-via',
    foco: '50% 62%',
    minutos: 3,
    accion: { texto: 'Tomar un turno', ruta: '/conductores' },
    bloques: [
      {
        h: 'El carro',
        li: [
          'Llantas, incluida la de repuesto.',
          'Frenos y líquido de frenos: la vía tiene bajadas largas.',
          'Plumillas y luces: la neblina llega sin avisar.',
          'Kit de carretera completo y botiquín.',
        ],
      },
      {
        h: 'La vía',
        p: [
          'Antes de salir consulta el estado de la carretera. En temporada de lluvias puede haber cierres por derrumbes. En Colombia el #767 informa sobre la vía desde el celular.',
        ],
      },
      {
        h: 'Tus pasajeros',
        p: [
          'Escanea el pase de cada uno, acomoda las maletas y confirma que todos lleven el cinturón. Si vas a demorarte, avisa por el chat.',
        ],
      },
      {
        h: 'Tú',
        p: [
          'Duerme bien la noche anterior. Si te da sueño, para. Cinco minutos de retraso no le arruinan el viaje a nadie.',
        ],
      },
    ],
  },
  {
    slug: 'pasajeros-que-vuelven',
    tema: 'conductores',
    titulo: 'Pasajeros que vuelven a viajar contigo',
    resumen: 'El servicio empieza antes de abrir la puerta.',
    foto: 'pasajera',
    foco: '50% 22%',
    minutos: 2,
    accion: { texto: 'Trabajar con Domix', ruta: '/conductores' },
    bloques: [
      {
        h: 'Limpio y fresco',
        p: [
          'Un carro limpio por dentro dice más que cualquier publicidad. Ten una bolsa para la basura y prueba el aire antes de recoger.',
        ],
      },
      {
        h: 'Puntual',
        p: [
          'Llega al punto de encuentro 15 minutos antes. Cada persona ya sabe su puesto, así que nadie tiene que discutir por la ventana.',
        ],
      },
      {
        h: 'Sin sorpresas con la plata',
        p: [
          'La app te muestra cuánto falta por pagar cada pasajero. Cobra solo eso, y ten cambio.',
        ],
      },
    ],
  },
];
export const deTema = (t: Tema) => ARTICULOS.filter((a) => a.tema === t);
