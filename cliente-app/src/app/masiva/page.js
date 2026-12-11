'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon, Button, Field, Pill, TopBack, EmptyState, Spinner } from '../../components/ui';
import AddressField from '../../components/AddressField';
import CampoTelefono, { telefonoValido } from '../../components/CampoTelefono';
import { useClientSession } from '../../context/ClientSessionProvider';
import { supabase } from '../../lib/supabaseClient';

const money = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CO')}`;

const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const mananaISO = () => {
  const d = new Date(Date.now() + 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const FRANJAS = [
  { id: 'manana', label: 'Mañana', hora: '8:00 a. m. – 12:00 m.' },
  { id: 'tarde', label: 'Tarde', hora: '2:00 p. m. – 6:00 p. m.' },
  { id: 'todo_el_dia', label: 'Flexible', hora: 'Durante el día' },
];

const ESTADOS = {
  programada: { label: 'Programada', tone: 'amber' },
  confirmada: { label: 'Confirmada', tone: 'navy' },
  en_ruta: { label: 'En ruta', tone: 'green' },
  completada: { label: 'Completada', tone: 'green' },
  cancelada: { label: 'Cancelada', tone: 'red' },
};

function tarifaPorVolumen(unidades) {
  const n = Number(unidades) || 1;
  if (n >= 20) return 4000;
  if (n >= 10) return 4500;
  if (n >= 5) return 5000;
  return 6000;
}

/* Programación de entregas masivas (comercios, tiendas virtuales y empresas).
   El cliente programa su lote para hoy o mañana y recibe tarifa escalonada. */
export default function EntregaMasivaPage() {
  const router = useRouter();
  const { client } = useClientSession();

  const [comercio, setComercio] = useState('');
  const [nit, setNit] = useState('');
  const [contacto, setContacto] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [recogida, setRecogida] = useState('');
  const [fecha, setFecha] = useState(hoyISO());
  const [franja, setFranja] = useState('manana');
  const [unidades, setUnidades] = useState('5');
  const [descripcion, setDescripcion] = useState('');
  const [destinosTxt, setDestinosTxt] = useState('');
  const [pago, setPago] = useState('cash');

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [creado, setCreado] = useState(null);
  const [misLotes, setMisLotes] = useState([]);
  const [cargandoLotes, setCargandoLotes] = useState(false);

  useEffect(() => {
    if (client?.name && !contacto) setContacto(client.name);
    if (client?.phone && !telefono) setTelefono(client.phone);
    if (client?.email && !correo) setCorreo(client.email);
  }, [client?.name, client?.phone, client?.email, contacto, telefono, correo]);

  const cargarMisLotes = useCallback(async (tel) => {
    const dig = String(tel || '').replace(/\D/g, '');
    if (dig.length < 7) return;
    setCargandoLotes(true);
    const { data } = await supabase.rpc('mis_entregas_masivas', { p_telefono: dig });
    setCargandoLotes(false);
    if (Array.isArray(data)) setMisLotes(data);
  }, []);

  useEffect(() => {
    if (client?.phone) cargarMisLotes(client.phone);
  }, [client?.phone, cargarMisLotes]);

  const cant = Math.max(1, Math.min(500, parseInt(unidades || '1', 10) || 1));
  const unitEst = tarifaPorVolumen(cant);
  const totalEst = unitEst * cant;
  const destinosLista = useMemo(
    () => destinosTxt.split(/\n|;/).map((s) => s.trim()).filter(Boolean),
    [destinosTxt],
  );

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    if (!comercio.trim()) return setError('Escribe el nombre de tu tienda o empresa.');
    if (!telefonoValido(telefono)) return setError('Ingresa un número de WhatsApp válido.');
    if (!recogida.trim()) return setError('Indica dónde recogemos el lote.');
    if (!descripcion.trim()) return setError('Describe qué productos enviaremos.');

    setEnviando(true);
    const { data, error: rpcErr } = await supabase.rpc('crear_entrega_masiva', {
      p: {
        nombre_comercio: comercio.trim(),
        nit_o_doc: nit.trim() || null,
        contacto_nombre: contacto.trim() || comercio.trim(),
        telefono,
        correo: correo.trim() || null,
        direccion_recogida: recogida.trim(),
        fecha_programada: fecha,
        franja_horaria: franja,
        cantidad_unidades: cant,
        descripcion_carga: descripcion.trim(),
        destinos: destinosLista,
        payment_method: pago,
      },
    });
    setEnviando(false);

    if (rpcErr || data?.ok === false) {
      return setError(data?.error || rpcErr?.message || 'No pudimos programar la entrega masiva.');
    }

    setCreado(data);
    cargarMisLotes(telefono);
  };

  const resetForm = () => {
    setCreado(null);
    setDescripcion('');
    setDestinosTxt('');
  };

  return (
    <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }}>
      <TopBack title="Entrega masiva B2B" onBack={() => router.back()} right={<Pill tone="green" icon="local_shipping">Comercios</Pill>} />

      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Encabezado promocional con escala activa */}
        <div style={{ position: 'relative', overflow: 'hidden', padding: 20, borderRadius: 22, background: 'linear-gradient(145deg,#0d1321 0%,#152238 62%,#0f3b2e 100%)', color: '#fff', boxShadow: '0 16px 34px rgba(10,18,32,.18)' }}>
          <div aria-hidden style={{ position: 'absolute', right: -40, top: -50, width: 160, height: 160, borderRadius: '50%', background: 'radial-gradient(circle, rgba(95,191,69,.28), transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', font: '800 10.5px Manrope,sans-serif', letterSpacing: '.1em', opacity: 0.78 }}>TARIFA POR VOLUMEN B2B</div>
          <div style={{ position: 'relative', font: '800 20px/1.2 Manrope,sans-serif', letterSpacing: '-.03em', marginTop: 6 }}>
            Programa todos los envíos de tu negocio hoy o mañana
          </div>
          <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 14 }}>
            {[
              { min: 5, max: 9, r: '5–9 envíos', p: '$5.000/u' },
              { min: 10, max: 19, r: '10–19 envíos', p: '$4.500/u' },
              { min: 20, max: 9999, r: '20+ envíos', p: '$4.000/u' },
            ].map((tier) => {
              const activa = cant >= tier.min && cant <= tier.max;
              return (
                <div
                  key={tier.r}
                  style={{
                    padding: '8px 10px', borderRadius: 12,
                    background: activa ? 'rgba(95,191,69,.22)' : 'rgba(255,255,255,.09)',
                    border: activa ? '1.5px solid #5FBF45' : '1px solid rgba(255,255,255,.12)',
                  }}
                >
                  <div style={{ font: '700 10.5px Manrope,sans-serif', opacity: 0.85 }}>{tier.r}</div>
                  <div className="num" style={{ font: '800 13.5px Manrope,sans-serif', color: activa ? '#86efac' : '#fff', marginTop: 2 }}>{tier.p}</div>
                </div>
              );
            })}
          </div>
        </div>

        {creado ? (
          <div style={{ padding: 20, borderRadius: 20, background: 'var(--sf)', border: '1.5px solid var(--green)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Icon name="check_circle" size={28} fill color="var(--green)" />
              <div>
                <div style={{ font: '800 17px Manrope,sans-serif' }}>Lote programado: {creado.codigo}</div>
                <div style={{ font: '600 13px Manrope,sans-serif', color: 'var(--mu)' }}>
                  Nuestro equipo de coordinación validará la ruta contigo por WhatsApp.
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, padding: '12px 14px', borderRadius: 14, background: 'var(--bg)' }}>
              <div>
                <div style={{ font: '700 11px Manrope,sans-serif', color: 'var(--mu)' }}>Tarifa por unidad</div>
                <div className="num" style={{ font: '800 16px Manrope,sans-serif' }}>{money(creado.precio_unitario)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ font: '700 11px Manrope,sans-serif', color: 'var(--mu)' }}>Total estimado ({cant} envíos)</div>
                <div className="num" style={{ font: '800 18px Manrope,sans-serif', color: 'var(--green)' }}>{money(creado.total_estimado)}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <Button variant="solid" onClick={resetForm}>Programar otro lote</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={enviar} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Field label="Nombre del comercio o tienda *" icon="storefront" value={comercio} onChange={(e) => setComercio(e.target.value)} placeholder="Ej: Variedades Buenaventura" />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="NIT / Cédula" icon="badge" value={nit} onChange={(e) => setNit(e.target.value)} placeholder="Opcional" />
              <Field label="Tu nombre *" icon="person" value={contacto} onChange={(e) => setContacto(e.target.value)} placeholder="Quién entrega" />
            </div>

            <CampoTelefono label="Celular / WhatsApp *" value={telefono} onChange={setTelefono} />
            <Field label="Correo electrónico (opcional)" icon="mail" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="facturacion@tutienda.com" />

            <div>
              <span style={{ display: 'block', font: '700 12px Manrope,sans-serif', color: 'var(--mu)', marginBottom: 7 }}>
                Dirección de recogida del lote *
              </span>
              <AddressField value={recogida} onChange={setRecogida} placeholder="Dirección o barrio en Buenaventura" />
            </div>

            {/* Fecha de recolección: Hoy o Mañana */}
            <div>
              <span style={{ display: 'block', font: '700 12px Manrope,sans-serif', color: 'var(--mu)', marginBottom: 7 }}>
                ¿Cuándo recogemos el lote?
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {[
                  { id: hoyISO(), label: 'Hoy', sub: 'Recogida en el día' },
                  { id: mananaISO(), label: 'Mañana', sub: 'Agenda anticipada' },
                ].map((opt) => {
                  const sel = fecha === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFecha(opt.id)}
                      style={{
                        padding: '12px 14px', borderRadius: 14, textAlign: 'left',
                        background: sel ? 'var(--inv)' : 'var(--sf)',
                        color: sel ? 'var(--invtx)' : 'var(--tx)',
                        border: sel ? 'none' : '1px solid var(--bd)',
                      }}
                    >
                      <div style={{ font: '800 14px Manrope,sans-serif' }}>{opt.label}</div>
                      <div style={{ font: '500 11.5px Manrope,sans-serif', opacity: 0.75 }}>{opt.sub}</div>
                    </button>
                  );
                })}
              </div>
              <input
                type="date"
                value={fecha}
                min={hoyISO()}
                onChange={(e) => setFecha(e.target.value)}
                style={{ width: '100%', height: 42, marginTop: 8, padding: '0 14px', borderRadius: 12, background: 'var(--sf)', font: '600 13.5px Manrope,sans-serif' }}
              />
            </div>

            {/* Franja horaria */}
            <div>
              <span style={{ display: 'block', font: '700 12px Manrope,sans-serif', color: 'var(--mu)', marginBottom: 7 }}>
                Franja horaria preferida
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {FRANJAS.map((f) => {
                  const sel = franja === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFranja(f.id)}
                      style={{
                        padding: '10px 8px', borderRadius: 13, textAlign: 'center',
                        background: sel ? 'var(--green)' : 'var(--sf)',
                        color: sel ? '#fff' : 'var(--tx)',
                      }}
                    >
                      <div style={{ font: '800 12.5px Manrope,sans-serif' }}>{f.label}</div>
                      <div style={{ font: '500 10px Manrope,sans-serif', opacity: 0.85, marginTop: 2 }}>{f.hora}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 10 }}>
              <Field label="Cantidad *" icon="inventory_2" type="number" min="1" max="500" value={unidades} onChange={(e) => setUnidades(e.target.value)} />
              <Field label="¿Qué enviamos? *" icon="description" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej: Bolsas de ropa, pedidos catálogo" />
            </div>

            <Field
              label={`Lista de barrios o direcciones destino (${destinosLista.length} detectados)`}
              icon="route"
              rows={3}
              value={destinosTxt}
              onChange={(e) => setDestinosTxt(e.target.value)}
              placeholder={'Escribe un destino por línea (opcional si ya tienes la planilla):\nCentro Cra 3 #2-10\nPueblo Nuevo\nEl Jorge'}
            />

            {/* Forma de pago */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { id: 'cash', label: 'Efectivo / Transferencia', icon: 'payments' },
                { id: 'credito_empresa', label: 'Cuenta empresarial', icon: 'receipt_long' },
              ].map((m) => {
                const sel = pago === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPago(m.id)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                      height: 44, borderRadius: 13,
                      background: sel ? 'var(--greenS)' : 'var(--sf)',
                      color: sel ? 'var(--green)' : 'var(--tx)',
                      border: sel ? '1.5px solid var(--green)' : 'none',
                      font: '700 12.5px Manrope,sans-serif',
                    }}
                  >
                    <Icon name={m.icon} size={17} />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {/* Estimación en vivo */}
            <div style={{ padding: '14px 16px', borderRadius: 16, background: 'var(--sf)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ font: '700 12px Manrope,sans-serif', color: 'var(--mu)' }}>Cotización estimada ({cant} envíos)</div>
                <div style={{ font: '600 12px Manrope,sans-serif', color: 'var(--green)' }}>{money(unitEst)} por unidad</div>
              </div>
              <div className="num" style={{ font: '800 22px Manrope,sans-serif' }}>{money(totalEst)}</div>
            </div>

            {error && (
              <div style={{ padding: '11px 14px', borderRadius: 12, background: 'var(--redS)', color: 'var(--red)', font: '700 13px Manrope,sans-serif' }}>
                {error}
              </div>
            )}

            <Button type="submit" variant="green" icon="event_available" disabled={enviando}>
              {enviando ? 'Programando lote…' : `Programar ${cant} envíos`}
            </Button>
          </form>
        )}

        {/* Historial del comercio */}
        <div style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ font: '800 16px Manrope,sans-serif' }}>Mis lotes programados</span>
            {cargandoLotes && <Spinner size={18} />}
          </div>
          {misLotes.length === 0 ? (
            <EmptyState
              icon="inventory"
              title="Sin lotes todavía"
              body="Cuando programes entregas masivas con tu número, aparecerán aquí para seguimiento."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {misLotes.map((l) => {
                const st = ESTADOS[l.estado] || ESTADOS.programada;
                return (
                  <div key={l.id} style={{ padding: 14, borderRadius: 16, background: 'var(--sf)', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <span className="num" style={{ font: '800 13px Manrope,sans-serif' }}>{l.codigo}</span>
                        <Pill tone={st.tone}>{st.label}</Pill>
                      </div>
                      <div style={{ font: '700 13.5px Manrope,sans-serif', marginTop: 4 }}>{l.cantidad_unidades} envíos · {l.fecha_programada}</div>
                      <div style={{ font: '500 12px Manrope,sans-serif', color: 'var(--mu)' }}>{l.direccion_recogida}</div>
                    </div>
                    <div style={{ textAlign: 'right', flex: 'none' }}>
                      <div className="num" style={{ font: '800 15px Manrope,sans-serif', color: 'var(--green)' }}>{money(l.total_estimado)}</div>
                      <div style={{ font: '600 11px Manrope,sans-serif', color: 'var(--mu)' }}>{money(l.precio_unitario_estimado)}/u</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
