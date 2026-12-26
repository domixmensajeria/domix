/** Preguntas de cada página: las ve la gente y también van en los datos para Google. */
type Preguntas = Array<[pregunta: string, respuesta: string]>;

export const PREGUNTAS: Preguntas = [
  [
    '¿Necesito crear una cuenta?',
    'Solo tu celular. Te llega un código por WhatsApp o SMS, o entras con Google.',
  ],
  [
    '¿Cómo pago?',
    'En línea con tarjeta, Nequi, PSE, Bancolombia o DaviPlata, o con tu Saldo Domix. Los domicilios también se pueden pagar en efectivo.',
  ],
  [
    '¿Dónde entregan?',
    'En la Isla y el Continente, en Buenaventura, y en Cali. Entre las dos ciudades viajamos con placa blanca, ida y regreso.',
  ],
  [
    '¿Qué pasa si algo sale mal?',
    'Abres un caso en Soporte, con fotos o notas de voz, y ves cómo avanza hasta que queda resuelto.',
  ],
];

export const PREGUNTAS_EMPRESA: Preguntas = [
  ['¿Hay un mínimo?', 'No. Puedes empezar con una sola caja y despachar desde una venta.'],
  [
    '¿Cuánto cuesta?',
    'Guardar cuesta desde $1.000 por unidad al mes, y cada envío desde $6.000. Si envías mucho, acordamos una tarifa.',
  ],
  [
    '¿Domix hace mi factura electrónica?',
    'No. Tú facturas ante la DIAN con el programa que ya usas. Domix guarda el número y el CUFE en cada envío, y tu programa puede enviarlos solo.',
  ],
  [
    '¿Puedo conectar mi tienda en línea?',
    'Sí, con nuestra API. Creas una llave en tu panel y quien maneja tu tienda la conecta. Hay ejemplos listos para copiar.',
  ],
  [
    '¿Dónde están las bodegas?',
    'En Buenaventura y en Cali. Escoges a cuál llegan tus cajas, y podemos recogerlas.',
  ],
];

export const PREGUNTAS_MOTO: Preguntas = [
  ['¿Tengo horario?', 'No. Te conectas y te desconectas cuando quieras.'],
  [
    '¿Cuándo me pagan?',
    'Lo que ganas aparece en tu saldo. Pides el retiro a Nequi, DaviPlata o Bancolombia.',
  ],
  [
    '¿Cuánto tarda el registro?',
    'Crear la cuenta toma un minuto. Empiezas a recibir pedidos cuando aprobamos tus documentos.',
  ],
];

export const PREGUNTAS_CARRO: Preguntas = [
  ['¿Y si no se llena?', 'Tú decides cuándo salir, y puedes completar con paquetes.'],
  [
    '¿Solo hago viajes?',
    'No. También puedes tomar mandados en la ciudad y paquetes entre Buenaventura y Cali.',
  ],
  [
    '¿Cuándo me pagan?',
    'El 70% te lo paga el pasajero al subir. Domix te envía el resto entre 24 y 48 horas después.',
  ],
];
