import { sonar } from '@domix/ui';
import {
  ArrowRight,
  Boxes,
  CarFront,
  House,
  LifeBuoy,
  ReceiptText,
  type LucideIcon,
} from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router';
import { useHayActivo } from './pedidoActivo';
import styles from './BarraFlotante.module.css';

const OPCIONES: Array<{ ruta: string; nombre: string; Icono: LucideIcon; grande?: boolean }> = [
  { ruta: '/', nombre: 'Inicio', Icono: House },
  { ruta: '/cali', nombre: 'Viajar a Cali', Icono: CarFront },
  { ruta: '/logistica', nombre: 'Logística', Icono: Boxes, grande: true },
  { ruta: '/pedidos', nombre: 'Actividad', Icono: ReceiptText },
  { ruta: '/soporte', nombre: 'Soporte', Icono: LifeBuoy, grande: true },
];

export interface AccionBarra {
  texto: string;
  onClick: () => void;
  disabled?: boolean;
  Icono?: LucideIcon;
}

/**
 * Único menú, en todos los tamaños: tres íconos (cinco en ancho) y el botón de lo que toca hacer en cada pantalla.
 * Con `resumen` (pasos de un pedido) los íconos se cambian por el precio o el dato del paso,
 * así nunca hay un botón encima de otro.
 */
export function BarraFlotante({
  accion,
  resumen,
}: {
  accion?: AccionBarra;
  resumen?: { titulo: string; texto?: string };
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const activo = useHayActivo();
  const a = accion ?? { texto: 'Pedir', onClick: () => navigate('/pedir') };
  const Icono = a.Icono ?? ArrowRight;

  // Los demás elementos flotantes saben cuánto espacio ocupa la barra.
  useEffect(() => {
    document.documentElement.dataset.barra = '1';
    return () => {
      delete document.documentElement.dataset.barra;
    };
  }, []);

  return (
    <>
      <div className={styles.espacio} data-paso={resumen ? '1' : undefined} aria-hidden="true" />
      {createPortal(
        <nav
          aria-label="Principal"
          className={styles.barra}
          data-paso={resumen ? '1' : undefined}
          data-propia={accion ? '1' : undefined}
        >
          {resumen ? (
            <div className={styles.resumen} aria-live="polite">
              <b>{resumen.titulo}</b>
              {resumen.texto ? <span>{resumen.texto}</span> : null}
            </div>
          ) : (
            OPCIONES.map(({ ruta, nombre, Icono: I, grande }) => {
              const aqui = ruta === '/' ? pathname === '/' : pathname.startsWith(ruta);
              return (
                <Link
                  key={ruta}
                  to={ruta}
                  aria-label={nombre}
                  title={nombre}
                  data-grande={grande || undefined}
                  aria-current={aqui ? 'page' : undefined}
                >
                  <I size={21} strokeWidth={aqui ? 2.2 : 1.8} aria-hidden="true" />
                  {activo && ruta === '/pedidos' ? <i aria-label="En curso" /> : null}
                </Link>
              );
            })
          )}
          <button
            type="button"
            className={styles.accion}
            disabled={a.disabled}
            onClick={() => {
              sonar('toque');
              a.onClick();
            }}
          >
            <span>{a.texto}</span>
            <Icono size={17} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </nav>,
        document.body,
      )}
    </>
  );
}
