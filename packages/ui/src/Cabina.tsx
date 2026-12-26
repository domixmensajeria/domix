import { useState, type CSSProperties, type ReactNode } from 'react';
import styles from './Cabina.module.css';
import auto from './cabina/carro.webp';
import sillaElegida from './cabina/elegido.webp';
import sillaLibre from './cabina/libre.webp';
import sillaOcupada from './cabina/ocupado.webp';
import { Visto } from './iconos';
import { sonar } from './sonidos';

/** Medidas del render, en unidades del dibujo: el carro mide 2 de ancho por 4 de largo. */
export const CARRO = { ancho: 2.64, alto: 4.4 } as const;

/** El render del carro, para dibujarlo en la imagen descargable del tiquete. */
export const imagenCarro = auto;

/** Pide las imágenes antes de llegar al paso, para que el carro aparezca completo. */
export function precargarCabina() {
  for (const src of [auto, sillaLibre, sillaElegida, sillaOcupada]) new Image().src = src;
}

/** Dónde va cada puesto bajo el techo de vidrio: el 1 adelante y atrás filas de tres. */
export function lugarPuesto(n: number, total: number): { x: number; y: number } {
  const largo = total > 4;
  if (n <= 1) return { x: n === 1 ? 0.33 : -0.33, y: largo ? -0.27 : -0.2 };
  const fila = Math.floor((n - 2) / 3);
  const deLaFila = Math.min(3, total - 1 - fila * 3);
  const col = (n - 2) % 3;
  const x = deLaFila === 3 ? (col - 1) * 0.405 : deLaFila === 2 ? (col - 0.5) * 0.6 : 0;
  return { x, y: (largo ? 0.29 : 0.52) + fila * 0.53 };
}

const sitio = ({ x, y }: { x: number; y: number }): CSSProperties => ({
  left: `${(x / CARRO.ancho + 0.5) * 100}%`,
  top: `${(y / CARRO.alto + 0.5) * 100}%`,
});

/** El carro de Domix visto desde arriba, con el brillo de la marca a los lados. */
export function Carro({ children, luz = true }: { children?: ReactNode; luz?: boolean }) {
  // Carro y puestos aparecen juntos, nunca los puestos sobre vacío.
  const [listo, setListo] = useState(false);
  return (
    <div
      className={styles.carro}
      data-listo={listo || undefined}
      style={
        {
          '--libre': `url(${sillaLibre})`,
          '--elegida': `url(${sillaElegida})`,
          '--ocupada': `url(${sillaOcupada})`,
        } as CSSProperties
      }
    >
      <i className={styles.sombra} />
      {luz ? <i className={styles.luz} /> : null}
      <img
        src={auto}
        alt=""
        draggable={false}
        ref={(el) => {
          if (el?.complete) setListo(true);
        }}
        onLoad={() => setListo(true)}
        onError={() => setListo(true)}
      />
      {children}
    </div>
  );
}

export interface DatosPuestos {
  total?: number;
  ocupados?: number[];
  elegido?: number | null;
  /** Puestos vendidos, para el conductor. */
  encendidos?: number[];
  nombres?: Record<number, string>;
  onElegir?: (n: number | null) => void;
}

/** Los puestos, encima del techo de vidrio de un `Carro`. */
export function Puestos({
  total = 4,
  ocupados = [],
  elegido = null,
  encendidos = [],
  nombres = {},
  onElegir,
}: DatosPuestos) {
  return (
    <>
      <div className={styles.conductor} style={sitio(lugarPuesto(0, total))} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.2" />
          <path d="M3.4 10.6h6.6M14 10.6h6.6M12 14.2V21" />
        </svg>
      </div>
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
        const no = ocupados.includes(n);
        const si = elegido === n;
        const con = encendidos.includes(n);
        const inicial = nombres[n]?.trim().slice(0, 1).toUpperCase();
        return (
          <button
            key={n}
            type="button"
            className={styles.puesto}
            style={{ ...sitio(lugarPuesto(n, total)), animationDelay: `${n * 60}ms` }}
            data-si={si || undefined}
            data-con={con || undefined}
            data-no={no || undefined}
            disabled={no || !onElegir}
            aria-pressed={si}
            aria-label={`Puesto ${n}, ${n === 1 ? 'adelante' : 'atrás'}${no ? ', ocupado' : ''}`}
            onClick={() => {
              sonar('toque');
              onElegir?.(si ? null : n);
            }}
          >
            <span>{si ? inicial || <Visto /> : no ? null : inicial || n}</span>
          </button>
        );
      })}
    </>
  );
}

/** Vista cerrada del techo de vidrio: cabe completa en cualquier pantalla. */
export function Cabina(datos: DatosPuestos) {
  return (
    <div className={styles.ventana}>
      <Carro>
        <Puestos {...datos} />
      </Carro>
    </div>
  );
}
