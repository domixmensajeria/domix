/** Carpeta de los cuadros del mapa, en el mismo dominio de cada app. Cambia con cada versión del mapa. */
export const MAPA = '/mapa/2026-12';

/** Vista previa de cada ciudad: sale al instante y se cambia por el mapa nítido. */
export const PREVIAS = [
  {
    id: 'buenaventura',
    caja: [
      [3.838, -77.092],
      [3.918, -76.968],
    ],
  },
  {
    id: 'cali',
    caja: [
      [3.362, -76.582],
      [3.502, -76.462],
    ],
  },
] as const;

/** La vista previa de la ciudad que se está mirando. */
export const previaDe = (lon: number) => PREVIAS[lon > -76.75 ? 1 : 0];

export const urlPrevia = (id: string) => {
  const negro = ['negro', 'noche'].includes(document.documentElement.dataset.tema ?? '');
  return `${MAPA}/previa/${id}-${negro ? 'negro' : 'claro'}.webp`;
};

/** Los cuadros que se verán primero: se piden junto con el motor, no cuando el motor ya está listo. */
export function primerosCuadros(centro: { lat: number; lon: number }, zoom: number): string[] {
  // El motor trabaja con un nivel menos que el mapa y no baja de detalle del 14.
  const z = Math.min(14, Math.max(8, Math.floor(zoom - 1)));
  const lado = 256 * 2 ** zoom;
  const cuadro = lado / 2 ** z;
  const x = ((centro.lon + 180) / 360) * lado;
  const y =
    (0.5 - Math.log(Math.tan(Math.PI / 4 + (centro.lat * Math.PI) / 360)) / (2 * Math.PI)) * lado;
  const w = Math.min(innerWidth, 900) / 2;
  const h = Math.min(innerHeight * 0.55, 600) / 2;
  const urls: string[] = [];
  for (let i = Math.floor((x - w) / cuadro); i <= Math.floor((x + w) / cuadro); i++)
    for (let j = Math.floor((y - h) / cuadro); j <= Math.floor((y + h) / cuadro); j++)
      urls.push(`${MAPA}/${z}/${i}/${j}.pbf`);
  return urls;
}

/** Dónde cae la vista previa, en píxeles desde el centro del recuadro: igual que la pondrá el mapa. */
export function sitioPrevia(centro: { lat: number; lon: number }, zoom: number) {
  const [[s, o], [n, e]] = previaDe(centro.lon).caja;
  const lado = 256 * 2 ** zoom;
  const x = (lon: number) => ((lon + 180) / 360) * lado;
  const y = (lat: number) =>
    (0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)) * lado;
  return {
    izquierda: x(o) - x(centro.lon),
    arriba: y(n) - y(centro.lat),
    ancho: x(e) - x(o),
    alto: y(s) - y(n),
  };
}
