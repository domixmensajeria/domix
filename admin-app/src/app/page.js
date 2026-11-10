'use client';

import { useRouter } from 'next/navigation';
import TopBar from '../components/TopBar';
import GuiaSeccion from '../components/GuiaSeccion';
import MapView from '../components/MapView';
import { Icon, Card, CardTitle, Kpi, Pill, Button, QueueRow, MixBar, Spinner } from '../components/ui';
import { useOps } from '../context/OpsProvider';
import { SERVICE_LABELS, SERVICE_ICON, STATUS_META, OPEN_STATUSES } from '../lib/ops';
import { money } from '../lib/pricing';
import { usePct } from '../lib/pct';

/* Franjas horarias del día operativo en Buenaventura (07:00 a 21:00) */
const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

const SERVICE_THEMES = {
  mensajeria: { color: '#16a34a', bg: 'rgba(34, 197, 94, 0.12)', label: 'Mensajería' },
  encomienda: { color: '#0284c7', bg: 'rgba(14, 165, 233, 0.12)', label: 'Encomienda' },
  domicilio: { color: '#d97706', bg: 'rgba(245, 158, 11, 0.12)', label: 'Domicilio' },
  mandado: { color: '#9333ea', bg: 'rgba(168, 85, 247, 0.12)', label: 'Mandado' },
  taxi: { color: '#ca8a04', bg: 'rgba(234, 179, 8, 0.12)', label: 'Taxi Urbano' },
  placa_blanca: { color: '#4f46e5', bg: 'rgba(99, 102, 241, 0.12)', label: 'Viaje a Cali' },
  intermunicipal_encomienda: { color: '#0d9488', bg: 'rgba(20, 184, 166, 0.12)', label: 'Encomienda Cali' },
};

function hace(iso) {
  if (!iso) return 'hace un momento';
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  return h < 24 ? `hace ${h} h` : `hace ${Math.floor(h / 24)} d`;
}

