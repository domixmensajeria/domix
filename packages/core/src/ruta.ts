/** Cuentas del seguimiento en vivo: dónde va el vehículo dentro de la ruta y cuánto falta. */
export type LatLon = readonly [lat: number, lon: number];
export interface PuntoRuta {
  lat: number;
  lon: number;
}

const RAD = Math.PI / 180;
/** Metros entre dos puntos cercanos (plano local, sobra precisión para una ciudad). */
export const metros = (a: LatLon, b: LatLon) =>
  Math.hypot(
    (b[0] - a[0]) * 111_320,
    (b[1] - a[1]) * 111_320 * Math.cos(((a[0] + b[0]) / 2) * RAD),
  );

/** Hacia dónde apunta, en grados: 0 norte, 90 oriente. */
export const rumbo = (a: LatLon, b: LatLon) =>
  (Math.atan2((b[1] - a[1]) * Math.cos(a[0] * RAD), b[0] - a[0]) / RAD + 360) % 360;

/** Giro más corto entre dos rumbos, para que el vehículo no dé la vuelta completa. */
export const girar = (de: number, a: number) => de + ((((a - de) % 360) + 540) % 360) - 180;

export interface Medida {
  linea: readonly LatLon[];
  /** Metros acumulados hasta cada punto. */
  suma: number[];
  total: number;
}
export function medirRuta(linea: readonly LatLon[]): Medida {
  const suma = [0];
  for (let i = 1; i < linea.length; i++) suma.push(suma[i - 1]! + metros(linea[i - 1]!, linea[i]!));
  return { linea, suma, total: suma.at(-1) ?? 0 };
}

/** Punto de la ruta más cercano al GPS: metros recorridos y qué tan lejos está de la vía. */
export function ubicarEnRuta(m: Medida, p: PuntoRuta): { recorrido: number; desvio: number } {
  const x: LatLon = [p.lat, p.lon];
  let mejor = { recorrido: 0, desvio: Infinity };
  const k = Math.cos(p.lat * RAD);
  for (let i = 1; i < m.linea.length; i++) {
    const a = m.linea[i - 1]!;
    const b = m.linea[i]!;
    const dx = (b[1] - a[1]) * k;
    const dy = b[0] - a[0];
    const largo2 = dx * dx + dy * dy;
    const t = largo2
      ? Math.min(1, Math.max(0, ((x[1] - a[1]) * k * dx + (x[0] - a[0]) * dy) / largo2))
      : 0;
    const desvio = metros(x, [a[0] + dy * t, a[1] + (b[1] - a[1]) * t]);
    if (desvio < mejor.desvio)
      mejor = { recorrido: m.suma[i - 1]! + (m.suma[i]! - m.suma[i - 1]!) * t, desvio };
  }
  return mejor;
}

/** Punto y rumbo a tantos metros del inicio. */
export function enMetro(
  m: Medida,
  metro: number,
): { punto: LatLon; rumbo: number; indice: number } {
  const d = Math.min(m.total, Math.max(0, metro));
  let i = 1;
  while (i < m.linea.length - 1 && m.suma[i]! < d) i++;
  const a = m.linea[i - 1]!;
  const b = m.linea[i] ?? a;
  const tramo = (m.suma[i] ?? 0) - m.suma[i - 1]!;
  const t = tramo ? (d - m.suma[i - 1]!) / tramo : 0;
  return {
    punto: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    rumbo: rumbo(a, b),
    indice: i,
  };
}

/** Lo que falta por recorrer desde un punto de la ruta. */
export function restoDe(m: Medida, metro: number): LatLon[] {
  const { punto, indice } = enMetro(m, metro);
  return [punto, ...m.linea.slice(indice)];
}
