'use client';

import { useCallback, useEffect, useState } from 'react';
import { Icon, Card, Button, Field, Spinner, Overline } from './ui';
import { useOps } from '../context/OpsProvider';
import {
  walletResumen, listarRecargas, resolverRecarga, ajustarWallet, guardarWalletConfig,
  taxiPilotoConfig, guardarTaxiPiloto, money, haceCuanto,
} from '../lib/pagos';

/* Wallet prepago de los conductores de taxi y placa blanca: apagar/encender, aprobar recargas,
   ver saldos, conductores en riesgo y ajustes manuales. Los saldos los calcula la base. */

function Aviso({ tono, children }) {
  const c = tono === 'red' ? ['var(--redS)', 'var(--red)'] : ['var(--greenS)', 'var(--green)'];
  return <div role="status" style={{ padding: '10px 13px', borderRadius: 12, background: c[0], color: c[1], font: '700 12.5px/1.4 Manrope,sans-serif', marginTop: 12 }}>{children}</div>;
}

export default function WalletAdmin() {
  const { allCouriers } = useOps();
  const [res, setRes] = useState(null);
  const [recargas, setRecargas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [msg, setMsg] = useState(null);
  const [minimo, setMinimo] = useState('');
  const [aj, setAj] = useState({ id: '', monto: '', motivo: '' });
  const [piloto, setPiloto] = useState({ activo: false, monto: 20000, viajes: 150 });

  const cargar = useCallback(async () => {
    const [r, p, tp] = await Promise.all([walletResumen(), listarRecargas('pendiente'), taxiPilotoConfig()]);
    if (r.data) { setRes(r.data); setMinimo((m) => m || String(r.data.minimo)); }
    else setMsg({ tono: 'red', t: 'No pudimos cargar la wallet. ¿Ya se aplicó la migración 39?' });
    setRecargas(p.data || []);
    if (tp.data) setPiloto(tp.data);
    setCargando(false);
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const resolver = async (r, aprobar) => {
    const { data, error } = await resolverRecarga(r.id, aprobar, aprobar ? null : 'Comprobante no válido');
    if (error || !data?.ok) setMsg({ tono: 'red', t: 'No se pudo resolver la recarga.' });
    else setMsg({ tono: 'green', t: aprobar ? `Recarga de ${money(r.monto)} aprobada.` : 'Recarga rechazada.' });
    cargar();
  };

  const guardarCfg = async (modo) => {
    const { error } = await guardarWalletConfig(modo, res?.tipos || 'taxi,placa_blanca', minimo || res?.minimo || 960);
    setMsg(error ? { tono: 'red', t: 'No se pudo guardar.' } : { tono: 'green', t: modo === 'on' ? 'Wallet ENCENDIDA: se cobra comisión y se exige saldo.' : 'Wallet apagada.' });
    cargar();
  };

  const ajustar = async (e) => {
    e.preventDefault();
    const { data, error } = await ajustarWallet(aj.id, aj.monto, aj.motivo);
    if (error || !data?.ok) return setMsg({ tono: 'red', t: 'No se pudo registrar el ajuste (revisa conductor, monto y motivo).' });
    setMsg({ tono: 'green', t: `Ajuste registrado. Saldo: ${money(data.saldo)}` });
    setAj({ id: '', monto: '', motivo: '' });
    cargar();
  };

  if (cargando) return <Spinner />;
  const activo = res?.modo === 'on';
  const riesgo = (res?.conductores || []).filter((c) => c.en_riesgo);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {msg && <Aviso tono={msg.tono}>{msg.t}</Aviso>}

      <Card style={{ padding: 18 }}>
        <Overline>Estado de la wallet</Overline>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 10 }}>
          <span className="dsp" style={{ fontWeight: 800, fontSize: 18 }}>{activo ? 'Encendida' : 'Apagada'}</span>
          <span style={{ font: '500 12.5px Manrope,sans-serif', color: 'var(--mu)', flex: 1, minWidth: 200 }}>
            {activo
              ? `Se descuenta la comisión al recoger al pasajero (${res.tipos}) y sin saldo mínimo no se aceptan servicios.`
              : 'Nadie paga comisión por wallet ni se exige saldo. Los conductores no ven la tarjeta "Tu saldo".'}
          </span>
          <Button variant={activo ? 'outline' : undefined} icon={activo ? 'pause' : 'power_settings_new'} onClick={() => guardarCfg(activo ? 'off' : 'on')}>
            {activo ? 'Apagar' : 'Encender'}
          </Button>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginTop: 14, flexWrap: 'wrap' }}>
          <div style={{ width: 220 }}>
            <Field label="Saldo mínimo opcional ($ · 0 = no bloquea)" icon="paid" type="number" value={minimo} onChange={(e) => setMinimo(e.target.value)} />
          </div>
          <Button variant="outline" icon="save" onClick={() => guardarCfg(res?.modo || 'off')}>Guardar mínimo</Button>
        </div>
        <div style={{ font: '500 11.5px/1.5 Manrope,sans-serif', color: 'var(--mu)', marginTop: 10 }}>
          La recarga de conductores es opcional (si fijamos mínimo $0 no se bloquean viajes mientras liquidan cada 48h). Placa blanca opera al 90% conductor / 10% Domix.
        </div>
      </Card>

      <Card style={{ padding: 18 }}>
        <Overline>Plan Piloto Taxis (Bolsa de viajes · 2 meses)</Overline>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 10 }}>
          <span className="dsp" style={{ fontWeight: 800, fontSize: 17 }}>{piloto.activo ? 'Piloto ACTIVO' : 'Piloto inactivo'}</span>
          <span style={{ font: '500 12.5px Manrope,sans-serif', color: 'var(--mu)', flex: 1, minWidth: 220 }}>
            Al recargar {money(piloto.monto)}, el taxista recibe {piloto.viajes} viajes disponibles (competitivo frente a suscripciones de $40.000/mes).
          </span>
          <Button
            variant={piloto.activo ? 'outline' : undefined}
            icon={piloto.activo ? 'pause' : 'local_taxi'}
            onClick={async () => {
              const next = !piloto.activo;
              const { data, error } = await guardarTaxiPiloto(next, piloto.monto, piloto.viajes);
              if (error) return setMsg({ tono: 'red', t: error.message });
              if (data) setPiloto(data);
              setMsg({ tono: 'green', t: next ? 'Plan piloto de taxis activado.' : 'Plan piloto de taxis pausado.' });
            }}
          >
            {piloto.activo ? 'Desactivar piloto' : 'Activar piloto'}
          </Button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 10, marginTop: 14, alignItems: 'end' }}>
          <Field label="Valor recarga piloto ($)" icon="payments" type="number" value={piloto.monto} onChange={(e) => setPiloto((p) => ({ ...p, monto: e.target.value }))} />
          <Field label="Viajes incluidos (100–200)" icon="local_taxi" type="number" min="100" max="200" value={piloto.viajes} onChange={(e) => setPiloto((p) => ({ ...p, viajes: e.target.value }))} />
          <Button
            variant="outline" icon="save"
            onClick={async () => {
              const { data, error } = await guardarTaxiPiloto(piloto.activo, piloto.monto, piloto.viajes);
              if (error) return setMsg({ tono: 'red', t: error.message });
              if (data) setPiloto(data);
              setMsg({ tono: 'green', t: 'Configuración de piloto de taxis guardada.' });
            }}
          >
            Guardar piloto
          </Button>
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12 }}>
        {[['Saldos en wallets', res?.total_saldos], ['Recargado en total', res?.total_recargas], ['Comisiones cobradas', res?.total_comisiones]].map(([l, v]) => (
          <Card key={l} style={{ padding: 15 }}>
            <div className="dsp" style={{ fontWeight: 800, fontSize: 20 }}>{money(v || 0)}</div>
            <div style={{ font: '700 11px Manrope,sans-serif', color: 'var(--mu)', marginTop: 3 }}>{l}</div>
          </Card>
        ))}
      </div>

      {riesgo.length > 0 && (
        <Aviso tono="red">
          {riesgo.length} conductor{riesgo.length > 1 ? 'es' : ''} en línea con saldo por debajo del mínimo: {riesgo.map((c) => c.nombre).join(', ')}.
        </Aviso>
      )}

      <Card style={{ padding: 18 }}>
        <Overline>Recargas por aprobar ({recargas.length})</Overline>
        {recargas.length === 0 && <div style={{ font: '500 13px Manrope,sans-serif', color: 'var(--mu)', marginTop: 10 }}>No hay recargas pendientes.</div>}
        {recargas.map((r) => (
          <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: '1px solid var(--bd2)', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ font: '800 14px Manrope,sans-serif' }}>{r.nombre} · {money(r.monto)}</div>
              <div style={{ font: '500 12px Manrope,sans-serif', color: 'var(--mu)' }}>Comprobante {r.referencia} · {haceCuanto(r.created_at)} · saldo actual {money(r.saldo)}</div>
            </div>
            <Button variant="outline" icon="close" onClick={() => resolver(r, false)}>Rechazar</Button>
            <Button icon="check" onClick={() => resolver(r, true)}>Aprobar</Button>
          </div>
        ))}
      </Card>

      <Card style={{ padding: 18 }}>
        <Overline>Conductores con wallet</Overline>
        {(res?.conductores || []).length === 0 && <div style={{ font: '500 13px Manrope,sans-serif', color: 'var(--mu)', marginTop: 10 }}>Aún no hay movimientos.</div>}
        {(res?.conductores || []).map((c) => (
          <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '10px 0', borderTop: '1px solid var(--bd2)', font: '700 13px Manrope,sans-serif' }}>
            <span>{c.nombre} <span style={{ color: 'var(--mu)', fontWeight: 500 }}>{c.telefono}</span></span>
            <span className="num" style={{ color: c.saldo < (res?.minimo || 0) ? 'var(--red)' : 'inherit' }}>{money(c.saldo)}</span>
          </div>
        ))}
      </Card>

      <Card style={{ padding: 18 }}>
        <Overline>Ajuste manual de wallet</Overline>
        <form onSubmit={ajustar} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12, marginTop: 10 }}>
          <label>
            <span style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: 'var(--mu)', marginBottom: 6 }}>Conductor</span>
            <select required value={aj.id} onChange={(e) => setAj((a) => ({ ...a, id: e.target.value }))} style={{ width: '100%', height: 48, padding: '0 12px', borderRadius: 12, background: 'var(--sf)', font: '600 13.5px Manrope,sans-serif' }}>
              <option value="">Elegir…</option>
              {(allCouriers || []).map((c) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}
            </select>
          </label>
          <Field required label="Monto (+ abona, − descuenta)" icon="paid" type="number" value={aj.monto} onChange={(e) => setAj((a) => ({ ...a, monto: e.target.value }))} />
          <Field required label="Motivo" icon="edit_note" value={aj.motivo} onChange={(e) => setAj((a) => ({ ...a, motivo: e.target.value }))} />
          <div style={{ display: 'flex', alignItems: 'flex-end' }}><Button type="submit" icon="add_card">Registrar</Button></div>
        </form>
      </Card>
    </div>
  );
}
