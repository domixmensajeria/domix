'use client';

import { useEffect, useRef } from 'react';

/* Mapa con Leaflet local + teselas de CartoDB Voyager (sin bloqueo por adblocker).
   Leaflet está instalado localmente en el paquete para máxima velocidad y cero fallos. */

// Teselas de alta velocidad en CDN global, no bloqueadas por adblockers
const TILES = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

function esOscuro() {
  if (typeof document === 'undefined') return false;
  const t = document.documentElement.getAttribute('data-theme');
  if (t === 'dark') return true;
  if (t === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
}

let loaderPromise = null;
export async function loadLeaflet() {
  if (typeof window === 'undefined') return Promise.reject(new Error('sin ventana'));
  if (window.L) return window.L;
  if (loaderPromise) return loaderPromise;

  loaderPromise = (async () => {
    try {
      // 1. Carga directa del paquete local
      const mod = await import('leaflet');
      const L = mod.default || mod;
      window.L = L;
      return L;
    } catch (err) {
      console.warn('Import local de Leaflet falló, usando CDN de respaldo:', err);
      // 2. Respaldo por CDN en Cloudflare (nunca bloqueado por adblockers)
      return new Promise((resolve, reject) => {
        if (!document.querySelector('link[href*="leaflet"]')) {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
          document.head.appendChild(link);
        }
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
        script.async = true;
        script.onload = () => resolve(window.L);
        script.onerror = () => reject(new Error('No se pudo cargar Leaflet'));
        document.head.appendChild(script);
      });
    }
  })();

  return loaderPromise;
}

/* Marcador con halo. El del repartidor late, para que se note que la
   posición es de verdad y no una foto vieja. */
function pinIcon(L, { color, icon, pulse, size = 34 }) {
  const halo = pulse
    ? `<span style="position:absolute;inset:-9px;border-radius:50%;background:${color};opacity:.22;animation:dxLate 1.9s ease-out infinite"></span>`
    : '';
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center">
             ${halo}
             <span style="position:relative;width:${size}px;height:${size}px;border-radius:50%;background:${color};
                          display:flex;align-items:center;justify-content:center;
                          box-shadow:0 4px 14px rgba(10,10,10,.45);border:2.5px solid #fff">
               <span class="mi mi-fill" style="font-size:${Math.round(size * 0.53)}px;color:#fff">${icon}</span>
             </span>
           </div>`,
  });
}

const isCoord = (p) => p && typeof Number(p.lat) === 'number' && !isNaN(Number(p.lat)) && typeof Number(p.lon) === 'number' && !isNaN(Number(p.lon)) && Number(p.lat) !== 0 && Number(p.lon) !== 0;

export default function MapView({
  height = 220,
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
  const observerRef = useRef(null);
  const tileRef = useRef(null);

  /* El mapa vive mientras la app cambia de claro a oscuro */
  useEffect(() => {
    const obs = new MutationObserver(() => {
      nodeRef.current?.classList.toggle('dx-mapa-oscuro', esOscuro());
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadLeaflet().then((L) => {
      if (cancelled || !nodeRef.current || mapRef.current) return;
      const start = isCoord(center) ? center
        : isCoord(pickup) ? pickup
        : isCoord(dropoff) ? dropoff
        : { lat: 3.8801, lon: -77.0312 }; // Buenaventura centro

      const map = L.map(nodeRef.current, {
        center: [Number(start.lat), Number(start.lon)],
        zoom: 14,
        zoomControl: interactive,
        dragging: interactive,
        scrollWheelZoom: false,
        attributionControl: false,
      });

      const capa = L.tileLayer(TILES, {
        subdomains: 'abcd',
        maxZoom: 20,
        detectRetina: true,
      }).addTo(map);

      tileRef.current = capa;
      nodeRef.current.classList.toggle('dx-mapa-oscuro', esOscuro());
      mapRef.current = map;
      draw();

      const fix = () => {
        try { map.invalidateSize({ animate: false }); } catch {}
      };
      requestAnimationFrame(fix);
      setTimeout(fix, 200);
      setTimeout(fix, 800);
      const ro = new ResizeObserver(fix);
      ro.observe(nodeRef.current);
      observerRef.current = ro;
    }).catch((e) => {
      console.warn('Error inicializando mapa:', e);
    });

    return () => {
      cancelled = true;
      observerRef.current?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = () => {
    try {
      const L = window.L;
      const map = mapRef.current;
      if (!L || !map) return;

      layersRef.current.forEach((l) => { try { map.removeLayer(l); } catch {} });
      layersRef.current = [];
      const add = (layer) => { layer.addTo(map); layersRef.current.push(layer); return layer; };
      const bounds = [];

      if (route?.length > 1) {
        const latlngs = route.filter(isCoord).map((p) => [Number(p.lat), Number(p.lon)]);
        if (latlngs.length > 1) {
          const oscuro = esOscuro();
          add(L.polyline(latlngs, { color: oscuro ? '#0a0a0a' : '#17140F', weight: 7, opacity: .28, lineCap: 'round' }));
          add(L.polyline(latlngs, { color: oscuro ? '#f7f7f8' : '#17140F', weight: 4, opacity: .9, lineCap: 'round' }));
          const guion = L.polyline(latlngs, { color: '#5FBF45', weight: 2.5, opacity: .95, dashArray: '2 12', lineCap: 'round', className: 'dx-ruta' });
          add(guion);
          latlngs.forEach((p) => bounds.push(p));
        }
      }

      if (isCoord(pickup)) {
        add(L.marker([Number(pickup.lat), Number(pickup.lon)], { icon: pinIcon(L, { color: '#17140F', icon: 'store' }) }));
        bounds.push([Number(pickup.lat), Number(pickup.lon)]);
      }
      if (isCoord(dropoff)) {
        add(L.marker([Number(dropoff.lat), Number(dropoff.lon)], { icon: pinIcon(L, { color: '#2F7A24', icon: 'location_on' }) }));
        bounds.push([Number(dropoff.lat), Number(dropoff.lon)]);
      }
      if (isCoord(courier)) {
        add(L.marker([Number(courier.lat), Number(courier.lon)], { icon: pinIcon(L, { color: '#1B4F8F', icon: 'two_wheeler', pulse: true }) }));
        bounds.push([Number(courier.lat), Number(courier.lon)]);
      }
      (couriers || []).forEach((c) => {
        if (!isCoord(c)) return;
        add(L.marker([Number(c.lat), Number(c.lon)], {
          icon: pinIcon(L, { color: c.status === 'online' ? '#2F7A24' : c.status === 'busy' ? '#1B4F8F' : '#B6AFA4', icon: 'two_wheeler' }),
        })).bindTooltip(c.name || 'Repartidor', { direction: 'top', offset: [0, -16] });
        bounds.push([Number(c.lat), Number(c.lon)]);
      });

      if (radiusKm && isCoord(center)) {
        add(L.circle([Number(center.lat), Number(center.lon)], {
          radius: Number(radiusKm) * 1000, color: '#2F7A24', weight: 1.5, fillColor: '#2F7A24', fillOpacity: .07,
        }));
      }

      if (bounds.length > 1) {
        try { map.fitBounds(bounds, { padding: [34, 34], maxZoom: 16 }); } catch {}
      } else if (bounds.length === 1) {
        map.setView(bounds[0], 15);
      } else if (isCoord(center)) {
        map.setView([Number(center.lat), Number(center.lon)], radiusKm ? 12 : 14);
      }
    } catch (err) {
      console.warn('MapView draw catch:', err);
    }
  };

  useEffect(() => { draw(); });

  return (
    <div
      ref={nodeRef}
      style={{
        height, width: '100%', borderRadius: 'var(--sh-lg)', overflow: 'hidden',
        background: 'var(--surface-container, #e2e8f0)',
        position: 'relative', zIndex: 0, isolation: 'isolate',
        ...style,
      }}
    />
  );
}
