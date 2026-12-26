import '@maplibre/maplibre-gl-leaflet';
import L from 'leaflet';
import { setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import obrero from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

setWorkerUrl(obrero);

const ESTILO = (oscuro: boolean) =>
  `https://tiles.openfreemap.org/styles/${oscuro ? 'dark' : 'bright'}`;

/** Mapa en vectores: letras y calles nítidas a cualquier acercamiento. Avisa cuando ya se ve. */
export function capaVector(mapa: L.Map, oscuro: boolean, listo: () => void): L.Layer | null {
  const lienzo = document.createElement('canvas');
  if (!lienzo.getContext('webgl2') && !lienzo.getContext('webgl')) return null;
  const capa = L.maplibreGL({
    style: ESTILO(oscuro),
    attribution: '© OpenStreetMap',
    interactive: false,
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
  const gl = capa.getMaplibreMap();
  // El color se pone apenas llega el estilo, antes del primer dibujo: de noche no hay destello claro.
  gl.once('style.load', () => {
    vestir(gl as never, oscuro ? NOCHE : DIA);
  });
  gl.once('load', listo);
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
interface Gl {
  getStyle(): { layers?: Array<{ id: string; type: string; 'source-layer'?: string }> };
  setPaintProperty(id: string, p: string, v: unknown): void;
  setLayoutProperty(id: string, p: string, v: unknown): void;
}
type Paleta = Record<
  | 'papel'
  | 'agua'
  | 'verde'
  | 'zona'
  | 'casa'
  | 'borde'
  | 'via'
  | 'media'
  | 'grande'
  | 'texto'
  | 'halo',
  string
>;
/** Los pasteles de Domix: papel crema, agua celeste, verdes suaves. */
const DIA: Paleta = {
  papel: '#f6f3ec',
  agua: '#cfe3f0',
  verde: '#dfeccf',
  zona: '#f1ece1',
  casa: '#ebe5d9',
  borde: '#e6dfd1',
  via: '#ffffff',
  media: '#fff3d9',
  grande: '#fbdcae',
  texto: '#4a4a4e',
  halo: 'rgba(255,255,255,.9)',
};
/** Negro mate: las calles se leen y nada compite con la ruta. */
const NOCHE: Paleta = {
  papel: '#151517',
  agua: '#0a0b0c',
  verde: '#191d17',
  zona: '#18181a',
  casa: '#1d1d20',
  borde: '#151517',
  via: '#34343a',
  media: '#43434a',
  grande: '#5b5a55',
  texto: '#b4b4ba',
  halo: 'rgba(11,11,12,.9)',
};
function vestir(m: Gl, c: Paleta) {
  const poner = (id: string, p: string, v: unknown) => {
    try {
      m.setPaintProperty(id, p, v);
    } catch {
      /* esa capa no tiene la propiedad */
    }
  };
  for (const l of m.getStyle().layers ?? []) {
    const f = l['source-layer'] ?? '';
    if (l.type === 'background') poner(l.id, 'background-color', c.papel);
    else if (l.type === 'fill' && f === 'water') poner(l.id, 'fill-color', c.agua);
    else if (l.type === 'line' && f === 'waterway') poner(l.id, 'line-color', c.agua);
    else if (l.type === 'fill' && /landcover|park|landuse/.test(f)) {
      const zona = /resid|industr|commerc|school|hospital|suburb/.test(l.id);
      poner(l.id, 'fill-color', zona ? c.zona : c.verde);
      poner(l.id, 'fill-opacity', 0.75);
    } else if (/building/.test(f)) {
      poner(l.id, 'fill-color', c.casa);
      poner(l.id, 'fill-extrusion-color', c.casa);
    } else if (l.type === 'line' && f === 'transportation') {
      if (/casing/.test(l.id)) poner(l.id, 'line-color', c.borde);
      else if (/motorway|trunk|primary/.test(l.id)) poner(l.id, 'line-color', c.grande);
      else if (/secondary|tertiary/.test(l.id)) poner(l.id, 'line-color', c.media);
      else if (!/rail|path|ferry/.test(l.id)) poner(l.id, 'line-color', c.via);
    } else if (l.type === 'symbol' && /shield/.test(l.id)) {
      // Los escudos de carretera son placas blancas: estorban en los dos temas.
      m.setLayoutProperty(l.id, 'visibility', 'none');
    } else if (l.type === 'symbol') {
      poner(l.id, 'text-color', c.texto);
      poner(l.id, 'text-halo-color', c.halo);
    }
  }
}
