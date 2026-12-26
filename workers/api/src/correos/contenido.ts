import { ARTICULOS, type Tema } from '@domix/core/blog';
import { NEGOCIOS, OPERADORES, SITIO, type Bloque, type Correo, type Tono } from './plantilla';

export type RolCorreo = 'cliente' | 'repartidor' | 'placa_blanca' | 'empresa';
/** Portada: la dibuja `scripts/portadas.mjs` con estas instrucciones. `*palabra*` va resaltada. */
export interface Portada {
  estilo: 'foto' | 'tarjeta' | 'tiras' | 'duo';
  fotos: string[];
  frase: string;
  sello?: string;
  nota?: string;
}
export interface PasoCorreo {
  asunto: string;
  previa: string;
  portada: Portada;
  titulo: string;
  texto: string;
  cta: [string, string];
  bloques: Bloque[];
  blog: [string, string];
}

const app = (r = '') => `${OPERADORES}${r}`;
const web = (r = '') => `${SITIO}${r}`;
const neg = (r = '') => `${NEGOCIOS}${r}`;

export const ROLES: Record<
  RolCorreo,
  { nombre: string; tema: Tema; tono: Tono; motivo: string; enlaces: Array<[string, string]> }
> = {
  cliente: {
    nombre: 'Clientes',
    tema: 'clientes',
    tono: 'salvia',
    motivo: 'Recibes este correo porque tienes una cuenta en Domix.',
    enlaces: [
      ['Pedir un domicilio', web('/pedir')],
      ['Viajar a Cali', web('/cali')],
      ['Enviar un paquete', web('/cali/encomienda')],
    ],
  },
  repartidor: {
    nombre: 'Repartidores',
    tema: 'repartidores',
    tono: 'arena',
    motivo: 'Recibes este correo porque te registraste para repartir con Domix.',
    enlaces: [
      ['Abrir mi cabina', app('/home')],
      ['Mis ganancias', app('/ganancias')],
      ['Soporte', app('/soporte')],
    ],
  },
  placa_blanca: {
    nombre: 'Placa blanca',
    tema: 'conductores',
    tono: 'durazno',
    motivo: 'Recibes este correo porque registraste tu placa blanca en Domix.',
    enlaces: [
      ['Tomar un turno', app('/cali/programar')],
      ['Paquetes por llevar', app('/envios')],
      ['Soporte', app('/soporte')],
    ],
  },
  empresa: {
    nombre: 'Empresas',
    tema: 'empresas',
    tono: 'crema',
    motivo: 'Recibes este correo porque tu empresa tiene cuenta en Domix.',
    enlaces: [
      ['Mi inventario', app('/empresa/inventario')],
      ['Crear un envío', app('/empresa/envios/nuevo')],
      ['Conectar mi software', app('/empresa/conexion')],
    ],
  },
};

