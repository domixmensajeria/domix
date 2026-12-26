import type { LucideIcon } from 'lucide-react';
import { LogosPago, type Marca } from '@domix/ui/medios';
import styles from './MetodosPago.module.css';

export interface MetodoPago<T extends string> {
  id: T;
  titulo: string;
  detalle: string;
  Icono: LucideIcon;
  apagado?: boolean;
  marcas?: readonly Marca[];
}

/** Tarjetas de pago: la elegida se llena de color, las demás quedan en reposo. */
export function MetodosPago<T extends string>({
  metodos,
  valor,
  onElegir,
}: {
  metodos: ReadonlyArray<MetodoPago<T>>;
  valor: T;
  onElegir: (id: T) => void;
}) {
  return (
    <div role="group" aria-label="Cómo pagas" className={styles.lista}>
      {metodos.map(({ id, titulo, detalle, Icono, apagado, marcas }) => (
        <button
          key={id}
          type="button"
          aria-pressed={valor === id}
          disabled={apagado}
          onClick={() => onElegir(id)}
        >
          <i>
            <Icono size={21} strokeWidth={1.8} aria-hidden="true" />
          </i>
          <span>
            <b>{titulo}</b>
            <small>{detalle}</small>
            {marcas ? <LogosPago marcas={marcas} ancho={33} /> : null}
          </span>
          <em aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
