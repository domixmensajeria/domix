import { CARRO, Carro, lugarPuesto, Puestos, type DatosPuestos } from '@domix/ui';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './EscenaCarro.module.css';

export type Toma = 'salida' | 'puesto' | 'datos' | 'equipaje' | 'pago';

/** Encuadre de cada paso: tamaño (px por unidad), punto del carro que se mira y dónde queda. */
function camara(toma: Toma, w: number, h: number, puesto: number | null, total: number) {
  const grande = w >= 560;
  const largo = total > 4;
  const cerca = Math.min(w * 0.44, h / 2.4);
  switch (toma) {
    case 'salida':
      return grande
        ? { u: Math.min((w * 0.86) / 4, h / 2.9), x: 0, y: 0, ax: 0, ay: h * 0.02, giro: 90 }
        : // En celular la trompa asoma debajo del título, por la derecha.
          { u: cerca, x: 0, y: -2 + (h * 0.18) / cerca, ax: w * 0.37, ay: 0, giro: 0 };
    case 'puesto':
      return grande
        ? {
            u: Math.min(w / 2.5, h / (largo ? 3.4 : 3)),
            x: 0,
            y: largo ? 0.2 : 0.02,
            ax: 0,
            ay: 0,
            giro: 0,
          }
        : {
            u: Math.min(w * 0.49, h / (largo ? 2.7 : 2.3)),
            x: 0,
            y: largo ? 0.24 : 0.02,
            ax: 0,
            ay: 0,
            giro: 0,
          };
    case 'datos': {
      const p = lugarPuesto(puesto ?? 1, total);
      return grande
        ? { u: Math.min(w / 1.7, h / 1.9), ...p, ax: 0, ay: 0, giro: 0 }
        : { u: Math.min(w * 0.72, h * 1.45), ...p, ax: 0, ay: 0, giro: 0 };
    }
    case 'equipaje':
      return grande
        ? { u: Math.min(w / 2.3, h / 2.1), x: 0, y: 1.12, ax: 0, ay: 0, giro: 0 }
        : { u: Math.min(w * 0.52, h / 1.25), x: 0, y: 1.28, ax: 0, ay: 0, giro: 0 };
    default:
      return grande
        ? { u: Math.min((w * 0.88) / 4, h / 2.9), x: 0, y: 0, ax: 0, ay: 0, giro: 90 }
        : { u: Math.min((w * 0.86) / 4, (h - 112) / 2.1), x: 0, y: 0, ax: 0, ay: 10, giro: 90 };
  }
}

/**
 * Un solo carro para todo el viaje: la cámara se acerca, gira y baja al baúl según el paso.
 * Los puestos se tocan directamente sobre el techo de vidrio.
 */
export function EscenaCarro({
  toma,
  puestos,
  carga,
  children,
}: {
  toma: Toma;
  puestos: DatosPuestos;
  /** Lo que va en el baúl, dibujado sobre el vidrio trasero. */
  carga?: ReactNode;
  children?: ReactNode;
}) {
  const caja = useRef<HTMLDivElement | null>(null);
  const [tam, setTam] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setTam({ w: el.offsetWidth, h: el.offsetHeight });
    medir();
    const o = new ResizeObserver(medir);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const total = puestos.total ?? 4;
  const c = tam ? camara(toma, tam.w, tam.h, puestos.elegido ?? null, total) : null;
  const a = c ? (c.giro * Math.PI) / 180 : 0;
  // El punto que se mira queda en (ax, ay) desde el centro de la escena.
  const x = c ? c.ax - (c.x * Math.cos(a) - c.y * Math.sin(a)) * c.u : 0;
  const y = c ? c.ay - (c.x * Math.sin(a) + c.y * Math.cos(a)) * c.u : 0;
  return (
    <div className={styles.escena} data-toma={toma} ref={caja}>
      <div className={styles.via} aria-hidden="true">
        <i />
      </div>
      {c ? (
        <div
          className={styles.camara}
          style={{
            width: c.u * CARRO.ancho,
            transform: `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${c.giro}deg)`,
          }}
        >
          <Carro>
            {toma === 'puesto' || toma === 'datos' ? (
              <Puestos {...puestos} onElegir={toma === 'puesto' ? puestos.onElegir : undefined} />
            ) : null}
            {toma === 'equipaje' && carga ? <div className={styles.carga}>{carga}</div> : null}
          </Carro>
        </div>
      ) : null}
      {children}
    </div>
  );
}
