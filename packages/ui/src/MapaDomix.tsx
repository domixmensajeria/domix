import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';

export interface MapaPunto {
  lat: number;
  lon: number;
}

export interface MapaDomixProps {
  /** Plantilla `{z}/{x}/{y}` de teselas. */
  tileUrl: string;
  center: MapaPunto;
  zoom?: number;
  /** Zonas permitidas: el mapa no deja salir de aquí. */
  bounds?: [[number, number], [number, number]];
  origen?: MapaPunto | null;
  destino?: MapaPunto | null;
  /** Paradas intermedias, en orden. */
  paradas?: MapaPunto[] | null;
  /** Posiciones [lat, lon] de la ruta. */
  ruta?: Array<[number, number]> | null;
  /** Marcadores sueltos (p. ej. todos los pedidos abiertos en el panel). */
  puntos?: Array<MapaPunto & { titulo?: string; color?: string }> | null;
  /** Punto en vivo (p. ej. el domiciliario). */
  vivo?: MapaPunto | null;
  /** Vehículo que se dibuja en el punto en vivo. */
  vivoTipo?: 'moto' | 'carro';
  /** Si se pasa, tocar el mapa llama a esta función (modo "marcar en el mapa"). */
  onTocar?: (p: MapaPunto) => void;
  /** Espacio (px) que tapa una hoja flotante inferior, para encuadrar sin que quede debajo. */
  paddingInferior?: number;
  className?: string;
  ariaLabel?: string;
}

const negro = () => ['negro', 'noche'].includes(document.documentElement.dataset.tema ?? '');
const oscuro = negro;
const pin = (color: string, letra: string, tinta = '#fff') =>
  L.divIcon({
    className: 'domix-pin',
    html: `<span style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};box-shadow:0 4px 10px rgba(11,11,12,.35);border:2px solid #fff"><b style="transform:rotate(45deg);color:${tinta};font:700 13px Manrope,system-ui,sans-serif">${letra}</b></span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });

const iconOrigen = () => (negro() ? pin('#F5F5F4', 'A', '#0B0B0C') : pin('#111112', 'A'));
const iconDestino = () => (negro() ? pin('#7CC243', 'B', '#0B0B0C') : pin('#D98B5F', 'B'));
const SILUETA = {
  moto: '<circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="M5 17l4-6h6l4 6M9 11l-1-3H6M15 11l-1-4h3"/>',
  carro:
    '<path d="M3 16v-4l2-5h14l2 5v4z"/><path d="M5 16v2M19 16v2M3 12h18"/><circle cx="7.5" cy="14" r=".5"/><circle cx="16.5" cy="14" r=".5"/>',
};
/** Vehículo en movimiento: pastilla oscura con pulso, al estilo de las apps de entrega. */
const vehiculo = (tipo: 'moto' | 'carro') =>
  L.divIcon({
    className: 'domix-pin',
    html: `<span style="position:relative;display:flex;align-items:center;justify-content:center;width:46px;height:46px"><span class="domix-pulso" style="position:absolute;inset:0;border-radius:50%;background:rgba(110,143,82,.35)"></span><span style="position:relative;display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;background:${negro() ? '#0B0B0C' : '#111112'};border:3px solid ${negro() ? '#7CC243' : '#fff'};box-shadow:0 6px 14px rgba(11,11,12,.4)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SILUETA[tipo]}</svg></span></span><style>.domix-pulso{animation:domix-pulso 1.8s ease-out infinite}@keyframes domix-pulso{0%{transform:scale(.7);opacity:1}100%{transform:scale(1.6);opacity:0}}@media (prefers-reduced-motion:reduce){.domix-pulso{animation:none}}</style>`,
    iconSize: [46, 46],
    iconAnchor: [23, 23],
  });

/**
 * Mapa Leaflet de Domix: teselas OSM por el Worker, pines A/B, ruta, punto en vivo y modo
 * "marcar en el mapa". Una sola instancia por montaje; las props solo actualizan capas.
 */