export const SECUENCIAS: Record<RolCorreo, Record<string, PasoCorreo>> = {
  cliente: {
    hola: {
      asunto: '{nombre}, tu cuenta Domix está lista',
      previa: 'Domicilios, mandados y viajes a Cali desde un solo lugar.',
      portada: {
        estilo: 'foto',
        fotos: ['pide-todo'],
        frase: 'Pide. Síguelo. *Recíbelo.*',
        nota: 'Buenaventura y Cali',
      },
      titulo: 'Hola, {nombre}. ¿Qué te llevamos hoy?',
      texto:
        'Tu cuenta quedó lista. Con ella pides, pagas y sigues cada entrega en el mapa, sin llamadas.',
      cta: ['Hacer mi primer pedido', web('/pedir')],
      bloques: [
        {
          t: 'duo',
          titulo: 'Empieza por aquí',
          tarjetas: [
            {
              foto: 'mercado',
              titulo: 'Domicilios y mandados',
              texto: 'Mercado, farmacia, comida o una diligencia. Desde $6.000.',
              boton: ['Pedir', web('/pedir')],
            },
            {
              foto: 'viajeros',
              titulo: 'Viajes a Cali',
              texto: 'Escoges tu puesto en el carro. Hay salidas cada 35 minutos.',
              boton: ['Ver salidas', web('/cali')],
            },
          ],
        },
        {
          t: 'pasos',
          titulo: 'Así funciona',
          pasos: [
            ['Dinos dónde', 'Escribe la dirección y ajusta el punto en el mapa.'],
            ['Mira el precio', 'Lo ves completo antes de confirmar.'],
            ['Síguelo en vivo', 'Entregamos con tu PIN, en tus manos.'],
          ],
        },
      ],
      blog: ['pedir-bien-un-domicilio', 'que-llevar-en-tu-viaje-a-cali'],
    },
    dia3: {
      asunto: 'Tres detalles para que tu pedido llegue más rápido',
      previa: 'El punto en el mapa, una seña y tu PIN.',
      portada: { estilo: 'tarjeta', fotos: ['entrega-puerta'], frase: 'Directo a *tu puerta*' },
      titulo: 'Menos vueltas, más rápido',
      texto:
        'Un buen pedido empieza con una buena dirección. Con esto el repartidor te encuentra a la primera.',
      cta: ['Pedir ahora', web('/pedir')],
      bloques: [
        {
          t: 'lista',
          titulo: 'Antes de confirmar',
          puntos: [
            'Mueve el punto del mapa hasta tu puerta.',
            'Escribe una seña: color de la casa, piso o negocio cercano.',
            'Ten a la mano tu PIN y díctalo solo con el pedido en la mano.',
          ],
        },
        {
          t: 'franja',
          filas: [
            {
              foto: 'farmacia',
              titulo: '¿Una medicina?',
              texto: 'Pide un mandado, adjunta la foto de la fórmula y te la llevamos.',
              boton: ['Pedir un mandado', web('/pedir?tipo=mandado')],
            },
            {
              foto: 'mercado-casa',
              titulo: 'El mercado, hecho',
              texto: 'Escribe la lista, hacemos la compra y te la llevamos a casa.',
              boton: ['Pedir mercado', web('/pedir?tipo=mandado')],
            },
          ],
        },
      ],
      blog: ['pedir-bien-un-domicilio', 'enviar-un-paquete-sin-sorpresas'],
    },
    dia10: {
      asunto: '¿Cali este fin de semana?',
      previa: 'Escoge tu puesto y viaja con conductor verificado.',
      portada: {
        estilo: 'foto',
        fotos: ['pasajera'],
        frase: 'La ventana *es tuya*',
        nota: 'Buenaventura a Cali',
        sello: 'Cada 35 min',
      },
      titulo: 'Tu puesto, el que tú escojas',
      texto:
        'Ves el carro por dentro, eliges el asiento y apartas con el 30%. El resto lo pagas al subir.',
      cta: ['Escoger mi puesto', web('/cali')],
      bloques: [
        {
          t: 'pasos',
          titulo: 'De la app al carro',
          pasos: [
            ['Elige la hora', 'Hay salidas desde las dos ciudades, hoy y mañana.'],
            ['Aparta con el 30%', 'Tarjeta, Nequi, PSE, Bancolombia o DaviPlata.'],
            ['Muestra tu QR', 'El conductor lo escanea y listo, a viajar.'],
          ],
        },
        {
          t: 'duo',
          titulo: 'Viaja o envía',
          tarjetas: [
            {
              foto: 'equipaje',
              titulo: 'Tu maleta tiene espacio',
              texto: 'Dinos qué llevas y el conductor guarda el lugar.',
              boton: ['Ver salidas', web('/cali')],
            },
            {
              foto: 'encomienda',
              titulo: '¿Solo va el paquete?',
              texto: 'Lo recogemos y lo entregamos con seguimiento por etapas.',
              boton: ['Enviar paquete', web('/cali/encomienda')],
            },
          ],
        },
      ],
      blog: ['que-llevar-en-tu-viaje-a-cali', 'enviar-un-paquete-sin-sorpresas'],
    },
    dia21: {
      asunto: 'Cada pedido te devuelve algo',
      previa: 'Así se suman y se usan tus Puntos Domix.',
      portada: { estilo: 'tarjeta', fotos: ['en-casa'], frase: 'Pides, sumas y *ahorras*' },
      titulo: 'Tus puntos valen plata',
      texto:
        'Cada servicio entregado suma puntos. Cuando completes el mínimo los pasas a tu Saldo Domix y pagas con ellos.',
      cta: ['Ver mis puntos', web('/cuenta')],
      bloques: [
        {
          t: 'cifra',
          cifra: '1 punto',
          titulo: 'por cada $2.000',
          texto: 'Cada punto vale $20 y dura 60 días.',
        },
        {
          t: 'franja',
          filas: [
            {
              foto: 'paga-facil',
              titulo: 'Paga sin efectivo',
              texto: 'Recarga tu Saldo Domix y confirma tus pedidos con un toque.',
              boton: ['Recargar', web('/recargar')],
            },
            {
              foto: 'entrega-sol',
              titulo: 'Pide para alguien más',
              texto:
                'Un detalle, el mercado de tu mamá o esos documentos. Tú pagas y le llega a su puerta.',
              boton: ['Pedir', web('/pedir')],
            },
          ],
        },
      ],
      blog: ['pedir-bien-un-domicilio', 'que-llevar-en-tu-viaje-a-cali'],
    },
    dia35: {
      asunto: '¿Vendes algo? Nosotros lo entregamos',
      previa: 'Hasta 60 entregas en una ruta, desde $4.000 cada una.',
      portada: {
        estilo: 'tiras',
        fotos: ['tienda', 'empaque', 'reparto'],
        frase: 'Tú vendes. *Domix entrega.*',
      },
      titulo: 'Tu negocio también cabe en Domix',
      texto:
        'Si vendes por WhatsApp, Instagram o en tu local, programa todas tus entregas de una vez y tu cliente las sigue en el mapa.',
      cta: ['Programar entregas', web('/masiva')],
      bloques: [
        {
          t: 'cifra',
          cifra: '$4.000',
          titulo: 'por entrega en rutas grandes',
          texto: 'Mientras más envías, menos pagas. Sin contratos ni mínimos.',
        },
        {
          t: 'duo',
          tarjetas: [
            {
              foto: 'bodega',
              titulo: 'Te guardamos la mercancía',
              texto: 'Bodega en Buenaventura y Cali, sin pagar arriendo.',
              boton: ['Conocer', neg('/empresas')],
            },
            {
              foto: 'negocio-abierto',
              titulo: 'Empieza con una',
              texto: 'Una entrega o sesenta: el proceso es el mismo.',
              boton: ['Ver precios', neg('/')],
            },
          ],
        },
      ],
      blog: ['empacar-bien-un-pedido', 'enviar-un-paquete-sin-sorpresas'],
    },
  },

  repartidor: {
    hola: {
      asunto: '{nombre}, ya casi arrancas con Domix',
      previa: 'Sube tus documentos y te avisamos cuando estés aprobado.',
      portada: {
        estilo: 'foto',
        fotos: ['domi-moto'],
        frase: 'Tu moto. *Tus horas.*',
        nota: 'Buenaventura',
      },
      titulo: 'Bienvenido al equipo, {nombre}',
      texto:
        'Confirmamos tu correo. Falta que revisemos tus documentos para que empieces a recibir pedidos.',
      cta: ['Seguir con mi registro', app('/registro')],
      bloques: [
        {
          t: 'pasos',
          titulo: 'Lo que sigue',
          pasos: [
            [
              'Sube tus documentos',
              'Cédula, licencia, SOAT y tecnomecánica. Con foto desde el celular.',
            ],
            ['Los revisamos', 'Te escribimos por WhatsApp y correo con la respuesta.'],
            ['Te conectas', 'Tocas un botón y ves los pedidos cercanos.'],
          ],
        },
        {
          t: 'duo',
          titulo: 'Por qué te va a gustar',
          tarjetas: [
            {
              foto: 'reparto',
              titulo: 'Sin jefe ni horario',
              texto: 'Te conectas y te desconectas cuando quieras.',
            },
            {
              foto: 'paga-facil',
              titulo: 'Cuentas claras',
              texto: 'Ves lo que ganas antes de aceptar cada pedido.',
            },
          ],
        },
      ],
      blog: ['mejores-horas-para-repartir', 'cuidar-la-moto'],
    },
    terminar_1: {
      asunto: '{nombre}, tu registro quedó a la mitad',
      previa: 'Lo que ya escribiste está guardado. Te falta muy poco.',
      portada: { estilo: 'tarjeta', fotos: ['entrega-sol'], frase: 'Te falta *un paso*' },
      titulo: 'Guardamos todo lo que escribiste',
      texto:
        'Abre tu registro y continúa donde ibas. Las fotos de los documentos se toman con el mismo celular.',
      cta: ['Terminar mi registro', app('/registro')],
      bloques: [
        {
          t: 'lista',
          titulo: 'Ten esto a la mano',
          puntos: [
            'Cédula por los dos lados.',
            'Licencia de conducción vigente.',
            'SOAT y tecnomecánica al día.',
            'Buena luz y el documento completo en la foto.',
          ],
        },
      ],
      blog: ['mejores-horas-para-repartir', 'atender-bien-al-cliente'],
    },
    terminar_2: {
      asunto: '¿Te ayudamos con tu registro?',
      previa: 'Si algo no te dejó seguir, te acompañamos por WhatsApp.',
      portada: { estilo: 'foto', fotos: ['equipo'], frase: 'Tu lugar *te espera*' },
      titulo: '¿Algo no te dejó seguir?',
      texto:
        'Si un documento no cargó o tienes una duda, respóndenos este correo o escríbenos por WhatsApp. Lo resolvemos contigo.',
      cta: ['Continuar', app('/registro')],
      bloques: [
        {
          t: 'franja',
          filas: [
            {
              foto: 'domi-moto',
              titulo: 'Pedidos cerca de ti',
              texto: 'Domicilios, mandados y rutas de negocios en Buenaventura.',
            },
            {
              foto: 'entrega-puerta',
              titulo: 'Entregas con PIN',
              texto: 'Cada entrega queda confirmada. Eso te cuida a ti y al cliente.',
            },
          ],
        },
      ],
      blog: ['cuidar-la-moto', 'mejores-horas-para-repartir'],
    },
    dia1: {
      asunto: 'Ya puedes recibir pedidos, {nombre}',
      previa: 'Conéctate, activa los avisos y acepta el primero.',
      portada: {
        estilo: 'tiras',
        fotos: ['domi-moto', 'mercado', 'entrega-sol'],
        frase: 'Hoy *arrancas*',
      },
      titulo: 'Tu cuenta está activa',
      texto:
        'Conéctate desde tu cabina. Cuando entre un pedido te suena el celular y ves el valor, la distancia y a dónde va.',
      cta: ['Conectarme', app('/home')],
      bloques: [
        {
          t: 'pasos',
          titulo: 'Tu primer pedido',
          pasos: [
            ['Activa los avisos', 'Así te enteras aunque tengas la app cerrada.'],
            ['Mira y acepta', 'Tu ganancia aparece antes de decir que sí.'],
            ['Cierra con el PIN', 'El cliente te lo dicta cuando recibe.'],
          ],
        },
        {
          t: 'lista',
          titulo: 'Sal preparado',
          puntos: [
            'Celular cargado y soporte firme en la moto.',
            'Maleta limpia y seca.',
            'Impermeable: en Buenaventura llueve cualquier día.',
          ],
        },
      ],
      blog: ['atender-bien-al-cliente', 'cuidar-la-moto'],
    },
    dia3: {
      asunto: 'Cómo lograr cinco estrellas',
      previa: 'Un saludo, un aviso y el paquete bien cuidado.',
      portada: {
        estilo: 'duo',
        fotos: ['entrega-sol', 'entrega-puerta'],
        frase: 'Que *te recuerden*',
      },
      titulo: 'Los detalles se notan',
      texto:
        'La gente recuerda a quien avisa, saluda y cuida lo que lleva. Son segundos, y se ven en tu calificación.',
      cta: ['Abrir mi cabina', app('/home')],
      bloques: [
        {
          t: 'pasos',
          titulo: 'En cada entrega',
          pasos: [
            ['Avisa', 'Un «Voy en camino» por el chat evita una llamada.'],
            ['Cuida', 'Con lluvia, protege primero la caja.'],
            ['Confirma', 'Entrega en la mano y pide el PIN con calma.'],
          ],
        },
        {
          t: 'cifra',
          cifra: 'PIN',
          titulo: 'Nunca entregues sin él',
          texto:
            'Es tu prueba de que el pedido llegó. Si el cliente no lo tiene, escríbele a Soporte desde la app.',
        },
      ],
      blog: ['atender-bien-al-cliente', 'mejores-horas-para-repartir'],
    },
    dia7: {
      asunto: 'Tu primera semana: mira tus mejores horas',
      previa: 'Lo que ganaste por día, y cómo usarlo.',
      portada: { estilo: 'tarjeta', fotos: ['reparto'], frase: 'Encuentra *tus horas*' },
      titulo: 'Una semana dice mucho',
      texto:
        'En Ganancias ves cuánto hiciste cada día. Busca tus mejores horas y conéctate justo ahí.',
      cta: ['Ver mis ganancias', app('/ganancias')],
      bloques: [
        {
          t: 'lista',
          titulo: 'Lo que más se pide',
          puntos: [
            'Mañana: documentos, farmacia y mercado.',
            'Mediodía: almuerzos.',
            'Tarde: compras y paquetes de tiendas.',
            'Noche: comida y medicinas.',
          ],
        },
        {
          t: 'franja',
          filas: [
            {
              foto: 'tienda',
              titulo: 'Espera cerca de los comercios',
              texto: 'Dar vueltas gasta gasolina. Un buen punto te acerca al siguiente pedido.',
            },
            {
              foto: 'paga-facil',
              titulo: 'Retira cuando quieras',
              texto: 'Tu saldo pasa a Nequi, DaviPlata o Bancolombia.',
              boton: ['Pedir un retiro', app('/ganancias')],
            },
          ],
        },
      ],
      blog: ['mejores-horas-para-repartir', 'cuidar-la-moto'],
    },
    dia14: {
      asunto: 'Cinco revisiones que te ahorran el taller',
      previa: 'Dos minutos cada mañana, antes de conectarte.',
      portada: {
        estilo: 'foto',
        fotos: ['domi-moto'],
        frase: 'Moto sana, *día completo*',
        sello: '2 min',
      },
      titulo: 'Cuida lo que te da de comer',
      texto:
        'La lluvia y la sal del mar gastan la cadena y los frenos más rápido. Esta revisión toma dos minutos.',
      cta: ['Abrir mi cabina', app('/home')],
      bloques: [
        {
          t: 'lista',
          titulo: 'Antes de arrancar',
          puntos: [
            'Llantas con buena presión y sin grietas.',
            'Los dos frenos firmes.',
            'Cadena lubricada, ni floja ni templada.',
            'Todas las luces encendidas.',
            'Aceite a nivel, con la moto fría.',
          ],
        },
        {
          t: 'cifra',
          cifra: 'SOAT',
          titulo: 'Anota la fecha de vencimiento',
          texto:
            'Si el SOAT o la tecnomecánica se vencen, no puedes recibir pedidos. Ponte una alarma un mes antes.',
        },
      ],
      blog: ['cuidar-la-moto', 'atender-bien-al-cliente'],
    },
    dia30: {
      asunto: 'Un mes en la vía con Domix',
      previa: 'Gracias por cada entrega. Esto es lo que puedes hacer ahora.',
      portada: {
        estilo: 'tiras',
        fotos: ['reparto', 'domi-moto', 'equipo'],
        frase: 'Un mes *juntos*',
      },
      titulo: 'Gracias por mover a Buenaventura',
      texto:
        'Detrás de cada entrega hay alguien que confió en ti. Cuéntanos qué mejorarías: leemos todo.',
      cta: ['Dar mi opinión', app('/soporte')],
      bloques: [
        {
          t: 'duo',
          titulo: 'Para seguir creciendo',
          tarjetas: [
            {
              foto: 'equipo',
              titulo: 'Trae a un amigo',
              texto: 'Si conoces a alguien con moto y ganas, compártele el registro.',
              boton: ['Compartir', neg('/repartidores')],
            },
            {
              foto: 'van',
              titulo: '¿Tienes placa blanca?',
              texto: 'También puedes llevar pasajeros y paquetes a Cali.',
              boton: ['Conocer', neg('/conductores')],
            },
          ],
        },
      ],
      blog: ['mejores-horas-para-repartir', 'atender-bien-al-cliente'],
    },
  },

  placa_blanca: {
    hola: {
      asunto: '{nombre}, tu carro ya tiene lugar en Domix',
      previa: 'Sube los papeles del carro y empieza a tomar turnos.',
      portada: {
        estilo: 'foto',
        fotos: ['camioneta-via'],
        frase: 'Tu carro. *Lleno a Cali.*',
        nota: 'Placa blanca',
      },
      titulo: 'Bienvenido a la ruta, {nombre}',
      texto:
        'Confirmamos tu correo. Apenas revisemos los documentos podrás tomar turnos y los pasajeros comprarán su puesto en tu carro.',
      cta: ['Seguir con mi registro', app('/registro')],
      bloques: [
        {
          t: 'pasos',
          titulo: 'Lo que sigue',
          pasos: [
            ['Sube los papeles', 'Licencia, tarjeta de operación, SOAT y tecnomecánica.'],
            ['Los revisamos', 'Te avisamos por WhatsApp y correo.'],
            ['Tomas tu turno', 'Hay salidas cada 35 minutos, hoy y mañana.'],
          ],
        },
        {
          t: 'duo',
          titulo: 'Tres formas de ganar',
          tarjetas: [
            {
              foto: 'viajeros',
              titulo: 'Pasajeros',
              texto: 'Cada uno llega con su puesto elegido y su pase.',
            },
            {
              foto: 'van',
              titulo: 'Paquetes',
              texto: 'El espacio que sobra también paga. Y puedes hacer mandados en la ciudad.',
            },
          ],
        },
      ],
      blog: ['llenar-el-carro', 'antes-de-bajar-a-la-via'],
    },
    terminar_1: {
      asunto: '{nombre}, tu carro está a un paso de la ruta',
      previa: 'Tu registro está guardado. Continúa donde ibas.',
      portada: { estilo: 'tarjeta', fotos: ['van'], frase: 'Casi *en la vía*' },
      titulo: 'Tu registro está guardado',
      texto:
        'Solo faltan algunos documentos del carro. Tómales foto con buena luz y envíalos desde la app.',
      cta: ['Terminar mi registro', app('/registro')],
      bloques: [
        {
          t: 'lista',
          titulo: 'Ten esto a la mano',
          puntos: [
            'Licencia de conducción vigente.',
            'Tarjeta de operación del vehículo.',
            'SOAT y tecnomecánica al día.',
            'Una foto del carro donde se vea la placa.',
          ],
        },
      ],
      blog: ['llenar-el-carro', 'pasajeros-que-vuelven'],
    },
    terminar_2: {
      asunto: '¿Te ayudamos con los papeles del carro?',
      previa: 'Escríbenos y lo resolvemos contigo.',
      portada: { estilo: 'foto', fotos: ['carretera'], frase: 'La ruta *sigue ahí*' },
      titulo: 'Lo resolvemos contigo',
      texto:
        'Si un documento no cargó o no sabes cuál subir, responde este correo o escríbenos por WhatsApp.',
      cta: ['Continuar', app('/registro')],
      bloques: [
        {
          t: 'franja',
          filas: [
            {
              foto: 'pasajera',
              titulo: 'Puestos vendidos antes de salir',
              texto: 'Cada pasajero aparta en línea y paga el resto al subir.',
            },
            {
              foto: 'van',
              titulo: 'Tú decides cuándo',
              texto: 'Tomas los turnos que te sirven, sin cumplir una cuota.',
            },
          ],
        },
      ],
      blog: ['antes-de-bajar-a-la-via', 'llenar-el-carro'],
    },
    dia1: {
      asunto: 'Estás aprobado: toma tu primer turno',
      previa: 'Elige la hora y los pasajeros empiezan a comprar.',
      portada: {
        estilo: 'tiras',
        fotos: ['camioneta-via', 'viajeros', 'carretera'],
        frase: 'Próxima parada: *Cali*',
      },
      titulo: 'Tu carro ya puede salir',
      texto:
        'Toma un turno y aparece de inmediato para los pasajeros. Mientras más temprano lo tomes, más gente lo ve.',
      cta: ['Tomar un turno', app('/cali/programar')],
      bloques: [
        {
          t: 'pasos',
          titulo: 'El día del viaje',
          pasos: [
            ['Llega 15 minutos antes', 'Los pasajeros te esperan en el punto de encuentro.'],
            ['Escanea cada pase', 'La app te dice quién es y en qué puesto va.'],
            ['Cobra lo que falta', 'El 70% te lo pagan al subir.'],
          ],
        },
        {
          t: 'cifra',
          cifra: '35 min',
          titulo: 'entre una salida y otra',
          texto: 'Desde Buenaventura y desde Cali, para hoy y para mañana.',
        },
      ],
      blog: ['llenar-el-carro', 'antes-de-bajar-a-la-via'],
    },
    dia3: {
      asunto: 'Un puesto vacío puede llevar un paquete',
      previa: 'Mira los paquetes que esperan carro.',
      portada: { estilo: 'tarjeta', fotos: ['van'], frase: 'El baúl *también paga*' },
      titulo: 'Completa el viaje con paquetes',
      texto:
        'Hay paquetes esperando carro entre las dos ciudades. Ves medidas, peso y cuánto te queda antes de aceptar.',
      cta: ['Ver paquetes', app('/envios')],
      bloques: [
        {
          t: 'pasos',
          titulo: 'Cómo se lleva uno',
          pasos: [
            ['Escógelo', 'Que quepa sin quitarle espacio a las maletas.'],
            ['Revísalo al recoger', 'Si viene golpeado, toma una foto.'],
            ['Entrega con PIN', 'Así queda confirmado y pagado.'],
          ],
        },
      ],
      blog: ['llenar-el-carro', 'pasajeros-que-vuelven'],
    },
    dia7: {
      asunto: 'Pasajeros que vuelven a viajar contigo',
      previa: 'Limpio, puntual y sin sorpresas con la plata.',
      portada: { estilo: 'duo', fotos: ['pasajera', 'viajeros'], frase: 'Que *repitan* contigo' },
      titulo: 'El servicio empieza antes de abrir la puerta',
      texto: 'Un carro fresco y una salida a tiempo valen más que cualquier publicidad.',
      cta: ['Ver mis turnos', app('/cali')],
      bloques: [
        {
          t: 'lista',
          titulo: 'Tu rutina antes de cada viaje',
          puntos: [
            'Interior limpio y una bolsa para la basura.',
            'Aire probado antes de recoger.',
            'Cambio para quien paga en efectivo.',
            'Un mensaje por el chat si vas a demorarte.',
          ],
        },
        {
          t: 'franja',
          filas: [
            {
              foto: 'equipaje',
              titulo: 'Maletas en orden',
              texto: 'Ves desde antes qué equipaje trae cada quien. Acomoda primero lo grande.',
            },
          ],
        },
      ],
      blog: ['pasajeros-que-vuelven', 'antes-de-bajar-a-la-via'],
    },
    dia14: {
      asunto: 'Lista de salida para la vía a Cali',
      previa: 'Lo que revisa quien viaja todos los días.',
      portada: {
        estilo: 'foto',
        fotos: ['carretera'],
        frase: 'Vuelve *siempre a casa*',
        sello: '#767',
      },
      titulo: 'La vía se respeta',
      texto:
        'Curvas, neblina y bajadas largas. Una revisión corta antes de salir te cuida a ti y a los tuyos.',
      cta: ['Tomar un turno', app('/cali/programar')],
      bloques: [
        {
          t: 'lista',
          titulo: 'Revisa antes de salir',
          puntos: [
            'Llantas, incluida la de repuesto.',
            'Frenos y líquido de frenos.',
            'Plumillas y luces para la neblina.',
            'Kit de carretera y botiquín.',
          ],
        },
        {
          t: 'cifra',
          cifra: '#767',
          titulo: 'Estado de la vía',
          texto: 'Llama desde el celular antes de salir, sobre todo en temporada de lluvias.',
        },
      ],
      blog: ['antes-de-bajar-a-la-via', 'llenar-el-carro'],
    },
    dia30: {
      asunto: 'Un mes en la ruta con Domix',
      previa: 'Gracias por cada viaje. Planea el siguiente mes.',
      portada: {
        estilo: 'tiras',
        fotos: ['carretera', 'camioneta-via', 'pasajera'],
        frase: 'Un mes *de camino*',
      },
      titulo: 'Gracias por unir dos ciudades',
      texto:
        'Cuéntanos qué mejorarías de los turnos, los pagos o la app. Lo que nos dices cambia lo que hacemos.',
      cta: ['Dar mi opinión', app('/soporte')],
      bloques: [
        {
          t: 'duo',
          titulo: 'Para el próximo mes',
          tarjetas: [
            {
              foto: 'camioneta-via',
              titulo: 'Arma ida y regreso',
              texto: 'Toma los dos turnos y evita volver vacío.',
              boton: ['Ver turnos', app('/cali/programar')],
            },
            {
              foto: 'mercado',
              titulo: 'Entre viajes, mandados',
              texto: 'También puedes hacer servicios en la ciudad.',
              boton: ['Ver pedidos', app('/home')],
            },
          ],
        },
      ],
      blog: ['pasajeros-que-vuelven', 'llenar-el-carro'],
    },
  },

  empresa: {
    hola: {
      asunto: 'La bodega de {empresa} ya está abierta',
      previa: 'Crea tu primer producto y cuéntanos qué cajas nos mandas.',
      portada: {
        estilo: 'foto',
        fotos: ['bodega'],
        frase: 'Tu bodega. *Sin arriendo.*',
        nota: 'Buenaventura y Cali',
      },
      titulo: 'Hola, {nombre}. Empecemos',
      texto:
        'Tu panel quedó listo. Desde ahí guardas inventario, creas envíos y ves cada entrega hasta la puerta de tu cliente.',
      cta: ['Abrir mi panel', app('/empresa')],
      bloques: [
        {
          t: 'pasos',
          titulo: 'Tu primer envío en tres pasos',
          pasos: [
            ['Crea tus productos', 'Nombre, medidas y peso. Una sola vez.'],
            ['Mándanos tus cajas', 'La app te dice cuántas y cómo armarlas.'],
            ['Vende', 'Creas el envío y nosotros empacamos y entregamos.'],
          ],
        },
        {
          t: 'duo',
          tarjetas: [
            {
              foto: 'empaque',
              titulo: 'Empacamos por ti',
              texto: 'Cada pedido sale en el tamaño que le corresponde.',
            },
            {
              foto: 'entrega-puerta',
              titulo: 'Tu cliente lo sigue',
              texto: 'Mapa en vivo y entrega con PIN.',
            },
          ],
        },
      ],
      blog: ['empacar-bien-un-pedido', 'cuanto-inventario-tener'],
    },
    dia2: {
      asunto: 'Cómo armar cajas que llegan enteras',
      previa: 'Tamaño, relleno y la prueba de los cinco segundos.',
      portada: { estilo: 'tarjeta', fotos: ['empaque'], frase: 'Bien empacado, *bien entregado*' },
      titulo: 'La caja correcta ahorra dos veces',
      texto:
        'Pagas menos espacio y nada llega roto. En tu panel escoges los productos y te mostramos la caja en 3D.',
      cta: ['Armar mis cajas', app('/empresa/cajas')],
      bloques: [
        {
          t: 'lista',
          titulo: 'Antes de cerrar',
          puntos: [
            'Dos dedos de espacio por lado para el relleno.',
            'Vidrio y cerámica: cada pieza envuelta.',
            'Agítala cinco segundos. Si algo suena, falta relleno.',
            'Máximo 25 kilos por caja.',
          ],
        },
        {
          t: 'franja',
          filas: [
            {
              foto: 'medir',
              titulo: 'Mide una sola vez',
              texto: 'Largo, ancho, alto y peso quedan guardados con el producto.',
              boton: ['Crear producto', app('/empresa/inventario')],
            },
          ],
        },
      ],
      blog: ['empacar-bien-un-pedido', 'cuanto-inventario-tener'],
    },
    dia5: {
      asunto: 'Tu factura electrónica puede crear el envío',
      previa: 'Conecta tu software y deja de escribir todo dos veces.',
      portada: {
        estilo: 'tiras',
        fotos: ['tienda', 'bodega', 'paga-facil'],
        frase: 'Factura y envío, *conectados*',
      },
      titulo: 'Deja de copiar direcciones',
      texto:
        'Conecta el programa con el que facturas. Cada venta crea el envío, descuenta el inventario y guarda el CUFE de la DIAN.',
      cta: ['Conectar mi software', app('/empresa/conexion')],
      bloques: [
        {
          t: 'pasos',
          titulo: 'Cómo se conecta',
          pasos: [
            ['Crea una llave', 'En tu panel, en Conexión.'],
            ['Dásela a tu técnico', 'La guía está en la misma pantalla.'],
            ['Vende como siempre', 'Los envíos aparecen solos.'],
          ],
        },
        {
          t: 'cifra',
          cifra: '1 minuto',
          titulo: 'si prefieres hacerlo a mano',
          texto: 'Creas el envío y pegas el número de factura y el CUFE.',
        },
      ],
      blog: ['factura-electronica-y-envios', 'empacar-bien-un-pedido'],
    },
    dia10: {
      asunto: '¿Cuánto inventario deberías tener?',
      previa: 'Una cuenta sencilla para no congelar tu plata.',
      portada: { estilo: 'foto', fotos: ['bodega'], frase: 'Ni mucho, *ni poco*', sello: '4 min' },
      titulo: 'Que nada se agote ni se quede quieto',
      texto:
        'Tu panel te avisa cuando un producto está por acabarse. Con esta cuenta sabes cuántos pedir.',
      cta: ['Ver mi inventario', app('/empresa/inventario')],
      bloques: [
        {
          t: 'cifra',
          cifra: 'Ventas × días',
          titulo: 'más cinco días de respaldo',
          texto: 'Si vendes 4 al día y tu proveedor tarda 10 días, pide más cuando te queden 60.',
        },
        {
          t: 'duo',
          tarjetas: [
            {
              foto: 'bodega',
              titulo: 'Repón a tiempo',
              texto: 'Manda tus cajas antes de quedar en cero.',
              boton: ['Enviar cajas', app('/empresa/cajas')],
            },
            {
              foto: 'puerto',
              titulo: '¿Importas?',
              texto: 'Nuestra bodega de Buenaventura queda en la ciudad del puerto.',
              boton: ['Hablar', 'https://wa.me/573157924906'],
            },
          ],
        },
      ],
      blog: ['cuanto-inventario-tener', 'factura-electronica-y-envios'],
    },
    dia20: {
      asunto: 'Tu negocio, en dos ciudades',
      previa: 'Entregas en Buenaventura y Cali desde el mismo panel.',
      portada: { estilo: 'duo', fotos: ['tienda', 'reparto'], frase: 'Vende en *dos ciudades*' },
      titulo: 'Tu próximo cliente está al otro lado de la montaña',
      texto:
        'Guarda parte de tu inventario en la otra ciudad y llega más rápido, sin abrir otro local.',
      cta: ['Crear un envío', app('/empresa/envios/nuevo')],
      bloques: [
        {
          t: 'franja',
          filas: [
            {
              foto: 'camioneta-via',
              titulo: 'Salidas todos los días',
              texto: 'Tu mercancía viaja entre las dos bodegas en carros verificados.',
            },
            {
              foto: 'mercado-casa',
              titulo: 'Hasta la puerta',
              texto: 'Tu cliente recibe con PIN y tú ves la confirmación.',
            },
          ],
        },
        {
          t: 'lista',
          titulo: 'Dilo en tu tienda',
          puntos: [
            '«Envíos en Buenaventura y Cali».',
            '«Sigue tu pedido en el mapa».',
            '«Entrega segura con PIN».',
          ],
        },
      ],
      blog: ['cuanto-inventario-tener', 'empacar-bien-un-pedido'],
    },
  },
};

