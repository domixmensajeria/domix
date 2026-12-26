import '@maplibre/maplibre-gl-leaflet';
import L from 'leaflet';
import { setWorkerUrl, type LayerSpecification, type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MAPA } from './mapaFuente';
import { traerObrero } from './mapaObrero';

export const preparado = traerObrero().then(setWorkerUrl);

type Paleta = Record<
  | 'papel'
  | 'agua'
  | 'verde'
  | 'casa'
  | 'borde'
  | 'via'
  | 'media'
  | 'grande'
  | 'texto'
  | 'suave'
  | 'mar'
  | 'halo',
  string
>;
/** Los pasteles de Domix: papel crema, agua celeste, verdes suaves. */
export const DIA: Paleta = {
  papel: '#f6f3ec',
  agua: '#cfe3f0',
  verde: '#dfeccf',
  casa: '#ebe5d9',
  borde: '#e3dccd',
  via: '#ffffff',
  media: '#fff3d9',
  grande: '#fbdcae',
  texto: '#4a4a4e',
  suave: '#85858b',
  mar: '#6f97b1',
  halo: 'rgba(255,255,255,.9)',
};
/** Negro mate: las calles se leen y nada compite con la ruta. */
export const NOCHE: Paleta = {
  papel: '#151517',
  agua: '#0a0b0c',
  verde: '#191d17',
  casa: '#1d1d20',
  borde: '#151517',
  via: '#34343a',
  media: '#43434a',
  grande: '#5b5a55',
  texto: '#b4b4ba',
  suave: '#7d7d84',
  mar: '#55606a',
  halo: 'rgba(11,11,12,.9)',
};

const ancho = (...p: number[]) =>
  ['interpolate', ['exponential', 1.5], ['zoom'], ...p] as unknown as number;
const clase = (...c: string[]) => ['match', ['get', 'class'], c, true, false];
const NOMBRE = ['coalesce', ['get', 'name:es'], ['get', 'name']];

