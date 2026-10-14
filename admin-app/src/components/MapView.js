'use client';

import { useEffect, useRef } from 'react';

/* =====================================================================
   MAPVIEW ULTRA PRO: CARTO Retinal Tiles + Apple Glassmorphic Markers
   Diseñado especialmente para la geografía de Buenaventura e Isla Cascajal.
   ===================================================================== */

const LEAFLET_CDN = {
  css: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  js: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  fallbackCss: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  fallbackJs: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
};

// CartoDB Voyager: cartografía moderna, limpia, retina-ready y libre de publicidad
const TILES_LIGHT = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const TILES_DARK = 'https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png';
const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

// Coordenadas oficiales de Buenaventura (Punto neurálgico entre Isla Cascajal y Continente)
const CENTRO_BUENAVENTURA = { lat: 3.8828, lon: -77.0385 };

function esOscuro() {
  if (typeof document === 'undefined') return false;
  const t = document.documentElement.getAttribute('data-theme');
  if (t === 'dark') return true;
  if (t === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
}

let loaderPromise = null;
export function loadLeaflet() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Sin entorno de navegador'));
  if (window.L) return Promise.resolve(window.L);
  if (loaderPromise) return loaderPromise;

  loaderPromise = new Promise((resolve, reject) => {
    // Inyectar CSS
    if (!document.querySelector(`link[data-leaflet="1"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = LEAFLET_CDN.css;
      link.setAttribute('data-leaflet', '1');
      link.onerror = () => { link.href = LEAFLET_CDN.fallbackCss; };
      document.head.appendChild(link);
    }

    // Inyectar JS
    const script = document.createElement('script');
    script.src = LEAFLET_CDN.js;
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = () => {
      const fb = document.createElement('script');
      fb.src = LEAFLET_CDN.fallbackJs;
      fb.onload = () => resolve(window.L);
      fb.onerror = () => reject(new Error('No se pudo cargar Leaflet'));
      document.head.appendChild(fb);
    };
    document.head.appendChild(script);
  });

  return loaderPromise;
}

/* Iconos de pines y vehículos Ultra PRO con halo y sombra de profundidad */
function crearPinIcon(L, { color, icon, pulse, size = 36, label, sublabel }) {
  const halo = pulse
    ? `<span style="position:absolute;inset:-10px;border-radius:50%;background:${color};opacity:.3;animation:dxLate 1.8s ease-out infinite;pointer-events:none"></span>`
    : '';

  const pill = label
    ? `<div style="position:absolute;bottom:calc(100% + 6px);left:50%;transform:translateX(-50%);white-space:nowrap;background:rgba(15,23,42,0.85);backdrop-filter:blur(8px);color:#fff;padding:3px 8px;border-radius:8px;font:700 11px Manrope,sans-serif;box-shadow:0 4px 12px rgba(0,0,0,0.25);pointer-events:none;border:1px solid rgba(255,255,255,0.2)">
        ${label}
        ${sublabel ? `<span style="display:block;font-size:9.5px;font-weight:500;opacity:0.8">${sublabel}</span>` : ''}
       </div>`
    : '';

  return L.divIcon({
    className: 'dx-map-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center">
             ${pill}
             ${halo}
             <div style="position:relative;width:${size}px;height:${size}px;border-radius:50%;background:${color};
                          display:flex;align-items:center;justify-content:center;
                          box-shadow:0 6px 18px rgba(0,0,0,0.35);border:2.5px solid #ffffff">
               <span class="mi mi-fill" style="font-size:${Math.round(size * 0.52)}px;color:#ffffff;line-height:1">${icon}</span>
             </div>
           </div>`,
  });
}

export default function MapView({
  height = 240,
  center,
  pickup,
  dropoff,
  courier,
  route = [],
  couriers = [],
  radiusKm,
  interactive = true,
  style,
}) {
  const nodeRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef([]);
  const tileLayerRef = useRef(null);

  const isCoord = (p) => p && typeof Number(p.lat) === 'number' && !isNaN(Number(p.lat)) && typeof Number(p.lon) === 'number' && !isNaN(Number(p.lon)) && Number(p.lat) !== 0 && Number(p.lon) !== 0;

  // Cambiar capa de teselas si cambia el tema claro/oscuro
  const actualizarTemaMapa = (map) => {
    if (!map || !window.L) return;
    const oscuro = esOscuro();
    const url = oscuro ? TILES_DARK : TILES_LIGHT;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    tileLayerRef.current = window.L.tileLayer(url, {
      subdomains: 'abcd',
      maxZoom: 20,
      attribution: ATTR,
    }).addTo(map);
  };

  useEffect(() => {
    let cancelled = false;

    loadLeaflet().then((L) => {
      if (cancelled || !nodeRef.current || mapRef.current) return;

      const pInicial = center || pickup || dropoff || CENTRO_BUENAVENTURA;
      const lat = isCoord(pInicial) ? Number(pInicial.lat) : CENTRO_BUENAVENTURA.lat;
      const lon = isCoord(pInicial) ? Number(pInicial.lon) : CENTRO_BUENAVENTURA.lon;

      const map = L.map(nodeRef.current, {
        center: [lat, lon],
        zoom: 14,
        zoomControl: interactive,
        dragging: interactive,
        scrollWheelZoom: false,
        attributionControl: false,
      });

      actualizarTemaMapa(map);
      mapRef.current = map;
      draw();

      const ajustarTamano = () => {
        try { map.invalidateSize({ animate: false }); } catch {}
      };
      requestAnimationFrame(ajustarTamano);
      setTimeout(ajustarTamano, 250);

      const ro = new ResizeObserver(ajustarTamano);
      ro.observe(nodeRef.current);

      return () => {
        ro.disconnect();
      };
    }).catch((err) => {
      console.warn('Error iniciando mapa Leaflet:', err);
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Observar cambios de tema en el documento
  useEffect(() => {
    const obs = new MutationObserver(() => {
      if (mapRef.current) actualizarTemaMapa(mapRef.current);
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  const draw = () => {
    try {
      const L = window.L;
      const map = mapRef.current;
      if (!L || !map) return;

      layersRef.current.forEach((l) => {
        try { map.removeLayer(l); } catch {}
      });
      layersRef.current = [];

      const add = (layer) => {
        layer.addTo(map);
        layersRef.current.push(layer);
        return layer;
      };

      const bounds = [];

      // 1. Trazado de Ruta
      if (route?.length > 1) {
        const latlngs = route.filter(isCoord).map((p) => [Number(p.lat), Number(p.lon)]);
        if (latlngs.length > 1) {
          const oscuro = esOscuro();
          // Sombra de fondo
          add(L.polyline(latlngs, {
            color: oscuro ? '#0f172a' : '#1e293b',
            weight: 7,
            opacity: 0.25,
            lineCap: 'round',
          }));
          // Trazo principal
          add(L.polyline(latlngs, {
            color: oscuro ? '#38bdf8' : '#0284c7',
            weight: 4.5,
            opacity: 0.9,
            lineCap: 'round',
          }));
          // Guión animado de flujo
          add(L.polyline(latlngs, {
            color: '#22c55e',
            weight: 2.5,
            opacity: 0.95,
            dashArray: '3 10',
            lineCap: 'round',
            className: 'dx-ruta-viva',
          }));
          latlngs.forEach((p) => bounds.push(p));
        }
      }

      // 2. Punto de Recogida
      if (isCoord(pickup)) {
        add(L.marker([Number(pickup.lat), Number(pickup.lon)], {
          icon: crearPinIcon(L, { color: '#0f172a', icon: 'storefront', size: 34, label: 'Recogida' }),
        }));
        bounds.push([Number(pickup.lat), Number(pickup.lon)]);
      }

      // 3. Punto de Entrega
      if (isCoord(dropoff)) {
        add(L.marker([Number(dropoff.lat), Number(dropoff.lon)], {
          icon: crearPinIcon(L, { color: '#16a34a', icon: 'flag', size: 34, label: 'Destino' }),
        }));
        bounds.push([Number(dropoff.lat), Number(dropoff.lon)]);
      }

      // 4. Conductor asignado
      if (isCoord(courier)) {
        add(L.marker([Number(courier.lat), Number(courier.lon)], {
          icon: crearPinIcon(L, { color: '#2563eb', icon: 'two_wheeler', pulse: true, size: 38, label: 'En camino' }),
        }));
        bounds.push([Number(courier.lat), Number(courier.lon)]);
      }

      // 5. Flota activa en Buenaventura
      (couriers || []).forEach((c) => {
        if (!isCoord(c)) return;
        const color = c.status === 'online' ? '#16a34a' : c.status === 'busy' ? '#2563eb' : '#94a3b8';
        const icono = c.vehicle_type === 'taxi' ? 'local_taxi' : c.vehicle_type === 'placa_blanca' ? 'airport_shuttle' : 'two_wheeler';
        const estadoTexto = c.status === 'online' ? '🟢 Libre' : c.status === 'busy' ? '🔵 En servicio' : '⚪ Offline';

        const marker = add(L.marker([Number(c.lat), Number(c.lon)], {
          icon: crearPinIcon(L, {
            color,
            icon: icono,
            pulse: c.status === 'online',
            size: 32,
          }),
        }));

        marker.bindPopup(`
          <div style="font-family:Manrope,sans-serif;padding:4px">
            <strong style="display:block;font-size:13px;color:#0f172a">${c.name || 'Conductor'}</strong>
            <span style="display:inline-block;margin-top:3px;font-size:11px;font-weight:700;color:${color}">${estadoTexto}</span>
            <span style="display:block;font-size:10.5px;color:#64748b;margin-top:2px">Buenaventura · ${c.vehicle_type || 'Moto'}</span>
          </div>
        `, { closeButton: false, offset: [0, -10] });

        bounds.push([Number(c.lat), Number(c.lon)]);
      });

      // 6. Círculo de cobertura de la sede
      if (radiusKm && isCoord(center)) {
        add(L.circle([Number(center.lat), Number(center.lon)], {
          radius: Number(radiusKm) * 1000,
          color: '#16a34a',
          weight: 1.5,
          dashArray: '4 6',
          fillColor: '#16a34a',
          fillOpacity: 0.04,
        }));
      }

      // 7. Auto-encuadre inteligente
      if (bounds.length > 1) {
        try { map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 }); } catch {}
      } else if (bounds.length === 1) {
        map.setView(bounds[0], 15);
      } else if (isCoord(center)) {
        map.setView([Number(center.lat), Number(center.lon)], radiusKm ? 13 : 14);
      } else {
        map.setView([CENTRO_BUENAVENTURA.lat, CENTRO_BUENAVENTURA.lon], 14);
      }
    } catch (err) {
      console.warn('MapView draw catch:', err);
    }
  };

  useEffect(() => {
    draw();
  });

  return (
    <div
      ref={nodeRef}
      style={{
        height,
        width: '100%',
        borderRadius: '18px',
        overflow: 'hidden',
        background: 'var(--sf, #f8fafc)',
        border: '1px solid var(--bd2, rgba(226, 232, 240, 0.8))',
        position: 'relative',
        zIndex: 0,
        isolation: 'isolate',
        boxShadow: '0 4px 20px -4px rgba(0,0,0,0.06)',
        ...style,
      }}
    />
  );
}