/** Frase de Manuelle en los momentos que importan. En los demás consejos va solo su firma. */
const DE_MANUELLE: Record<string, string> = {
  'cliente-hola': 'Gracias por confiar en nosotros.',
  'repartidor-hola': 'Qué bueno tenerte en el equipo.',
  'placa_blanca-hola': 'Qué bueno tenerte en la ruta.',
  'empresa-hola': 'Cuenta conmigo para hacer crecer tu negocio.',
  'repartidor-dia1': 'Bienvenido. Hoy empieza lo bueno.',
  'placa_blanca-dia1': 'Bienvenido. Buen viaje.',
  'repartidor-terminar_2': 'Responde este correo y te ayudamos.',
  'placa_blanca-terminar_2': 'Responde este correo y te ayudamos.',
  'repartidor-dia30': 'Gracias por este primer mes.',
  'placa_blanca-dia30': 'Gracias por este primer mes.',
};

export const nombrePortada = (rol: RolCorreo, paso: string) => `${rol}-${paso.replace('_', '-')}`;
const API = 'https://api.domixmensajeria.com';

/** Arma el correo de un paso con los datos de la persona. `null` si ese paso no existe. */
export function correoDe(
  rol: RolCorreo,
  paso: string,
  datos: { nombre?: string | null; empresa?: string | null; baja?: string } = {},
): (Correo & { asunto: string }) | null {
  const p = SECUENCIAS[rol]?.[paso];
  if (!p) return null;
  const r = ROLES[rol];
  const nombre = (datos.nombre ?? '').replace(/[*{}]/g, '').trim().split(/\s+/)[0] ?? '';
  const empresa = (datos.empresa ?? '').replace(/[*{}]/g, '').trim() || 'tu negocio';
  // Sin nombre se quita también la coma: «{nombre}, ya casi…» queda «Ya casi…».
  const poner = (t: string) => {
    const x = nombre
      ? t.replace(/\{nombre\}/g, nombre)
      : t.replace(/\{nombre\}, /g, '').replace(/, \{nombre\}/g, '');
    const y = x.replace(/\{empresa\}/g, empresa);
    return y.charAt(0).toUpperCase() + y.slice(1);
  };
  return {
    asunto: poner(p.asunto),
    previa: poner(p.previa),
    portada: { img: nombrePortada(rol, paso), alt: p.portada.frase.replace(/\*/g, '') },
    titulo: poner(p.titulo),
    texto: poner(p.texto),
    cta: p.cta,
    tono: r.tono,
    firma: DE_MANUELLE[`${rol}-${paso}`] ?? true,
    bloques: p.bloques,
    blog: {
      titulo: 'Para leer',
      url: `${NEGOCIOS}/blog?tema=${r.tema}`,
      articulos: p.blog.flatMap((slug) => {
        const a = ARTICULOS.find((x) => x.slug === slug);
        return a
          ? [
              {
                foto: a.foto,
                titulo: a.titulo,
                texto: a.resumen,
                url: `${NEGOCIOS}/blog/${a.slug}`,
              },
            ]
          : [];
      }),
    },
    enlaces: r.enlaces,
    motivo: r.motivo,
    ver: `${API}/api/correos/ver/${rol}/${paso}`,
    ...(datos.baja ? { baja: datos.baja } : {}),
  };
}
