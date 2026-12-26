import { PRECIO_PUESTO_REFERENCIA } from './pricing';

/** Tablero de Viajes a Cali: un carro cada 35 minutos y un precio fijo por puesto. */
export interface TableroCali {
  inicio: string;
  fin: string;
  cada: number;
  /** Un solo elemento: el precio del puesto, que se cambia desde el panel. */
  tramos: Array<{ desde: number; precio: number }>;
}

/** Igual a `app_config.cali_tablero`: solo se usa mientras responde el servidor. */
export const TABLERO_BASE: TableroCali = {
  inicio: '05:00',
  fin: '20:00',
  cada: 35,
  tramos: [{ desde: 0, precio: PRECIO_PUESTO_REFERENCIA }],
};

export const precioPuesto = (t: TableroCali): number => t.tramos.at(-1)!.precio;

const MIN = 60_000;
/** Día en Colombia (UTC-5 todo el año) como AAAA-MM-DD. */
export const diaColombia = (ms: number): string =>
  new Date(ms - 5 * 60 * MIN).toISOString().slice(0, 10);

/** Horas de salida de un día, en milisegundos. */
export function bloquesDelDia(t: TableroCali, dia: string): number[] {
  const a = Date.parse(`${dia}T${t.inicio}:00-05:00`);
  const b = Date.parse(`${dia}T${t.fin}:00-05:00`);
  const salidas: number[] = [];
  for (let h = a; h <= b && t.cada > 0; h += t.cada * MIN) salidas.push(h);
  return salidas;
}

/** Se viaja en el día: solo se muestran las salidas de hoy y de mañana. */
export const diasDeVenta = (ahora: number): [string, string] => [
  diaColombia(ahora),
  diaColombia(ahora + 1440 * MIN),
];
