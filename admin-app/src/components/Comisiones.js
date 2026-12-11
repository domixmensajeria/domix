'use client';

import { useCallback, useEffect, useState } from 'react';
import { Icon, Card, Button, Field, Select, Spinner, Overline } from './ui';
import { useOps } from '../context/OpsProvider';
import { SERVICE_LABELS } from '../lib/ops';
import {
  listarComisiones, guardarComision, quitarComision, ajustarSaldo, listarAjustes, money, haceCuanto,
} from '../lib/pagos';

/* Cuánto se queda el conductor de cada servicio, y abonos o descuentos manuales a su saldo.

   El porcentaje por defecto aplica a todo; un porcentaje por tipo de servicio lo sobreescribe
   (por ejemplo placa blanca 90%, taxi 80%, encomienda 70%). El resto lo calcula la base de datos:
   aquí no se toca ningún saldo a mano, solo se registra el ajuste con su motivo. */

function Aviso({ tono, children }) {
  const c = tono === 'red' ? ['var(--redS)', 'var(--red)'] : ['var(--greenS)', 'var(--green)'];
  return <div role="status" style={{ padding: '10px 13px', borderRadius: 12, background: c[0], color: c[1], font: '700 12.5px/1.4 Manrope,sans-serif', marginTop: 12 }}>{children}</div>;
}

