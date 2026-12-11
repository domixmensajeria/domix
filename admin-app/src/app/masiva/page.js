'use client';

import { useCallback, useEffect, useState } from 'react';
import TopBar from '../../components/TopBar';
import GuiaSeccion from '../../components/GuiaSeccion';
import { Icon, Card, Button, Chip, Spinner, EmptyState } from '../../components/ui';
import { supabase } from '../../lib/supabaseClient';
import { useOps } from '../../context/OpsProvider';

const money = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CO')}`;

const ESTADOS = {
  programada: { label: 'Programada', tone: 'var(--tertiary-container)', fg: 'var(--on-tertiary-container)' },
  confirmada: { label: 'Confirmada', tone: 'var(--primary-container)', fg: 'var(--on-primary-container)' },
  en_ruta: { label: 'En ruta', tone: 'var(--secondary-container)', fg: 'var(--on-secondary-container)' },
  completada: { label: 'Completada', tone: 'var(--secondary-container)', fg: 'var(--on-secondary-container)' },
  cancelada: { label: 'Cancelada', tone: 'var(--error-container)', fg: 'var(--on-error-container)' },
};

const SIGUIENTE = {
  programada: { next: 'confirmada', label: 'Confirmar lote' },
  confirmada: { next: 'en_ruta', label: 'Despachar ruta' },
  en_ruta: { next: 'completada', label: 'Marcar completado' },
};