/** Solo lo que ayuda a pedir y a entregar: 20 capas propias, con la letra de Domix. */
export function estilo(c: Paleta): StyleSpecification {
  const GRANDE = ['motorway', 'trunk', 'primary'];
  const MEDIA = ['secondary', 'tertiary'];
  const CALLE = ['minor', 'service', 'track', 'busway', 'raceway'];
  const via = (id: string, clases: string[], color: string, w: number, minzoom = 0) => ({
    id,
    type: 'line',
    source: 'm',
    'source-layer': 'transportation',
    minzoom,
    filter: clase(...clases),
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': color, 'line-width': w },
  });
  const letra = (
    id: string,
    capa: string,
    filter: unknown,
    size: number,
    color: string,
    layout: object = {},
    minzoom = 0,
  ) => ({
    id,
    type: 'symbol',
    source: 'm',
    'source-layer': capa,
    minzoom,
    ...(filter ? { filter } : {}),
    layout: {
      'text-field': NOMBRE,
      'text-font': ['Manrope'],
      'text-size': size,
      'text-max-width': 8,
      ...layout,
    },
    paint: { 'text-color': color, 'text-halo-color': c.halo, 'text-halo-width': 1.4 },
  });
  const relleno = (id: string, capa: string, color: string, extra: object = {}) => ({
    id,
    type: 'fill',
    source: 'm',
    'source-layer': capa,
    paint: { 'fill-color': color },
    ...extra,
  });
  return {
    version: 8,
    sources: {
      m: {
        type: 'vector',
        tiles: [`${location.origin}${MAPA}/{z}/{x}/{y}.pbf`],
        minzoom: 8,
        maxzoom: 14,
        bounds: [-77.26, 3.18, -76.2, 4.12],
        attribution: '© OpenStreetMap',
      },
    },
    layers: [
      { id: 'papel', type: 'background', paint: { 'background-color': c.papel } },
      relleno('verde', 'landcover', c.verde, {
        paint: { 'fill-color': c.verde, 'fill-opacity': 0.7 },
      }),
      relleno('parque', 'park', c.verde),
      relleno('agua', 'water', c.agua),
      {
        id: 'rio',
        type: 'line',
        source: 'm',
        'source-layer': 'waterway',
        paint: { 'line-color': c.agua, 'line-width': ancho(10, 0.6, 16, 5) },
      },
      relleno('casa', 'building', c.casa, { minzoom: 14 }),
      via('calle-b', CALLE, c.borde, ancho(13, 1.6, 15, 6, 18, 26), 13),
      via('media-b', MEDIA, c.borde, ancho(10, 1.4, 14, 6, 18, 32), 10),
      via('grande-b', GRANDE, c.borde, ancho(8, 1.8, 14, 8, 18, 38)),
      via('calle', CALLE, c.via, ancho(12, 0.5, 15, 4.4, 18, 22), 12),
      via('media', MEDIA, c.media, ancho(9, 0.6, 14, 4.4, 18, 28), 9),
      via('grande', GRANDE, c.grande, ancho(8, 1, 14, 6, 18, 34)),
      letra(
        'rotulo',
        'transportation_name',
        null,
        ancho(13, 11, 17, 14.5),
        c.texto,
        { 'symbol-placement': 'line', 'text-max-width': 100, 'symbol-spacing': 320 },
        13,
      ),
      letra('mar', 'water_name', null, 12.5, c.mar, {
        'symbol-placement': 'point',
      }),
      letra(
        'sitio',
        'poi',
        [
          'all',
          clase('hospital', 'school', 'college', 'shop', 'bus', 'stadium', 'town_hall', 'harbor'),
          ['<=', ['get', 'rank'], 25],
        ],
        11.5,
        c.suave,
        { 'text-padding': 14 },
        15,
      ),
      letra(
        'barrio',
        'place',
        clase('suburb', 'quarter', 'neighbourhood', 'hamlet', 'isolated_dwelling'),
        ancho(12, 10.5, 16, 14),
        c.suave,
        { 'text-padding': 10 },
        12,
      ),
      letra('pueblo', 'place', clase('village', 'town'), ancho(9, 11.5, 14, 16), c.texto, {}, 9),
      letra('ciudad', 'place', clase('city'), ancho(8, 14, 13, 22), c.texto),
    ] as unknown as LayerSpecification[],
  };
}

/** Mapa en vectores: letras y calles nítidas a cualquier acercamiento. Avisa cuando ya se ve. */
export function capaVector(mapa: L.Map, oscuro: boolean, listo: () => void): L.Layer | null {
  const lienzo = document.createElement('canvas');
  if (!lienzo.getContext('webgl2') && !lienzo.getContext('webgl')) return null;
  const capa = L.maplibreGL({
    style: estilo(oscuro ? NOCHE : DIA),
    attribution: '© OpenStreetMap',
    interactive: false,
    // Sin desvanecidos: las calles aparecen apenas llegan.
    fadeDuration: 0,
    refreshExpiredTiles: false,
    maxPitch: 0,
  } as never);
  // El complemento deja movimientos para el cuadro siguiente; si la persona ya salió de la pantalla
  // el mapa no existe y fallaba. Es su mismo paso, pero antes revisa que el mapa siga ahí.
  const c = capa as unknown as Interno;
  c._transitionEnd = () => {
    requestAnimationFrame(() => {
      const m = c._map;
      if (!m) return;
      c._resizeContainer();
      const esquina = m.latLngToContainerPoint(m.getBounds().getNorthWest());
      L.DomUtil.setTransform(c._glMap._actualCanvas, esquina, 1);
      c._glMap.once('moveend', () => {
        if (c._map) c._zoomEnd();
      });
      c._glMap.jumpTo({ center: m.getCenter(), zoom: m.getZoom() - 1 });
    });
  };
  capa.addTo(mapa);
  capa.getMaplibreMap().once('load', listo);
  return capa;
}

interface Interno {
  _map: L.Map | null;
  _glMap: {
    _actualCanvas: HTMLElement;
    once(e: string, f: () => void): void;
    jumpTo(o: { center: L.LatLng; zoom: number }): void;
  };
  _transitionEnd(): void;
  _zoomEnd(): void;
  _resizeContainer(): void;
}
