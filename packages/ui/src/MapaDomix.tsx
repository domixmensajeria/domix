import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  enMetro,
  girar,
  medirRuta,
  metros,
  restoDe,
  rumbo,
  ubicarEnRuta,
  type LatLon,
  type Medida,
} from '@domix/core/ruta';
import { LocateFixed } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { previaDe, urlPrevia } from './mapaFuente';
import s from './MapaDomix.module.css';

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
  /** Seguimiento: la cámara acompaña al vehículo y los puntos llevan ícono en vez de letra. */
  seguir?: boolean;
  /** Letrero sobre el punto al que va, por ejemplo «12 min». */
  etiqueta?: string | null;
  /** La última señal del GPS es vieja: el vehículo se ve apagado. */
  sinSenal?: boolean;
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
const TRAZO = {
  recoger: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  entregar: '<path d="m3 11 9-8 9 8"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
};
/** Punto del seguimiento: ficha redonda con ícono y, si va hacia allá, el tiempo encima. */
const ficha = (tipo: keyof typeof TRAZO, etiqueta?: string | null) =>
  L.divIcon({
    className: 'domix-pin',
    html: `<span class="${s.ficha}" data-tipo="${tipo}">${etiqueta ? `<b>${etiqueta.replace(/[<>&]/g, '')}</b>` : ''}<i><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${TRAZO[tipo]}</svg></i></span>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
/** Vistos desde arriba, apuntando al norte: así giran con la vía. */
const DESDE_ARRIBA = {
  carro:
    '<svg width="34" height="58" viewBox="0 0 34 58"><rect x="3" y="2" width="28" height="54" rx="10" fill="#fff"/><rect x="3" y="2" width="28" height="54" rx="10" fill="none" stroke="#0b0b0c" stroke-opacity=".28"/><path d="M7 19c0-3 3-4.500 10-4.500S27 16 27 19l-1.500 6h-17z" fill="#17171a"/><path d="M8.500 43h17l1.200 5c0 2-3 3-9.700 3s-9.700-1-9.700-3z" fill="#17171a"/><path d="M6.500 27v13M27.500 27v13" stroke="#17171a" stroke-width="2.600" stroke-linecap="round"/><path d="M8 5.500h4M22 5.500h4" stroke="#b9ee5c" stroke-width="2.600" stroke-linecap="round"/><path d="M8 53.500h4M22 53.500h4" stroke="#ff5a4d" stroke-width="2.200" stroke-linecap="round"/><rect x=".5" y="17" width="4" height="4" rx="2" fill="#fff" stroke="#0b0b0c" stroke-opacity=".25"/><rect x="29.500" y="17" width="4" height="4" rx="2" fill="#fff" stroke="#0b0b0c" stroke-opacity=".25"/></svg>',
  moto: '<svg width="38" height="60" viewBox="0 0 38 60"><rect x="15.500" y="1" width="7" height="15" rx="3.500" fill="#17171a"/><path d="M5 15.500c5-3.500 9-4 14-4s9 .5 14 4" fill="none" stroke="#17171a" stroke-width="3.600" stroke-linecap="round"/><path d="M13 14h12l2 22c0 5-3 8-8 8s-8-3-8-8z" fill="#f5f5f4" stroke="#0b0b0c" stroke-opacity=".3"/><path d="M12 22 6.500 17M26 22l5.500-5" stroke="#c9f27a" stroke-width="4.600" stroke-linecap="round"/><ellipse cx="19" cy="28" rx="10.500" ry="7" fill="#c9f27a"/><circle cx="19" cy="25.500" r="6.300" fill="#17171a"/><path d="M14.500 22.500a6.300 6.300 0 0 1 9 0" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.600" stroke-linecap="round"/><rect x="7.500" y="36" width="23" height="21" rx="5" fill="#17171a" stroke="#fff" stroke-width="1.800"/><path d="m14.500 43 9 7.500M23.500 43l-9 7.500" stroke="#7cc243" stroke-width="3" stroke-linecap="round"/></svg>',
};
const vehiculo = (tipo: 'moto' | 'carro') =>
  L.divIcon({
    className: 'domix-pin',
    html: `<span class="${s.vehiculo}"><u></u><i>${DESDE_ARRIBA[tipo]}</i></span>`,
    iconSize: [64, 64],
    iconAnchor: [32, 32],
  });
/** Lejos de la ruta (en metros) deja de pegarse a ella: tomó otro camino. */
const FUERA = 90;
const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const terminaEn = (ruta: Array<[number, number]>, p?: MapaPunto | null) => {
  const f = ruta.at(-1);
  return Boolean(f && p && metros(f, [p.lat, p.lon]) < 250);
};

/**
 * Mapa de Domix: cuadros propios en el mismo dominio, pines A/B, ruta, punto en vivo y modo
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
  seguir = false,
  etiqueta,
  sinSenal = false,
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
    falta?: L.Polyline[];
    grupo?: L.LayerGroup;
    paradas?: L.LayerGroup;
  }>({});
  const animacion = useRef(0);
  const medida = useRef<Medida | null>(null);
  // Última posición dibujada: metros dentro de la ruta (si va por ella) y hacia dónde mira.
  const marcha = useRef<{ metro: number | null; rumbo: number }>({ metro: null, rumbo: 0 });
  const ultimoFoco = useRef<L.LatLng | null>(null);
  const [suelto, setSuelto] = useState(false);
  const sueltoRef = useRef(false);
  useEffect(() => {
    sueltoRef.current = suelto;
  }, [suelto]);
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
    // La vista previa sale con la primera pintura y queda en su sitio exacto; el mapa nítido la releva.
    let sigue = true;
    const previa = previaDe(center.lon);
    let previas: L.ImageOverlay[] = [
      L.imageOverlay(urlPrevia(previa.id), previa.caja as never, {
        className: 'domix-previa',
        interactive: false,
      }).addTo(map),
    ];
    // Las imágenes solo entran si el celular no puede dibujar el mapa nítido o si algo lo frena.
    let teselas: L.TileLayer | null = null;
    const respaldo = () => {
      if (!sigue || teselas) return;
      teselas = L.tileLayer(tileUrl, {
        maxZoom: 18,
        attribution: '© OpenStreetMap',
        crossOrigin: true,
        updateWhenZooming: false,
        keepBuffer: 2,
        className: 'domix-tiles',
      }).addTo(map);
    };
    const espera = window.setTimeout(respaldo, 9000);
    // En el celular se acerca con dos dedos; con ratón se muestran los botones.
    if (window.matchMedia('(pointer: fine)').matches)
      L.control.zoom({ position: 'topright' }).addTo(map);
    let vector: L.Layer | null = null;
    const vestir = () =>
      void import('./mapaVector')
        .then(async (m) => {
          await m.preparado;
          if (!sigue) return;
          const anterior = vector;
          vector = m.capaVector(map, oscuro(), () => {
            window.clearTimeout(espera);
            window.dispatchEvent(new Event('domix-mapa-listo'));
            anterior?.remove();
            teselas?.remove();
            for (const p of previas) p.remove();
            previas = [];
          });
          if (!vector) respaldo();
        })
        .catch(respaldo);
    vestir();
    const cambioTema = new MutationObserver(vestir);
    cambioTema.observe(document.documentElement, { attributeFilter: ['data-tema'] });
    map.on('click', (e: L.LeafletMouseEvent) => {
      tocarRef.current?.({ lat: e.latlng.lat, lon: e.latlng.lng });
    });
    // Si la persona mueve el mapa, la cámara deja de seguir hasta que toque «Centrar».
    map.on('dragstart', () => setSuelto(true));
    mapRef.current = map;
    // El contenedor puede tener tamaño 0 al montar dentro de animaciones/Suspense.
    const t = window.setTimeout(() => map.invalidateSize(), 120);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(host.current);
    return () => {
      sigue = false;
      cambioTema.disconnect();
      window.clearTimeout(t);
      window.clearTimeout(espera);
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

  const hayVivo = Boolean(vivo);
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
    if (seguir) {
      // El letrero va en el punto al que se dirige: la recogida o la entrega.
      const haciaB = Boolean(destino);
      sync('a', origen, ficha('recoger'));
      sync('b', destino, ficha('entregar'));
      l.a?.setIcon(ficha('recoger', haciaB && ruta && terminaEn(ruta, destino) ? null : etiqueta));
      l.b?.setIcon(ficha('entregar', ruta && terminaEn(ruta, destino) ? etiqueta : null));
    } else {
      sync('a', origen, iconOrigen());
      sync('b', destino, iconDestino());
    }
    medida.current = ruta && ruta.length > 1 ? medirRuta(ruta as LatLon[]) : null;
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
    delete l.falta;
    if (ruta && ruta.length > 1) {
      // Borde blanco debajo: la ruta se lee bien sobre cualquier calle.
      const borde = {
        color: oscuro() ? '#0B0B0C' : '#fff',
        opacity: 0.95,
        lineJoin: 'round',
      } as const;
      const via = { color: oscuro() ? '#7CC243' : '#111112', lineJoin: 'round' } as const;
      const grueso = seguir ? 6 : 4.5;
      const falta = [
        L.polyline(ruta, { ...borde, weight: grueso + 5 }),
        L.polyline(ruta, { ...via, weight: grueso }),
      ];
      if (seguir && vivo && !sinMovimiento())
        // Destellos que corren hacia la llegada: en SVG para que los anime el navegador.
        falta.push(
          L.polyline(ruta, {
            renderer: L.svg(),
            className: s.flujo!,
            color: oscuro() ? '#eaffc4' : '#b9ee5c',
            weight: 2.6,
            interactive: false,
          }),
        );
      l.falta = falta;
      l.line = L.layerGroup([
        // Lo ya recorrido queda como una huella tenue debajo.
        ...(seguir && vivo
          ? [L.polyline(ruta, { color: oscuro() ? '#5c5c61' : '#a9a9ad', weight: 4, opacity: 0.7 })]
          : []),
        ...falta,
      ]).addTo(map);
    }

    const pts: L.LatLngExpression[] = [];
    if (origen) pts.push([origen.lat, origen.lon]);
    if (destino) pts.push([destino.lat, destino.lon]);
    if (vivo) pts.push([vivo.lat, vivo.lon]);
    for (const p of paradas ?? []) pts.push([p.lat, p.lon]);
    for (const p of puntos ?? []) pts.push([p.lat, p.lon]);
    // El movimiento del vehículo no reencuadra; al seguirlo, de eso se encarga el efecto de abajo.
    if (!seguir && vivo && !map.getBounds().contains([vivo.lat, vivo.lon]))
      encuadreRef.current = '';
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
    if (seguir && vivo && sueltoRef.current) return;
    if (vivo) ultimoFoco.current = L.latLng(vivo.lat, vivo.lon);
    if (ruta && ruta.length > 1) map.fitBounds(L.latLngBounds(ruta), opts);
    else if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), opts);
    else if (pts.length === 1 && pts[0])
      map.setView(pts[0], Math.max(map.getZoom(), 15), { animate: true });
    // La posición del vehículo tiene su propio efecto: aquí solo importa si hay uno.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    origen?.lat,
    origen?.lon,
    destino?.lat,
    destino?.lon,
    paradas,
    ruta,
    puntos,
    hayVivo,
    seguir,
    etiqueta,
    paddingInferior,
  ]);

  // El vehículo avanza por la vía, gira con ella y va gastando la ruta.
  const vLat = vivo?.lat;
  const vLon = vivo?.lon;
  useEffect(() => {
    const map = mapRef.current;
    const l = layers.current;
    if (!map) return;
    cancelAnimationFrame(animacion.current);
    if (vLat == null || vLon == null) {
      l.v?.remove();
      delete l.v;
      marcha.current = { metro: null, rumbo: 0 };
      return;
    }
    const m = medida.current;
    const cerca = m ? ubicarEnRuta(m, { lat: vLat, lon: vLon }) : null;
    const meta = m && cerca && cerca.desvio < FUERA ? cerca.recorrido : null;
    const fin: LatLon = m && meta != null ? enMetro(m, meta).punto : [vLat, vLon];
    const nuevo = !l.v;
    l.v ??= L.marker([fin[0], fin[1]], {
      icon: vehiculo(vivoTipo),
      keyboard: false,
      zIndexOffset: 500,
    }).addTo(map);
    const marca = l.v;
    const dibujo = () => marca.getElement()?.querySelector<HTMLElement>('i');
    const poner = (p: LatLon, grados: number) => {
      marca.setLatLng([p[0], p[1]]);
      marcha.current.rumbo = grados;
      const d = dibujo();
      if (d) d.style.transform = `rotate(${grados}deg)`;
    };
    const gastar = (metro: number | null) => {
      if (!m || metro == null) return;
      const resto = restoDe(m, metro).map(([a, b]) => [a, b] as [number, number]);
      for (const x of l.falta ?? []) x.setLatLngs(resto);
    };

    const p0 = marca.getLatLng();
    const inicio: LatLon = [p0.lat, p0.lng];
    const salto = metros(inicio, fin);
    // El metro anterior sirve solo si la ruta es la misma; si cambió, se ubica de nuevo en ella.
    const previo = m && meta != null ? ubicarEnRuta(m, { lat: p0.lat, lon: p0.lng }) : null;
    const deMetro = previo && previo.desvio < FUERA ? previo.recorrido : null;
    const porVia = m && meta != null && deMetro != null;
    const giroFin =
      m && meta != null
        ? enMetro(m, meta).rumbo
        : salto > 4
          ? rumbo(inicio, fin)
          : marcha.current.rumbo;
    if (nuevo || salto < 2 || salto > 3000 || sinMovimiento()) {
      poner(fin, girar(marcha.current.rumbo, giroFin));
      gastar(meta);
    } else {
      let t0 = 0;
      let pintado = 0;
      const paso = (t: number) => {
        t0 ||= t;
        const k = Math.min(1, (t - t0) / 4600);
        if (porVia) {
          const metro = deMetro + (meta - deMetro) * k;
          const e = enMetro(m, metro);
          const g = girar(marcha.current.rumbo, e.rumbo);
          poner(e.punto, marcha.current.rumbo + (g - marcha.current.rumbo) * 0.14);
          // La línea se recorta unas diez veces por segundo: igual de fluido y mucho más liviano.
          if (t - pintado > 100 || k === 1) {
            pintado = t;
            gastar(metro);
          }
        } else {
          const g = girar(marcha.current.rumbo, giroFin);
          poner(
            [inicio[0] + (fin[0] - inicio[0]) * k, inicio[1] + (fin[1] - inicio[1]) * k],
            marcha.current.rumbo + (g - marcha.current.rumbo) * 0.14,
          );
        }
        if (k < 1) animacion.current = requestAnimationFrame(paso);
      };
      animacion.current = requestAnimationFrame(paso);
    }

    // La cámara acompaña solo cuando el vehículo se corrió bastante: menos movimiento y menos trabajo.
    if (!seguir || sueltoRef.current) return;
    const donde = L.latLng(fin[0], fin[1]);
    const foco = ultimoFoco.current;
    const lado = map.getSize();
    const corrido = foco
      ? map.latLngToContainerPoint(foco).distanceTo(map.latLngToContainerPoint(donde))
      : Infinity;
    if (corrido < Math.min(lado.x, lado.y) * 0.2 && map.getBounds().pad(-0.12).contains(donde))
      return;
    ultimoFoco.current = donde;
    const llegada = m?.linea.at(-1);
    if (llegada)
      map.flyToBounds(L.latLngBounds([donde, [llegada[0], llegada[1]]]), {
        paddingTopLeft: [54, 96],
        paddingBottomRight: [54, 54 + paddingInferior],
        maxZoom: 17,
        duration: 1.1,
      });
    else map.panTo(donde, { animate: true });
  }, [vLat, vLon, ruta, vivoTipo, seguir, suelto, paddingInferior]);

  useEffect(() => {
    layers.current.v?.getElement()?.toggleAttribute('data-viejo', sinSenal);
  }, [sinSenal, vLat]);

  const lienzo = (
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
        background: 'var(--dx-mapa, #f6f3ec)',
        cursor: onTocar ? 'crosshair' : undefined,
      }}
    />
  );

  if (!seguir) return lienzo;
  return (
    <div className={s.marco}>
      {lienzo}
      {vivo && suelto ? (
        <button
          type="button"
          className={s.centrar}
          style={{ bottom: paddingInferior + 14 }}
          onClick={() => {
            ultimoFoco.current = null;
            setSuelto(false);
          }}
        >
          <LocateFixed size={18} aria-hidden="true" /> Centrar
        </button>
      ) : null}
    </div>
  );
}