export default function Comisiones() {
  const { couriers } = useOps();
  const [filas, setFilas] = useState([]);
  const [ajustes, setAjustes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [msg, setMsg] = useState(null);

  const [tipo, setTipo] = useState('*');
  const [pct, setPct] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [quien, setQuien] = useState('');
  const [monto, setMonto] = useState('');
  const [motivo, setMotivo] = useState('');
  const [signo, setSigno] = useState('abono');
  const [ajustando, setAjustando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    const [c, a] = await Promise.all([listarComisiones(), listarAjustes()]);
    setFilas(c.data);
    setAjustes(a);
    setCargando(false);
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const porDefecto = filas.find((f) => f.service_type === '*')?.courier_pct ?? 70;
  const hecho = (texto) => { setMsg({ tono: 'green', texto }); setTimeout(() => setMsg(null), 4000); };
  const falla = (texto) => setMsg({ tono: 'red', texto });

  const guardar = async () => {
    const n = Number(pct);
    if (!Number.isFinite(n) || n < 0 || n > 100) return falla('Escribe un porcentaje entre 0 y 100.');
    setGuardando(true);
    const { error } = await guardarComision(tipo, n);
    setGuardando(false);
    if (error) return falla(error.message || 'No se pudo guardar.');
    setPct('');
    hecho(`Listo: ${tipo === '*' ? 'por defecto' : SERVICE_LABELS[tipo] || tipo} queda en ${n}% para el conductor.`);
    cargar();
  };

  const quitar = async (t) => {
    const { error } = await quitarComision(t);
    if (error) return falla(error.message || 'No se pudo quitar.');
    hecho('Ese servicio vuelve al porcentaje por defecto.');
    cargar();
  };

  const ajustar = async () => {
    const n = Math.abs(Number(String(monto).replace(/[^\d.]/g, '')));
    if (!quien) return falla('Elige a quién se le ajusta el saldo.');
    if (!n) return falla('Escribe el monto.');
    if (!motivo.trim()) return falla('Escribe el motivo, queda en el historial.');
    setAjustando(true);
    const { error } = await ajustarSaldo(quien, signo === 'abono' ? n : -n, motivo.trim());
    setAjustando(false);
    if (error) return falla(error.message || 'No se pudo registrar.');
    setMonto(''); setMotivo('');
    hecho(`${signo === 'abono' ? 'Abono' : 'Descuento'} de ${money(n)} registrado. Ya cuenta en su disponible.`);
    cargar();
  };

  if (cargando) return <Spinner />;

  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 760 }}>
      {msg && <Aviso tono={msg.tono}>{msg.texto}</Aviso>}

      <Card padding={20}>
        <Overline>Porcentaje para el conductor</Overline>
        <div style={{ font: '500 12.5px/1.5 Manrope,sans-serif', color: 'var(--mu)', margin: '6px 0 14px' }}>
          Hoy el conductor se queda con <b>{porDefecto}%</b> de cada servicio y Domix con {100 - porDefecto}%.
          Puedes poner un porcentaje distinto para un tipo de servicio.
        </div>

        <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
          {filas.map((f) => (
            <div key={f.service_type} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', borderRadius: 13, background: 'var(--sf)' }}>
              <span style={{ flex: 1, font: '700 13.5px Manrope,sans-serif' }}>
                {f.service_type === '*' ? 'Por defecto (todos los servicios)' : SERVICE_LABELS[f.service_type] || f.service_type}
              </span>
              <span className="num" style={{ font: '800 15px "IBM Plex Mono",monospace' }}>{Number(f.courier_pct)}%</span>
              <span style={{ font: '500 11.5px Manrope,sans-serif', color: 'var(--mu)', minWidth: 64 }}>Domix {100 - Number(f.courier_pct)}%</span>
              {f.service_type !== '*' && (
                <button aria-label="Quitar porcentaje" onClick={() => quitar(f.service_type)} style={{ width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="close" size={17} color="var(--mu)" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr) auto', gap: 10, alignItems: 'end' }}>
          <Select label="Servicio" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="*">Por defecto (todos)</option>
            {Object.entries(SERVICE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
          <Field label="Conductor se queda (%)" icon="percent" type="number" value={pct} onChange={(e) => setPct(e.target.value)} placeholder="70" />
          <Button icon="save" onClick={guardar} disabled={guardando} style={{ height: 46 }}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
        </div>
        <div style={{ font: '500 11.5px/1.5 Manrope,sans-serif', color: 'var(--mu)', marginTop: 10 }}>
          Se aplica al saldo de todos los conductores, incluidos los servicios ya entregados.
        </div>
      </Card>

      <Card padding={20}>
        <Overline>Abonar o descontar saldo</Overline>
        <div style={{ font: '500 12.5px/1.5 Manrope,sans-serif', color: 'var(--mu)', margin: '6px 0 14px' }}>
          Para bonos, correcciones o dar un saldo inicial. El abono suma a su “disponible para retirar”;
          cuando el conductor lo retira y tú lo consignas, pasa a “Retirado”.
        </div>
        <div style={{ display: 'grid', gap: 10 }}>
          <Select label="Conductor" value={quien} onChange={(e) => setQuien(e.target.value)}>
            <option value="">Elige un conductor…</option>
            {(couriers || []).map((c) => <option key={c.id} value={c.id}>{`${c.first_name || ''} ${c.last_name || ''}`.trim() || c.id}</option>)}
          </Select>
          <div style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr)', gap: 10, alignItems: 'end' }}>
            <div style={{ display: 'flex', padding: 4, borderRadius: 12, background: 'var(--sf)', height: 46 }}>
              {[['abono', 'Abono'], ['descuento', 'Descuento']].map(([id, txt]) => (
                <button key={id} onClick={() => setSigno(id)} style={{ padding: '0 14px', borderRadius: 9, font: '800 12.5px Manrope,sans-serif', background: signo === id ? 'var(--bg)' : 'transparent', color: signo === id ? 'var(--tx)' : 'var(--mu)' }}>{txt}</button>
              ))}
            </div>
            <Field label="Monto" icon="payments" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="20000" />
          </div>
          <Field label="Motivo" icon="edit_note" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Bono por turno nocturno" />
          <Button icon="add_card" onClick={ajustar} disabled={ajustando}>{ajustando ? 'Registrando…' : signo === 'abono' ? 'Registrar abono' : 'Registrar descuento'}</Button>
        </div>

        {ajustes.length > 0 && (
          <div style={{ marginTop: 18, display: 'grid', gap: 6 }}>
            <div style={{ font: '800 11px Manrope,sans-serif', letterSpacing: '.08em', color: 'var(--mu)' }}>ÚLTIMOS AJUSTES</div>
            {ajustes.slice(0, 12).map((a) => (
              <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderTop: '1px solid var(--bd2)' }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', font: '700 13px Manrope,sans-serif' }}>{a.nombre}</span>
                  <span style={{ display: 'block', font: '500 11.5px Manrope,sans-serif', color: 'var(--mu)' }}>{a.motivo} · {haceCuanto(a.created_at)}</span>
                </span>
                <span className="num" style={{ font: '800 13.5px "IBM Plex Mono",monospace', color: Number(a.monto) > 0 ? 'var(--green)' : 'var(--red)' }}>
                  {Number(a.monto) > 0 ? '+' : '−'}{money(Math.abs(a.monto))}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
