import { Navigate } from 'react-router';

/** El tablero web de conductores se reemplazó por las pantallas móviles de /cali (datos reales). */
export function PlacaWeb() {
  return <Navigate to="/cali" replace />;
}