export function MapaDomix({
  tileUrl,
  center,
  zoom = 14,
  bounds,
  origen,
  destino,
  paradas,
  ruta,
  puntos,
  vivo,
  vivoTipo = 'moto',
  onTocar,
  paddingInferior = 0,
  className,
  ariaLabel = 'Mapa de Buenaventura',
}: MapaDomixProps) {
  const host = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layers = useRef<{
    a?: L.Marker;
    b?: L.Marker;
    v?: L.Marker;
    line?: L.LayerGroup;
    grupo?: L.LayerGroup;
    paradas?: L.LayerGroup;
  }>({});
  const animacion = useRef(0);
  // El panel recarga cada 20 s: solo se vuelve a encuadrar si cambian las posiciones.
  const encuadreRef = useRef('');
  const tocarRef = useRef(onTocar);
  useEffect(() => {
    tocarRef.current = onTocar;
  });

  // Crear / destruir el mapa
  useEffect(() => {
    if (!host.current) return;
    const map = L.map(host.current, {
      center: [center.lat, center.lon],
      zoom,
      zoomControl: false,
      preferCanvas: true,
      attributionControl: true,
      maxBounds: bounds ? L.latLngBounds(bounds).pad(0.4) : undefined,
      minZoom: 11,
      maxZoom: 18,
    });
    // El crédito de los datos lo pide su licencia; la marca de la librería no hace falta.
    map.attributionControl.setPrefix(false);
    const teselas = L.tileLayer(tileUrl, {
      maxZoom: 18,
      attribution: '© OpenStreetMap',
      crossOrigin: true,
      // Menos descargas mientras se arrastra o se hace zoom, y más margen ya cargado.
      updateWhenZooming: false,
      keepBuffer: 4,
      className: 'domix-tiles',
    }).addTo(map);
    // En el celular se acerca con dos dedos; con ratón se muestran los botones.
    if (window.matchMedia('(pointer: fine)').matches)
      L.control.zoom({ position: 'topright' }).addTo(map);
    // Primero las teselas (salen al instante); el mapa nítido entra encima cuando carga.
    let sigue = true;
    let vector: L.Layer | null = null;
    const vestir = () =>
      void import('./mapaVector')
        .then((m) => {
          if (!sigue) return;
          const anterior = vector;
          vector = m.capaVector(map, oscuro(), () => {
            anterior?.remove();
            teselas.remove();
          });
        })
        .catch(() => undefined);
    vestir();
    const cambioTema = new MutationObserver(vestir);
    cambioTema.observe(document.documentElement, { attributeFilter: ['data-tema'] });
    map.on('click', (e: L.LeafletMouseEvent) => {
      tocarRef.current?.({ lat: e.latlng.lat, lon: e.latlng.lng });
    });
    mapRef.current = map;
    // El contenedor puede tener tamaño 0 al montar dentro de animaciones/Suspense.
    const t = window.setTimeout(() => map.invalidateSize(), 120);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(host.current);
    return () => {
      sigue = false;
      cambioTema.disconnect();
      window.clearTimeout(t);
      ro.disconnect();
      // La capa nítida se suelta antes que el mapa: si no, intenta dibujar sobre uno que ya no existe.
      vector?.remove();
      map.remove();
      mapRef.current = null;
      layers.current = {};
    };
    // El mapa se crea una sola vez; el resto de props se sincroniza abajo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Al cambiar de ciudad sin puntos puestos, el mapa viaja a ella.
  const centroRef = useRef(`${center.lat},${center.lon}`);
  useEffect(() => {
    const clave = `${center.lat},${center.lon}`;
    if (clave === centroRef.current) return;
    centroRef.current = clave;
    if (!origen && !destino)
      mapRef.current?.setView([center.lat, center.lon], zoom, { animate: true });
  }, [center.lat, center.lon, zoom, origen, destino]);

  // Sincronizar pines, ruta y encuadre
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const l = layers.current;

    const sync = (key: 'a' | 'b' | 'v', p: MapaPunto | null | undefined, icon: L.DivIcon) => {
      const cur = l[key];
      if (!p) {
        cur?.remove();
        delete l[key];
        return;
      }
      if (cur) cur.setLatLng([p.lat, p.lon]);
      else l[key] = L.marker([p.lat, p.lon], { icon, keyboard: false }).addTo(map);
    };
    sync('a', origen, iconOrigen());
    sync('b', destino, iconDestino());
    // El vehículo se desliza hasta la nueva posición en lugar de saltar.
    cancelAnimationFrame(animacion.current);
    if (!vivo) {
      l.v?.remove();
      delete l.v;
    } else if (!l.v) {
      l.v = L.marker([vivo.lat, vivo.lon], {
        icon: vehiculo(vivoTipo),
        keyboard: false,
        zIndexOffset: 500,
      }).addTo(map);
    } else {
      const marca = l.v;
      const desde = marca.getLatLng();
      let inicio = 0;
      const paso = (t: number) => {
        inicio ||= t;
        const k = Math.min(1, (t - inicio) / 3800);
        marca.setLatLng([
          desde.lat + (vivo.lat - desde.lat) * k,
          desde.lng + (vivo.lon - desde.lng) * k,
        ]);
        if (k < 1) animacion.current = requestAnimationFrame(paso);
      };
      animacion.current = requestAnimationFrame(paso);
    }

    l.grupo?.remove();
    delete l.grupo;
    if (puntos?.length) {
      l.grupo = L.layerGroup(
        puntos.map((p) =>
          L.circleMarker([p.lat, p.lon], {
            radius: 9,
            color: negro() ? '#0B0B0C' : '#fff',
            weight: 3,
            fillColor: p.color ?? (negro() ? '#F5F5F4' : '#111112'),
            fillOpacity: 1,
          }).bindTooltip(p.titulo ?? ''),
        ),
      ).addTo(map);
    }

    l.paradas?.remove();
    delete l.paradas;
    if (paradas?.length)
      l.paradas = L.layerGroup(
        paradas.map((p, i) =>
          L.marker([p.lat, p.lon], { icon: pin('#7FA85B', String(i + 1)), keyboard: false }),
        ),
      ).addTo(map);

    l.line?.remove();
    delete l.line;
    if (ruta && ruta.length > 1) {
      // Borde blanco debajo: la ruta se lee bien sobre cualquier calle.
      l.line = L.layerGroup([
        L.polyline(ruta, {
          color: oscuro() ? '#0B0B0C' : '#fff',
          weight: 9,
          opacity: 0.95,
          lineJoin: 'round',
        }),
        L.polyline(ruta, {
          color: oscuro() ? '#7CC243' : '#111112',
          weight: 4.5,
          lineJoin: 'round',
        }),
      ]).addTo(map);
    }

    const pts: L.LatLngExpression[] = [];
    if (origen) pts.push([origen.lat, origen.lon]);
    if (destino) pts.push([destino.lat, destino.lon]);
    if (vivo) pts.push([vivo.lat, vivo.lon]);
    for (const p of paradas ?? []) pts.push([p.lat, p.lon]);
    for (const p of puntos ?? []) pts.push([p.lat, p.lon]);
    // El movimiento del vehículo no reencuadra; solo se sigue si se sale de la vista.
    if (vivo && !map.getBounds().contains([vivo.lat, vivo.lon])) encuadreRef.current = '';
    const fijos = pts.filter((_, i) => !(vivo && i === (origen ? 1 : 0) + (destino ? 1 : 0)));
    const firma = JSON.stringify([fijos, Boolean(vivo), paddingInferior]);
    if (firma === encuadreRef.current) return;
    encuadreRef.current = firma;
    const opts = {
      paddingTopLeft: [36, 70] as [number, number],
      paddingBottomRight: [36, 36 + paddingInferior] as [number, number],
      maxZoom: 16,
      animate: true,
    };
    if (ruta && ruta.length > 1) map.fitBounds(L.latLngBounds(ruta), opts);
    else if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), opts);
    else if (pts.length === 1 && pts[0])
      map.setView(pts[0], Math.max(map.getZoom(), 15), { animate: true });
  }, [origen, destino, paradas, ruta, puntos, vivo, vivoTipo, paddingInferior]);

  return (
    <div
      ref={host}
      role="application"
      aria-label={ariaLabel}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        isolation: 'isolate',
        background: 'var(--dx-sup, #E7EEF0)',
        cursor: onTocar ? 'crosshair' : undefined,
      }}
    />
  );
}
