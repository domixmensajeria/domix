import type { UrbanServiceKey } from '@domix/core/viewmodels';
import type { PedidoDraft } from './pedidoDraft';

/** Qué se le pregunta a la persona en cada servicio. */
export const PREGUNTA: Record<
  UrbanServiceKey,
  { titulo: string; ejemplo: string; atajos: string[] }
> = {
  mandado: {
    titulo: '¿Qué necesitas?',
    ejemplo: 'Ej. Compra 2 libras de arroz, 1 aceite y 6 huevos en la tienda',
    atajos: ['Hacer mercado', 'Ir a la farmacia', 'Pagar una factura', 'Hacer una fila'],
  },
  domicilio: {
    titulo: '¿Qué recogemos?',
    ejemplo: 'Ej. 2 almuerzos a nombre de Laura, ya están pagos',
    atajos: ['Un almuerzo', 'Un mercado', 'Unas medicinas', 'Un regalo'],
  },
  mensajeria: {
    titulo: '¿Qué documento llevamos?',
    ejemplo: 'Ej. Un sobre con un contrato, que lo firmen y lo devuelvan',
    atajos: ['Un sobre', 'Un contrato para firmar', 'Unas llaves', 'Una factura'],
  },
  encomienda: {
    titulo: '¿Qué va en el paquete?',
    ejemplo: 'Ej. Una caja con zapatos, no es frágil',
    atajos: ['Ropa', 'Zapatos', 'Un electrodoméstico', 'Algo frágil'],
  },
};

const MINIMO = 5;
export const MAXIMO = 400;
/** Sin esto el repartidor no sabría qué hacer: el pedido no sale. Un atajo solo («Hacer mercado:») no alcanza. */
export const faltaNecesidad = (d: Pick<PedidoDraft, 'necesita'>) => {
  const texto = d.necesita.trim();
  return texto.length < MINIMO || texto.endsWith(':');
};
export const AVISO_NECESIDAD = 'Cuéntanos qué necesitas: el repartidor lo verá en su app.';
