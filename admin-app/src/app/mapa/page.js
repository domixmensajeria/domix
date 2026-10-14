'use client';

import { useState, useMemo } from 'react';
import TopBar from '../../components/TopBar';
import GuiaSeccion from '../../components/GuiaSeccion';
import MapView from '../../components/MapView';
import { Icon, Card, Overline, Chip, Button } from '../../components/ui';
import { useOps } from '../../context/OpsProvider';
import { SERVICE_LABELS, SERVICE_ICON, STATUS_META, OPEN_STATUSES } from '../../lib/ops';
import { money } from '../../lib/pricing';

const COORD_CASCAJAL = { lat: 3.8884, lon: -77.0771 }; // Isla Cascajal / Centro / Pueblo Nuevo
const COORD_CONTINENTE = { lat: 3.8785, lon: -77.0150 }; // Continente / Bellavista / La Independencia

export default function MapaPage() {
  const { requests, couriers, branches } = useOps();
  const [selected, setSelected] = useState(null);
  const [tipoFiltro, setTipoFiltro] = useState('todos'); // 'todos' | 'moto' | 'taxi' | 'placa_blanca'
  const [centroCustom, setCentroCustom] = useState(null);

  const activos = requests.filter((r) => OPEN_STATUSES.includes(r.status) && r.status !== 'requested');
  const branch = branches.find((b) => b.is_active) || branches[0];
  const centroDefault = branch ? { lat: branch.center_lat, lon: branch.center_lon } : { lat: 3.8828, lon: -77.0385 };
  const centroActual = centroCustom || centroDefault;

  const req = selected ? requests.find((r) => r.id === selected) : null;
  const courierOf = (r) => couriers.find((c) => c.id === r?.courier_id);

  const flotaFiltrada = useMemo(() => {
    return couriers
      .filter((c) => c.lat != null)
      .filter((c) => {
        if (tipoFiltro === 'todos') return true;
        const tipo = c.vehicle_type || (c.tipos?.includes('taxi') ? 'taxi' : c.tipos?.includes('placa_blanca') ? 'placa_blanca' : 'moto');
        return tipo === tipoFiltro;
      })
      .map((c) => ({
        lat: c.lat,
        lon: c.lon,
        status: c.status,
        vehicle_type: c.vehicle_type || (c.tipos?.includes('taxi') ? 'taxi' : c.tipos?.includes('placa_blanca') ? 'placa_blanca' : 'moto'),
        name: `${c.first_name} ${c.last_name || ''}`.trim(),
        phone: c.phone,
      }));
  }, [couriers, tipoFiltro]);

  const pickup = req ? (req.pickup_point || (req.pickup_lat != null ? { lat: req.pickup_lat, lon: req.pickup_lon } : null)) : null;
  const dropoff = req ? (req.dropoff_point || (req.dropoff_lat != null ? { lat: req.dropoff_lat, lon: req.dropoff_lon } : null)) : null;
  const courier = courierOf(req);

  return (
    <>
      <TopBar
        title="Mapa de Flota en Vivo"
        subtitle="Monitoreo geoespacial en tiempo real · Buenaventura (Isla Cascajal & Continente)"
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            <Button
              variant={centroCustom === COORD_CASCAJAL ? 'filled' : 'outline'}
              style={{ fontSize: 12, height: 32, padding: '0 10px' }}
              onClick={() => setCentroCustom(COORD_CASCAJAL)}
            >
              Isla Cascajal
            </Button>
            <Button
              variant={centroCustom === COORD_CONTINENTE ? 'filled' : 'outline'}
              style={{ fontSize: 12, height: 32, padding: '0 10px' }}
              onClick={() => setCentroCustom(COORD_CONTINENTE)}
            >
              Continente
            </Button>
            <Button
              variant={!centroCustom ? 'filled' : 'outline'}
              style={{ fontSize: 12, height: 32, padding: '0 10px' }}
              onClick={() => setCentroCustom(null)}
            >
              Toda la Ciudad
            </Button>
          </div>
        }
      />

      <div className="dx-content sb" style={{ animation: 'trFade .25s ease' }}>
        <GuiaSeccion
          id="mapa"
          tono="navy"
          titulo="Radares y Ubicación de la Flota"
          frase="Cartografía retina en vivo. Visualiza conductores libres, servicios en curso y el corredor hacia Cali."
          puntos={[
            { i: 'two_wheeler', t: 'Motos', s: 'Mensajería, encomiendas y mandados' },
            { i: 'local_taxi', t: 'Taxis', s: 'Carreras urbanas en el puerto' },
            { i: 'airport_shuttle', t: 'Vans', s: 'Ruta intermunicipal a Cali' },
          ]}
        />

        {/* Filtros de Vehículos estilo Apple Glassmorphic */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {[
              { id: 'todos', label: 'Todos los vehículos', icon: 'apps' },
              { id: 'moto', label: 'Motos de Reparto', icon: 'two_wheeler' },
              { id: 'taxi', label: 'Taxis Urbanos', icon: 'local_taxi' },
              { id: 'placa_blanca', label: 'Camionetas a Cali', icon: 'airport_shuttle' },
            ].map((f) => {
              const activo = tipoFiltro === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setTipoFiltro(f.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    height: 32,
                    padding: '0 12px',
                    borderRadius: 99,
                    border: activo ? '1px solid #16a34a' : '1px solid var(--bd2, rgba(0,0,0,0.1))',
                    background: activo ? 'rgba(22, 163, 74, 0.12)' : 'var(--sf, #fff)',
                    color: activo ? '#16a34a' : 'var(--tx, #0f172a)',
                    font: '700 12px Manrope, sans-serif',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon name={f.icon} size={15} color={activo ? '#16a34a' : 'var(--mu)'} />
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#16a34a' }} />
              <strong>{couriers.filter((c) => c.status === 'online').length}</strong> libres
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#0284c7' }} />
              <strong>{activos.length}</strong> en curso
            </span>
          </div>
        </div>

        {/* Contenedor del Mapa y Panel de Servicios Activos */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 350px', gap: 16, alignItems: 'start' }}>
          <Card style={{ padding: 0, overflow: 'hidden', borderRadius: '20px' }}>
            <MapView
              height={580}
              center={centroActual}
              couriers={req ? [] : flotaFiltrada}
              pickup={pickup}
              dropoff={dropoff}
              courier={courier?.lat != null ? { lat: courier.lat, lon: courier.lon } : null}
              radiusKm={req ? undefined : branch?.coverage_radius_km || 8}
              style={{ borderRadius: 0, border: 'none' }}
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 18px', borderTop: '1px solid var(--bd2)', flexWrap: 'wrap', background: 'var(--card-bg, #fff)' }}>
              {[
                { color: '#16a34a', label: 'En línea (Disponible)' },
                { color: '#0284c7', label: 'En entrega / Carrera' },
                { color: '#94a3b8', label: 'Desconectado' },
              ].map((s) => (
                <span key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--tx)' }}>
                  <span style={{ width: 9, height: 9, borderRadius: '50%', background: s.color }} /> {s.label}
                </span>
              ))}
              <span style={{ flex: 1 }} />
              {req && (
                <Button
                  variant="outline"
                  icon="close"
                  onClick={() => setSelected(null)}
                  style={{ height: 30, fontSize: 12, padding: '0 10px' }}
                >
                  Ver Toda la Flota
                </Button>
              )}
            </div>
          </Card>

          {/* Panel Lateral de Servicios en Calle */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Card style={{ padding: '16px 18px', borderRadius: '18px' }}>
              <Overline style={{ marginBottom: 8 }}>Sede Principal</Overline>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(22, 163, 74, 0.12)', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  <Icon name="anchor" size={20} fill />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: 'block', font: '800 14px Manrope, sans-serif' }}>
                    {branch?.city || 'Buenaventura'}
                  </span>
                  <span style={{ display: 'block', fontSize: 11.5, color: 'var(--mu)', marginTop: 1 }}>
                    Radio operativo de {branch?.coverage_radius_km || 8} km
                  </span>
                </div>
              </div>
            </Card>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <Overline style={{ margin: 0 }}>Entregas y Carreras en Calle ({activos.length})</Overline>
                {activos.length > 0 && <span style={{ fontSize: 11, color: 'var(--mu)' }}>Toca una para enfocar</span>}
              </div>

              {activos.length === 0 ? (
                <Card style={{ padding: '24px 16px', textAlign: 'center', borderRadius: '18px', fontSize: 12.5, color: 'var(--mu)' }}>
                  No hay servicios en curso en la calle en este momento.
                </Card>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {activos.map((r) => {
                    const c = courierOf(r);
                    const st = STATUS_META[r.status] || STATUS_META.requested;
                    const on = selected === r.id;

                    return (
                      <div
                        key={r.id}
                        onClick={() => setSelected(on ? null : r.id)}
                        style={{
                          padding: '12px 14px',
                          borderRadius: '16px',
                          cursor: 'pointer',
                          background: on ? 'rgba(2, 132, 199, 0.08)' : 'var(--card-bg, rgba(255, 255, 255, 0.85))',
                          border: on ? '1.5px solid #0284c7' : '1px solid var(--bd2, rgba(226, 232, 240, 0.8))',
                          boxShadow: on ? '0 8px 20px -4px rgba(2, 132, 199, 0.18)' : '0 2px 6px rgba(0,0,0,0.02)',
                          transition: 'all 0.18s ease',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 10,
                              background: 'rgba(2, 132, 199, 0.1)',
                              color: '#0284c7',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flex: 'none',
                            }}
                          >
                            <Icon name={SERVICE_ICON[r.service_type] || 'inventory_2'} size={16} />
                          </span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ display: 'block', font: '800 12.5px Manrope, sans-serif' }}>
                              {SERVICE_LABELS[r.service_type] || r.service_type}
                            </span>
                            <span style={{ display: 'block', fontSize: 11, color: 'var(--mu)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {c ? `Conductor: ${c.first_name}` : 'Sin conductor'}
                            </span>
                          </div>
                          <span style={{ font: "800 14px 'IBM Plex Mono', monospace", color: 'var(--tx)' }}>
                            {money(r.price)}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 10 }}>
                          <span style={{ fontSize: 10.5, fontWeight: 700, color: st.fg, background: st.bg, padding: '2px 8px', borderRadius: 6 }}>
                            {st.label}
                          </span>
                          {r.turbo && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5, fontWeight: 800, color: '#ea580c', background: 'rgba(249, 115, 22, 0.12)', padding: '2px 8px', borderRadius: 6 }}>
                              <Icon name="bolt" size={11} fill color="#ea580c" /> TURBO
                            </span>
                          )}
                          <span style={{ fontSize: 11, color: 'var(--mu)' }}>
                            {on ? '✓ Enfocado' : 'Ver ruta'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