export default function DashboardPage() {
  const router = useRouter();
  const { requests, couriers, branches, loading, stats, effectiveRules, suggestedSurge, isDemo } = useOps();
  const pct = usePct();

  if (loading) {
    return (
      <>
        <TopBar title="Dashboard Buenaventura" subtitle="Sincronizando operaciones del puerto…" />
        <div className="dx-content" style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}>
          <Spinner />
        </div>
      </>
    );
  }

  const hoyStr = new Date().toDateString();
  const hoy = requests.filter((r) => new Date(r.created_at).toDateString() === hoyStr);
  const entregadosHoy = hoy.filter((r) => r.status === 'delivered');
  const canceladosHoy = hoy.filter((r) => r.status === 'cancelled');
  const ingresoHoy = entregadosHoy.reduce((s, r) => s + Number(r.price || 0), 0);
  // Parte del conductor según el porcentaje de cada servicio (Pagos → Porcentajes y saldo)
  const pagoConductores = Math.round(entregadosHoy.reduce((s, r) => s + Number(r.price || 0) * pct(r.service_type) / 100, 0));
  const margenDomix = ingresoHoy - pagoConductores;
  const ticket = entregadosHoy.length ? Math.round(ingresoHoy / entregadosHoy.length) : 0;
  const tasaCancel = hoy.length ? ((canceladosHoy.length / hoy.length) * 100).toFixed(1) : '0,0';

  // Espera promedio hasta asignar
  const asignados = hoy.filter((r) => r.assigned_at);
  const esperaProm = asignados.length
    ? (asignados.reduce((s, r) => s + (new Date(r.assigned_at) - new Date(r.created_at)) / 60000, 0) / asignados.length).toFixed(1)
    : '0,0';

  // Pedidos por hora
  const cols = HOURS.map((h) => {
    const enHora = hoy.filter((r) => new Date(r.created_at).getHours() === h);
    return {
      h,
      label: `${h}:00`,
      done: enHora.filter((r) => r.status !== 'cancelled').length,
      cancel: enHora.filter((r) => r.status === 'cancelled').length,
    };
  });
  const maxCol = Math.max(1, ...cols.map((c) => c.done + c.cancel));

  // Colas operativas
  const sinAsignar = requests.filter((r) => r.status === 'requested');
  const demorados = sinAsignar.filter((r) => Date.now() - new Date(r.created_at).getTime() > 8 * 60000);
  const turboActivos = requests.filter((r) => r.turbo && OPEN_STATUSES.includes(r.status));
  const sinCuenta = couriers.filter((c) => !c.payout_account);
  const enCurso = requests.filter((r) => OPEN_STATUSES.includes(r.status) && r.status !== 'requested');

  // Mezcla de servicios
  const mezcla = Object.keys(SERVICE_LABELS)
    .map((k) => ({
      key: k,
      label: SERVICE_LABELS[k],
      count: requests.filter((r) => r.service_type === k).length,
      color: SERVICE_THEMES[k]?.color || '#0284c7',
    }))
    .sort((a, b) => b.count - a.count);
  const totalMezcla = mezcla.reduce((s, m) => s + m.count, 0);

  // Ranking de conductores
  const ranking = couriers
    .map((c) => {
      const suyos = hoy.filter((r) => r.courier_id === c.id && r.status === 'delivered');
      return {
        ...c,
        entregas: suyos.length,
        generado: suyos.reduce((s, r) => s + Number(r.price || 0), 0),
        gananciaConductor: Math.round(suyos.reduce((s, r) => s + Number(r.price || 0) * pct(r.service_type) / 100, 0)),
      };
    })
    .sort((a, b) => b.entregas - a.entregas || b.generado - a.generado)
    .slice(0, 5);

  const actividad = requests.slice(0, 7);
  const flota = couriers.filter((c) => c.lat != null).map((c) => ({
    lat: c.lat,
    lon: c.lon,
    status: c.status,
    vehicle_type: c.vehicle_type || (c.tipos?.includes('taxi') ? 'taxi' : c.tipos?.includes('placa_blanca') ? 'placa_blanca' : 'moto'),
    name: `${c.first_name} ${c.last_name || ''}`.trim(),
  }));

  const centro = branches.find((b) => b.is_active) || branches[0] || { city: 'Buenaventura', coverage_radius_km: 8 };

  return (
    <>
      <TopBar
        title="Dashboard Buenaventura"
        subtitle="Centro de Control Operativo · Distrito Portuario y Biodiverso"
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="outline" icon="map" onClick={() => router.push('/mapa')}>
              Ver Mapa Flota
            </Button>
            <Button icon="add" onClick={() => router.push('/pedidos?nuevo=1')}>
              Nuevo Pedido
            </Button>
          </div>
        }
      />

      <div className="dx-content sb" style={{ animation: 'trFade .25s ease' }}>
        {/* Banner de Identidad Local y Estado Operativo */}
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            padding: '16px 20px',
            borderRadius: '20px',
            marginBottom: '18px',
            background: 'linear-gradient(135deg, rgba(22, 163, 74, 0.08) 0%, rgba(2, 132, 199, 0.08) 100%)',
            border: '1px solid rgba(22, 163, 74, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: '#16a34a',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(22, 163, 74, 0.3)',
                flex: 'none',
              }}
            >
              <Icon name="anchor" size={24} fill />
            </span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ font: '800 15px Manrope, sans-serif', color: 'var(--tx, #0f172a)' }}>
                  Operación Buenaventura en Vivo
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '2px 8px',
                    borderRadius: 99,
                    background: 'rgba(22, 163, 74, 0.15)',
                    color: '#16a34a',
                    font: '800 10.5px Manrope, sans-serif',
                  }}
                >
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a', animation: 'dxLate 1.5s infinite' }} />
                  ACTIVO
                </span>
              </div>
              <span style={{ display: 'block', fontSize: 12, color: 'var(--mu, #64748b)', marginTop: 2 }}>
                Isla Cascajal · Continente · Vía al Mar (Cali) · Piqueras y Corredores
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ textAlign: 'right' }}>
              <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--mu)', textTransform: 'uppercase' }}>
                Conductores en Línea
              </span>
              <span style={{ font: "800 16px 'IBM Plex Mono', monospace", color: '#16a34a' }}>
                {stats.online || couriers.filter((c) => c.status === 'online').length} activos
              </span>
            </div>
            <div style={{ height: 28, width: 1, background: 'rgba(226, 232, 240, 0.8)' }} />
            <div style={{ textAlign: 'right' }}>
              <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--mu)', textTransform: 'uppercase' }}>
                En Ruta Ahora
              </span>
              <span style={{ font: "800 16px 'IBM Plex Mono', monospace", color: '#0284c7' }}>
                {enCurso.length} servicios
              </span>
            </div>
          </div>
        </div>

        <GuiaSeccion
          id="dashboard"
          tono="green"
          titulo="Tablero de Mando · Buenaventura"
          frase="Control central de carreras, encomiendas locales, salidas a Cali y métricas en tiempo real en Isla Cascajal y Continente."
          puntos={[
            { i: 'payments', t: 'Facturación', s: 'Desglose 70% Conductor / 30% Domix' },
            { i: 'two_wheeler', t: 'Flota Local', s: 'Motos, Taxis y Vans activas' },
            { i: 'pending_actions', t: 'Despacho Rápido', s: 'Pedidos pendientes de asignar' },
          ]}
        />

        {/* KPIs Principales con estética Apple Glassmorphic */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 18 }}>
          <div
            className="dx-card"
            style={{
              padding: '18px 20px',
              borderRadius: '18px',
              background: 'var(--card-bg, rgba(255, 255, 255, 0.82))',
              backdropFilter: 'blur(20px)',
              border: '1px solid var(--card-border, rgba(255, 255, 255, 0.65))',
              boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--mu, #64748b)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Servicios Hoy
              </span>
              <span style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(2, 132, 199, 0.12)', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="receipt_long" size={17} />
              </span>
            </div>
            <div style={{ font: "800 28px/1.1 'IBM Plex Mono', monospace", margin: '10px 0 4px', color: 'var(--tx, #0f172a)' }}>
              {hoy.length}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: '#16a34a' }}>
              <span>✓ {entregadosHoy.length} entregados</span>
              <span style={{ color: 'var(--mu)', fontWeight: 500 }}>· {canceladosHoy.length} cancelados</span>
            </div>
          </div>

          <div
            className="dx-card"
            style={{
              padding: '18px 20px',
              borderRadius: '18px',
              background: 'var(--card-bg, rgba(255, 255, 255, 0.82))',
              backdropFilter: 'blur(20px)',
              border: '1px solid var(--card-border, rgba(255, 255, 255, 0.65))',
              boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--mu, #64748b)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Facturación Bruta
              </span>
              <span style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(22, 163, 74, 0.12)', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="payments" size={17} />
              </span>
            </div>
            <div style={{ font: "800 26px/1.1 'IBM Plex Mono', monospace", margin: '10px 0 4px', color: '#16a34a' }}>
              {money(ingresoHoy)}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--mu, #64748b)' }}>
              Ticket promedio: <strong>{money(ticket)}</strong>
            </div>
          </div>

          <div
            className="dx-card"
            style={{
              padding: '18px 20px',
              borderRadius: '18px',
              background: 'var(--card-bg, rgba(255, 255, 255, 0.82))',
              backdropFilter: 'blur(20px)',
              border: '1px solid var(--card-border, rgba(255, 255, 255, 0.65))',
              boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--mu, #64748b)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Split 70/30
              </span>
              <span style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(168, 85, 247, 0.12)', color: '#9333ea', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="pie_chart" size={17} />
              </span>
            </div>
            <div style={{ font: "800 20px/1.2 'IBM Plex Mono', monospace", margin: '10px 0 4px', color: 'var(--tx, #0f172a)' }}>
              {money(pagoConductores)} <span style={{ fontSize: 12, color: 'var(--mu)', fontWeight: 600 }}>/ {money(margenDomix)}</span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--mu, #64748b)' }}>
              70% Conductores · 30% Domix
            </div>
          </div>

          <div
            className="dx-card"
            style={{
              padding: '18px 20px',
              borderRadius: '18px',
              background: 'var(--card-bg, rgba(255, 255, 255, 0.82))',
              backdropFilter: 'blur(20px)',
              border: '1px solid var(--card-border, rgba(255, 255, 255, 0.65))',
              boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--mu, #64748b)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Tiempo Asignación
              </span>
              <span style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(245, 158, 11, 0.12)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="timer" size={17} />
              </span>
            </div>
            <div style={{ font: "800 26px/1.1 'IBM Plex Mono', monospace", margin: '10px 0 4px', color: Number(esperaProm) > 8 ? '#dc2626' : 'var(--tx, #0f172a)' }}>
              {esperaProm} min
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--mu, #64748b)' }}>
              Tasa cancelación: <strong>{tasaCancel}%</strong>
            </div>
          </div>
        </div>

        {/* Gráfico por hora + Cola de Aprobación */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(320px, 1fr)', gap: 16, marginBottom: 18, alignItems: 'start' }}>
          <Card style={{ padding: '20px', borderRadius: '20px' }}>
            <CardTitle
              sub="Distribución de servicios durante el día en Buenaventura"
              right={
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--mu)' }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: '#16a34a' }} /> Entregados
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--mu)' }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: '#f59e0b' }} /> Cancelados
                  </span>
                </div>
              }
            >
              Volumen por Franja Horaria
            </CardTitle>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 180, paddingTop: 14 }}>
              {cols.map((c) => {
                const totalH = c.done + c.cancel;
                const pct = maxCol > 0 ? (totalH / maxCol) * 100 : 0;
                return (
                  <div key={c.h} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 2, height: '100%' }}>
                      {c.cancel > 0 && (
                        <div
                          title={`${c.cancel} cancelados a las ${c.label}`}
                          style={{
                            width: '100%',
                            height: `${(c.cancel / maxCol) * 100}%`,
                            background: '#f59e0b',
                            borderRadius: '4px 4px 0 0',
                          }}
                        />
                      )}
                      <div
                        title={`${c.done} servicios a las ${c.label}`}
                        style={{
                          width: '100%',
                          height: `${Math.max(4, (c.done / maxCol) * 100)}%`,
                          background: c.done > 0 ? 'linear-gradient(180deg, #22c55e 0%, #16a34a 100%)' : 'rgba(0,0,0,0.04)',
                          borderRadius: c.cancel > 0 ? '0 0 4px 4px' : '4px',
                          boxShadow: c.done > 0 ? '0 2px 6px rgba(22, 163, 74, 0.2)' : 'none',
                        }}
                      />
                    </div>
                    <span style={{ font: "700 9.5px 'IBM Plex Mono', monospace", color: 'var(--mu)' }}>{c.label}</span>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card style={{ padding: '20px', borderRadius: '20px' }}>
            <CardTitle sub="Servicios que requieren atención o asignación">Cola de Despacho Inmediato</CardTitle>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
              <QueueRow
                icon="pending_actions"
                tone="amber"
                label="Sin asignar en el Puerto"
                sub="Esperando asignación de conductor"
                count={sinAsignar.length}
                onClick={() => router.push('/pedidos')}
              />
              <QueueRow
                icon="schedule"
                tone="red"
                label="Demorados (> 8 min)"
                sub="Riesgo de retraso para el cliente"
                count={demorados.length}
                onClick={() => router.push('/pedidos')}
              />
              <QueueRow
                icon="bolt"
                tone="navy"
                label="Domix Turbo en curso"
                sub="Promesa express menor a 20 min"
                count={turboActivos.length}
                onClick={() => router.push('/turbo')}
              />
              <QueueRow
                icon="account_balance"
                tone="purple"
                label="Conductores por verificar"
                sub="Documentos o cuenta bancaria pendiente"
                count={sinCuenta.length}
                onClick={() => router.push('/repartidores')}
              />
            </div>
          </Card>
        </div>

        {/* Flota en el Mapa & Motor de Despacho */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(320px, 1fr)', gap: 16, marginBottom: 18 }}>
          <Card padding={0} style={{ overflow: 'hidden', borderRadius: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px 14px' }}>
              <div>
                <div style={{ font: '800 15px Manrope, sans-serif' }}>Flota en Vivo · Buenaventura</div>
                <span style={{ fontSize: 11.5, color: 'var(--mu)' }}>
                  Cartografía Retina · CartoDB Voyager · Isla Cascajal & Continente
                </span>
              </div>
              <Button variant="ghost" onClick={() => router.push('/mapa')} style={{ height: 30, padding: '0 10px', fontSize: 12 }}>
                Pantalla Completa
              </Button>
            </div>
            <MapView
              height={290}
              center={centro ? { lat: centro.center_lat, lon: centro.center_lon } : undefined}
              couriers={flota}
              radiusKm={centro?.coverage_radius_km || 8}
              style={{ borderRadius: 0, border: 'none', borderTop: '1px solid var(--bd2)' }}
            />
          </Card>

          <Card style={{ padding: '20px', borderRadius: '20px' }}>
            <CardTitle sub="Reglas de cobro y despacho en Buenaventura">Motor de Tarifas Local</CardTitle>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 14, background: 'rgba(2, 132, 199, 0.08)', border: '1px solid rgba(2, 132, 199, 0.2)', margin: '10px 0 14px' }}>
              <span style={{ width: 34, height: 34, borderRadius: 10, background: '#0284c7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                <Icon name="trending_up" size={18} fill />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', font: '700 13px Manrope, sans-serif' }}>Tarifa Dinámica</span>
                <span style={{ display: 'block', fontSize: 11, color: 'var(--mu)' }}>
                  {effectiveRules.autoSurge ? `Automática · Sugerido ${suggestedSurge.toFixed(1)}×` : 'Fijada manual'}
                </span>
              </div>
              <span style={{ font: "800 18px 'IBM Plex Mono', monospace", color: '#0284c7' }}>
                {effectiveRules.surge.toFixed(1)}×
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5 }}>
              {[
                { l: 'Carrera base', v: money(effectiveRules.baseFare), h: `primeros ${effectiveRules.baseKm} km` },
                { l: 'Kilómetro adicional', v: money(effectiveRules.perKm), h: 'distancia extra' },
                { l: 'Recargo Turbo', v: money(effectiveRules.turboFee), h: 'prioridad inmediata' },
                { l: 'Reparto Conductor', v: `${effectiveRules.courierSharePct || 70}%`, h: 'de cada viaje' },
              ].map((row) => (
                <div key={row.l} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--bd2)' }}>
                  <div>
                    <span style={{ fontWeight: 600 }}>{row.l}</span>
                    <span style={{ color: 'var(--mu)', marginLeft: 6, fontSize: 11 }}>({row.h})</span>
                  </div>
                  <strong style={{ font: "700 13px 'IBM Plex Mono', monospace" }}>{row.v}</strong>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 6, marginTop: 14, flexWrap: 'wrap' }}>
              {effectiveRules.rainActive && <Pill icon="rainy" tone="navy">Lluvia en el Puerto (+recargo)</Pill>}
              {effectiveRules.nightActive && <Pill icon="dark_mode" tone="amber">Horario Nocturno (+{effectiveRules.nightSurchargePct}%)</Pill>}
            </div>

            <Button variant="outline" onClick={() => router.push('/despacho')} style={{ width: '100%', marginTop: 14 }}>
              Configurar Tarifas
            </Button>
          </Card>
        </div>

        {/* Mezcla · Mejores Repartidores · Actividad Reciente */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
          <Card style={{ padding: '20px', borderRadius: '20px' }}>
            <CardTitle sub="Distribución por categoría">Servicios en el Puerto</CardTitle>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
              {mezcla.map((m) => (
                <MixBar key={m.key} label={m.label} value={m.count} total={totalMezcla} color={m.color} />
              ))}
              {totalMezcla === 0 && (
                <div style={{ fontSize: 12.5, color: 'var(--mu)', fontStyle: 'italic' }}>Aún no hay pedidos registrados hoy.</div>
              )}
            </div>
          </Card>

          <Card style={{ padding: '20px', borderRadius: '20px' }}>
            <CardTitle
              sub="Mayor volumen hoy"
              right={
                <Button variant="ghost" onClick={() => router.push('/repartidores')} style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}>
                  Ver Todos
                </Button>
              }
            >
              Conductores Destacados
            </CardTitle>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
              {ranking.length === 0 && (
                <div style={{ fontSize: 12.5, color: 'var(--mu)', fontStyle: 'italic' }}>Sin conductores activos hoy.</div>
              )}
              {ranking.map((c) => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', borderBottom: '1px solid var(--bd2)' }}>
                  <span
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: 'rgba(2, 132, 199, 0.1)',
                      color: '#0284c7',
                      font: '800 12px Manrope, sans-serif',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flex: 'none',
                    }}
                  >
                    {(c.first_name?.[0] || 'D').toUpperCase()}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', font: '700 12.5px Manrope, sans-serif', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.first_name} {c.last_name || ''}
                    </span>
                    <span style={{ font: "500 11px 'IBM Plex Mono', monospace", color: 'var(--mu)' }}>
                      {c.entregas} entregas · {money(c.gananciaConductor)} (70%)
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 12, fontWeight: 700, color: '#ca8a04' }}>
                    <Icon name="star" size={13} fill color="#ca8a04" />
                    <span>{Number(c.rating || 5.0).toFixed(1)}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card style={{ padding: '20px', borderRadius: '20px' }}>
            <CardTitle
              sub="Últimos movimientos en tiempo real"
              right={
                <Button variant="ghost" onClick={() => router.push('/pedidos')} style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}>
                  Ir a Pedidos
                </Button>
              }
            >
              Actividad Reciente
            </CardTitle>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
              {actividad.length === 0 && (
                <div style={{ fontSize: 12.5, color: 'var(--mu)', fontStyle: 'italic' }}>No hay actividad reciente.</div>
              )}
              {actividad.map((r) => {
                const st = STATUS_META[r.status] || STATUS_META.requested;
                const theme = SERVICE_THEMES[r.service_type] || SERVICE_THEMES.encomienda;
                return (
                  <div
                    key={r.id}
                    onClick={() => router.push(`/pedidos?ver=${r.id}`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 12,
                      background: 'var(--sf, rgba(0,0,0,0.02))',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        background: theme.bg,
                        color: theme.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flex: 'none',
                      }}
                    >
                      <Icon name={SERVICE_ICON[r.service_type] || 'inventory_2'} size={15} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ font: '700 12px Manrope, sans-serif' }}>
                          {theme.label}
                        </span>
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: st.fg, background: st.bg, padding: '1px 6px', borderRadius: 4 }}>
                          {st.label}
                        </span>
                      </div>
                      <span style={{ display: 'block', fontSize: 10.5, color: 'var(--mu)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.pickup_address?.split(',')[0] || 'Origen'} ➔ {r.dropoff_address?.split(',')[0] || 'Destino'} · {hace(r.created_at)}
                      </span>
                    </div>
                    <span style={{ font: "800 13px 'IBM Plex Mono', monospace", color: 'var(--tx, #0f172a)', flex: 'none' }}>
                      {money(r.price)}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
