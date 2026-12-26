/** Tablero de Viajes a Cali: un carro cada 35 minutos y un precio que sube por franjas (15, 10 y 10 minutos). */
export interface TableroCali {
  inicio: string;
  fin: string;
  cada: number;
  /** De mayor a menor `desde` (minutos que faltan para salir). */
  tramos: Array<{ desde: number; precio: number }>;
}

/** Igual a `app_config.cali_tablero`: solo se usa mientras responde el servidor. */
export const TABLERO_BASE: TableroCali = {
  inicio: '05:00',
  fin: '20:00',
  cada: 35,
  tramos: [
    { desde: 20, precio: 60000 },
    { desde: 10, precio: 65000 },
    { desde: 0, precio: 75000 },
  ],
};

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

export interface PrecioSalida {
  precio: number;
  /** 0 = preventa, 1 = intermedio, 2 = último momento. */
  tramo: number;
  sube: number | null;
  /** Momento exacto en que sube. */
  cambia: number | null;
}

export function precioSalida(t: TableroCali, hora: number, ahora: number): PrecioSalida {
  const faltan = Math.max(0, (hora - ahora) / MIN);
  const i = t.tramos.findIndex((x) => x.desde <= faltan);
  const tramo = i < 0 ? t.tramos.length - 1 : i;
  const actual = t.tramos[tramo]!;
  const sigue = t.tramos[tramo + 1];
  return {
    precio: actual.precio,
    tramo,
    sube: sigue?.precio ?? null,
    cambia: sigue ? hora - actual.desde * MIN : null,
  };
}
