import { Link, useLocation } from 'react-router';
import { Car, House, Receipt, Ship, User } from 'lucide-react';
import styles from './BarraFlotante.module.css';

const OPCIONES = [
  { ruta: '/', nombre: 'Inicio', Icono: House },
  { ruta: '/logistica', nombre: 'Logística', Icono: Ship },
  { ruta: '/cali', nombre: 'Viajes a Cali', Icono: Car },
  { ruta: '/pedidos', nombre: 'Actividad', Icono: Receipt },
  { ruta: '/cuenta', nombre: 'Cuenta', Icono: User },
];

/** Barra flotante: solo iconos; el nombre aparece en la opción que se toca. */
export function BarraFlotante() {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Principal" className={styles.barra}>
      {OPCIONES.map(({ ruta, nombre, Icono }) => {
        const activa = ruta === '/' ? pathname === '/' : pathname.startsWith(ruta);
        return (
          <Link key={ruta} to={ruta} aria-label={nombre} aria-current={activa ? 'page' : undefined}>
            <Icono size={21} strokeWidth={1.7} aria-hidden="true" />
            {activa ? <span>{nombre}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