export default function MasivaAdminPage() {
  const { isDemo } = useOps();
  const [tab, setTab] = useState('lotes');
  const [lotes, setLotes] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState('activos');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);

  const cargar = useCallback(async () => {
    if (isDemo) { setLoading(false); return; }
    setLoading(true);
    const [r1, r2] = await Promise.all([
      supabase.from('entregas_masivas').select('*').order('fecha_programada', { ascending: true }).order('created_at', { ascending: false }).limit(100),
      supabase.from('cuentas_empresa').select('*').order('created_at', { ascending: false }).limit(100),
    ]);
    if (Array.isArray(r1.data)) setLotes(r1.data);
    if (Array.isArray(r2.data)) setEmpresas(r2.data);
    setLoading(false);
  }, [isDemo]);

  useEffect(() => { cargar(); }, [cargar]);

  const avanzar = async (lote, estado) => {
    setBusyId(lote.id);
    await supabase.rpc('panel_actualizar_entrega_masiva', { p_id: lote.id, p_estado: estado });
    setBusyId(null);
    cargar();
  };

  const q = query.trim().toLowerCase();
  const lotesVisibles = lotes.filter((l) => {
    const okEstado = filtro === 'activos' ? !['completada', 'cancelada'].includes(l.estado)
      : filtro === 'completadas' ? l.estado === 'completada'
      : true;
    if (!okEstado) return false;
    if (!q) return true;
    return [l.codigo, l.nombre_comercio, l.contacto_nombre, l.telefono, l.direccion_recogida]
      .some((v) => String(v || '').toLowerCase().includes(q));
  });

  const hoy = new Date().toISOString().slice(0, 10);
  const unidadesHoy = lotes.filter((l) => l.fecha_programada === hoy && l.estado !== 'cancelada').reduce((s, l) => s + Number(l.cantidad_unidades || 0), 0);
  const programadas = lotes.filter((l) => l.estado === 'programada').length;

  return (
    <>
      <TopBar title="Entrega masiva B2B" subtitle="Lotes programados de comercios y tiendas virtuales (hoy y mañana)" onSearch={setQuery} searchPlaceholder="Buscar código MAS-, comercio o celular…" />

      <div className="dx-content sb" style={{ animation: 'trFade .3s ease' }}>
        <GuiaSeccion
          id="masiva"
          tono="green"
          titulo="Recolección por lotes para comercios"
          frase="Las tiendas programan lotes diarios o para mañana. Coordina la recogida masiva y el reparto por barrios."
          puntos={[
            { i: 'local_shipping', t: 'Agenda', s: 'Hoy o mañana en franjas' },
            { i: 'storefront', t: 'Comercios', s: 'Cuentas empresariales automáticas' },
            { i: 'route', t: 'Trazabilidad', s: 'Estados de lote en vivo' },
          ]}
        />

        {/* KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14, marginTop: 14 }}>
          {[
            { l: 'Por confirmar', v: programadas, i: 'schedule', c: 'var(--tertiary-container)' },
            { l: 'Paquetes de hoy', v: unidadesHoy, i: 'inventory_2', c: 'var(--secondary-container)' },
            { l: 'Lotes totales', v: lotes.length, i: 'local_shipping', c: 'var(--primary-container)' },
            { l: 'Comercios aliados', v: empresas.length, i: 'storefront', c: 'var(--surface-container-high)' },
          ].map((k) => (
            <Card key={k.l} style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--on-surface-variant)' }}>{k.l}</span>
                <span style={{ width: 32, height: 32, borderRadius: 10, background: k.c, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={k.i} size={18} />
                </span>
              </div>
              <div className="num" style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{k.v}</div>
            </Card>
          ))}
        </div>

        {/* Pestañas */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 18 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant={tab === 'lotes' ? 'primary' : 'ghost'} icon="local_shipping" onClick={() => setTab('lotes')}>
              Lotes programados ({lotes.length})
            </Button>
            <Button variant={tab === 'empresas' ? 'primary' : 'ghost'} icon="storefront" onClick={() => setTab('empresas')}>
              Empresas aliadas ({empresas.length})
            </Button>
          </div>
          {tab === 'lotes' && (
            <div style={{ display: 'flex', gap: 6 }}>
              {[['activos', 'Activos'], ['completadas', 'Completados'], ['todos', 'Todos']].map(([id, lbl]) => (
                <Button key={id} variant={filtro === id ? 'primary' : 'ghost'} onClick={() => setFiltro(id)}>
                  {lbl}
                </Button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner size={28} /></div>
        ) : tab === 'lotes' ? (
          lotesVisibles.length === 0 ? (
            <Card style={{ padding: 24, marginTop: 14 }}>
              <EmptyState icon="local_shipping" title="Sin lotes en esta vista" body="Los comercios pueden programar envíos masivos desde cliente-app (/masiva)." />
            </Card>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 14, marginTop: 14 }}>
              {lotesVisibles.map((l) => {
                const st = ESTADOS[l.estado] || ESTADOS.programada;
                const sig = SIGUIENTE[l.estado];
                const destinos = Array.isArray(l.destinos) ? l.destinos : [];
                const waUrl = `https://wa.me/57${String(l.telefono || '').replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hola ${l.contacto_nombre}, te escribe Domix sobre tu entrega masiva ${l.codigo} (${l.cantidad_unidades} envíos).`)}`;
                return (
                  <Card key={l.id} style={{ padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="num" style={{ fontSize: 13.5, fontWeight: 800, padding: '3px 9px', borderRadius: 8, background: 'var(--sf)' }}>{l.codigo}</span>
                      <Chip bg={st.tone} color={st.fg}>{st.label}</Chip>
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800, marginTop: 8 }}>{l.nombre_comercio}</div>
                    <div style={{ fontSize: 12, color: 'var(--mu)' }}>
                      {l.contacto_nombre} · {l.telefono}
                    </div>

                    {/* Línea de progreso visual */}
                    {l.estado !== 'cancelada' && (
                      <div style={{ display: 'flex', gap: 4, marginTop: 10 }}>
                        {['programada', 'confirmada', 'en_ruta', 'completada'].map((paso, idx) => {
                          const orden = ['programada', 'confirmada', 'en_ruta', 'completada'];
                          const activo = orden.indexOf(l.estado) >= idx;
                          return <span key={paso} style={{ flex: 1, height: 4, borderRadius: 99, background: activo ? 'var(--green)' : 'var(--sf2)' }} />;
                        })}
                      </div>
                    )}

                    <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 12, background: 'var(--sf)', border: '1px solid var(--bd2)', fontSize: 12.5, display: 'grid', gap: 3 }}>
                      <div><b>Fecha:</b> {l.fecha_programada} · Franja: <b>{l.franja_horaria}</b></div>
                      <div><b>Recogida:</b> {l.direccion_recogida}</div>
                      <div><b>Carga:</b> {l.cantidad_unidades} unidades · {l.descripcion_carga}</div>
                      <div><b>Estimado:</b> <span className="num" style={{ fontWeight: 800 }}>{money(l.total_estimado)}</span> ({money(l.precio_unitario_estimado)}/u)</div>
                    </div>

                    {destinos.length > 0 && (
                      <div style={{ marginTop: 10, fontSize: 11.5, color: 'var(--on-surface-variant)' }}>
                        <b>Destinos ({destinos.length}):</b> {destinos.slice(0, 4).join(' · ')}{destinos.length > 4 ? ` (+${destinos.length - 4})` : ''}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                      {sig && (
                        <Button variant="primary" disabled={busyId === l.id} onClick={() => avanzar(l, sig.next)}>
                          {sig.label}
                        </Button>
                      )}
                      {l.estado === 'programada' && (
                        <Button variant="ghost" disabled={busyId === l.id} onClick={() => avanzar(l, 'cancelada')}>
                          Cancelar
                        </Button>
                      )}
                      <a href={waUrl} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                        <Button variant="ghost" icon="chat">WhatsApp</Button>
                      </a>
                    </div>
                  </Card>
                );
              })}
            </div>
          )
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14, marginTop: 14 }}>
            {empresas.map((em) => (
              <Card key={em.id} style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 15, fontWeight: 800 }}>{em.nombre_comercio}</span>
                  <Chip>{em.is_active ? 'Activa' : 'Pausada'}</Chip>
                </div>
                <div style={{ fontSize: 12, color: 'var(--on-surface-variant)', marginTop: 4 }}>
                  {em.contacto_nombre} · {em.telefono} {em.nit_o_doc ? `· NIT ${em.nit_o_doc}` : ''}
                </div>
                <div style={{ fontSize: 12, marginTop: 8 }}>{em.direccion_recogida}</div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
