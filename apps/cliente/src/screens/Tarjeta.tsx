import { Navigate } from 'react-router';

/**
 * Pantalla retirada: los datos de tarjeta se capturan solo en el checkout alojado de Wompi
 * (nunca en el frontend de Domix) y el pedido web usa el mismo flujo real de /pedir.
 */
export function Tarjeta() {
  return <Navigate to="/pedir/pago" replace />;
}
