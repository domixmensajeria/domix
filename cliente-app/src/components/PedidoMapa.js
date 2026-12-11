'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AddressField from './AddressField';
import GoogleBoton from './GoogleBoton';
import { medir } from '../lib/medir';
import BottomNav from './BottomNav';
import MapView from './MapView';
import VerificarTelefono from './VerificarTelefono';
import CampoTelefono, { telefonoValido } from './CampoTelefono';
import { Icon, Button, Field, Pill, Spinner, Wordmark } from './ui';
import ThemeToggle from './ThemeToggle';
import IdiomaToggle from './IdiomaToggle';
import PedidoEnVivo from './PedidoEnVivo';
import { LUGARES_BUENAVENTURA } from '../lib/lugares';
import { leerRecientes } from '../lib/recientes';
import { fetchMyRequests, listDemoRequests } from '../lib/services';
import { useClientSession } from '../context/ClientSessionProvider';
import { useAppMode } from '../context/AppModeProvider';
import { useIdioma } from '../context/IdiomaProvider';
import { SERVICES, createRequest } from '../lib/services';
import { ofrecerInstalar } from '../lib/instalar';
import { quote, etaMinutes, money, DEFAULT_RULES, mergeRules } from '../lib/pricing';
import { routeBetween, estimarRuta, BUENAVENTURA } from '../lib/geo';
import { pushNotify } from '../lib/notify';
import { supabase } from '../lib/supabaseClient';
import { fetchWalletCliente, iniciarPagoServicioWompi } from '../lib/wallet';

/* Pedir en dos pasos, no en un formulario de ocho campos.

   Uber, DiDi y Yango preguntan primero a dónde vas y solo después
   muestran precio y confirmación. La razón es práctica: hasta que no
   hay dos direcciones no hay precio real que mostrar, así que enseñar
   la tarifa desde el principio obliga a inventar una cifra que después
   cambia. Y ocho campos de golpe en un celular hacen que la gente
   abandone antes de llegar al botón. */

export default function PedidoMapa({ embebido = false, tipoInicial: tipoProp, destinoInicial = null, onCerrar, sinMapa = false }) {
  const router = useRouter();
  const params = useSearchParams();
  const { client, saveClient } = useClientSession();
  const { isDemo } = useAppMode();
  const { t } = useIdioma();

  const TIPOS_VISIBLES = ['taxi', 'placa_blanca', 'encomienda', 'mandado'];
  const tipoInicial = TIPOS_VISIBLES.includes(tipoProp) ? tipoProp : TIPOS_VISIBLES.includes(params.get('tipo')) ? params.get('tipo') : 'taxi';
  const [tipo, setTipo] = useState(tipoInicial);
  const [turbo, setTurbo] = useState(params.get('turbo') === '1');
  const [pickup, setPickup] = useState({ address: '', point: null });
  const [dropoff, setDropoff] = useState(destinoInicial || { address: '', point: null });
  const [form, setForm] = useState({
    contact_name: client?.name || '',
    contact_phone: client?.phone || '',
    cliente_email: '',
    description: '',
    pickup_ref: '',
    servicio_especial: 'ninguno',
  });
  const [route, setRoute] = useState({ coords: [], distanceKm: 0, durationMin: null });
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [calculando, setCalculando] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pendiente, setPendiente] = useState(null);
  const [verRef, setVerRef] = useState(false);
  const [activo, setActivo] = useState(null);
  const [oferta, setOferta] = useState(0); // extra que el cliente suma para que lo recojan primero
  const [editContacto, setEditContacto] = useState(false);
  const [verDesglose, setVerDesglose] = useState(false);
  const [metodoPago, setMetodoPago] = useState('cash'); // 'wallet' | 'wompi' | 'cash'
  const [walletSaldo, setWalletSaldo] = useState(0);

  useEffect(() => {
    const tel = telefonoValido(form.contact_phone) ? form.contact_phone : client?.phone;
    if (isDemo || !tel) return undefined;
    let vivo = true;
    const tmr = setTimeout(() => {
      fetchWalletCliente(tel).then((w) => {
        if (vivo && w?.ok) setWalletSaldo(Number(w.saldo || 0));
      });
    }, 300);
    return () => { vivo = false; clearTimeout(tmr); };
  }, [client?.phone, form.contact_phone, isDemo]);

  const set =(k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    if (isDemo) return;
    let vivo = true;
    supabase
      .from('branches')
      .select('pricing_rules')
      .eq('city', 'Buenaventura')
      .maybeSingle()
      .then(({ data }) => {
        if (vivo && data?.pricing_rules && Object.keys(data.pricing_rules).length > 0) {
          setRules((prev) => mergeRules({ ...prev, ...data.pricing_rules }));
        }
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, [isDemo]);

  useEffect(() => {
    let vivo = true;
    if (!pickup.point || !dropoff.point) return setRoute({ coords: [], distanceKm: 0, durationMin: null });
    // Precio al instante con una estimación; la ruta real por calles la afina enseguida
    setRoute({ ...estimarRuta(pickup.point, dropoff.point), coords: [] });
    setCalculando(true);
    routeBetween(pickup.point, dropoff.point).then((r) => {
      if (!vivo) return;
      setRoute(r);
      setCalculando(false);
    });
    return () => { vivo = false; };
  }, [pickup.point, dropoff.point]);

  useEffect(() => {
    if (!embebido) return;
    const aplicar = (rows) => setActivo(rows.find((r) => r.status !== 'delivered' && r.status !== 'cancelled') || null);
    if (isDemo) {
      aplicar(listDemoRequests(client?.phone));
      const id = setInterval(() => aplicar(listDemoRequests(client?.phone)), 4000);
      return () => clearInterval(id);
    }
    if (!client?.phone) return undefined;
    const cargar = () => fetchMyRequests(client.phone).then(aplicar).catch(() => {});
    cargar();
    const id = setInterval(cargar, 10000);
    return () => clearInterval(id);
  }, [embebido, isDemo, client?.phone]);

  const q = quote({ distanceKm: route.distanceKm, serviceType: tipo, turbo, rules });
  const totalFinal = q.total + oferta;
  const llegada = (min) => new Date(Date.now() + min * 60000).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s/g, ' ');
  const eta = route.durationMin ?? etaMinutes(route.distanceKm, turbo);

  const hayRuta = !!pickup.address && !!dropoff.address;
  const hayContacto = !!form.contact_name.trim() && !!form.contact_phone.trim();

  /* En vez de dejar el botón muerto sin explicar por qué, se dice qué
     falta. Un botón apagado sin motivo es la queja más común de un
     formulario en celular. */
  const queFalta = () => {
    if (!pickup.address) return t('pedir.faltaRecoger');
    if (!dropoff.address) return t('pedir.faltaEntregar');
    if (!form.contact_name.trim()) return t('pedir.faltaNombre');
    if (!form.contact_phone.trim()) return t('pedir.faltaCelular');
    if (!telefonoValido(form.contact_phone)) return t('pedir.celularInvalido');
    if ((tipo === 'encomienda' || tipo === 'mandado') && form.description.trim().length < 8) {
      return tipo === 'encomienda' ? 'Cuéntanos exactamente qué artículo vas a enviar.' : 'Escribe qué debe hacer o recoger el repartidor.';
    }
    return null;
  };

  const submit = async (e) => {
    e?.preventDefault();
    const falta = queFalta();
    if (falta) return setError(falta);

    setError('');
    setBusy(true);

    // Ej.: "Recoger en: local 12, pregunta por Marta" + qué artículo es
    const detalleCompleto = [form.pickup_ref.trim() && `Recoger en: ${form.pickup_ref.trim()}`, form.description.trim()].filter(Boolean).join('\n');

    const payload = {
      service_type: tipo,
      contact_name: form.contact_name,
      contact_phone: form.contact_phone,
      cliente_email: form.cliente_email || null,
      pickup_address: pickup.address,
      dropoff_address: dropoff.address,
      description: detalleCompleto || null,
      instrucciones_detalladas: detalleCompleto || null,
      servicio_especial: form.servicio_especial || 'ninguno',
      price: totalFinal,
      payment_method: metodoPago === 'wallet' ? 'wallet' : metodoPago === 'wompi' ? 'transfer' : 'cash',
      source: 'app',
      turbo,
      distance_km: route.distanceKm || null,
      eta_minutes: eta,
      pickup_lat: pickup.point?.lat ?? null,
      pickup_lon: pickup.point?.lon ?? null,
      dropoff_lat: dropoff.point?.lat ?? null,
      dropoff_lon: dropoff.point?.lon ?? null,
      price_breakdown: oferta > 0 ? [...q.breakdown, { label: 'Tu oferta extra', amount: oferta }] : q.breakdown,
    };

    saveClient({ name: form.contact_name, phone: form.contact_phone });

    if (isDemo) {
      const code = Math.random().toString(16).slice(2, 10);
      try {
        localStorage.setItem(`domix_demo_${code}`, JSON.stringify({
          ...payload, tracking_code: code, status: 'requested', created_at: new Date().toISOString(),
          pickup_point: pickup.point, dropoff_point: dropoff.point, is_demo: true,
        }));
      } catch { /* ignorar */ }
      pushNotify(t(tipo === 'taxi' ? 'seguimiento.buscandoTaxi' : 'seguimiento.buscando'), { body: t(tipo === 'taxi' ? 'seguimiento.buscandoTaxiDesc' : 'seguimiento.buscandoDesc'), tag: `demo-${code}` });
      setBusy(false);
      return router.push(`/seguimiento/${code}`);
    }

    const { data, error: err } = await createRequest(payload);
    if (err) {
      setBusy(false);
      return setError(err.message || t('pedir.errorEnvio'));
    }
    medir('pedido_creado', { servicio: tipo, valor: Number(payload.price) || 0, currency: 'COP' });

    /* El cliente siempre llega hasta el final. Si el dispositivo no está
       verificado, el pedido ya quedó guardado como pendiente (los
       repartidores no lo ven) y aquí se confirma el celular por SMS.
       Si eligió pagar con Wompi y requiere verificación SMS, primero verifica y luego abre Wompi. */
    if (data.status === 'pending_verification') {
      setBusy(false);
      setPendiente({ id: data.id, code: data.tracking_code, phone: form.contact_phone, total: totalFinal, pagarWompi: metodoPago === 'wompi' });
      return;
    }

    if (metodoPago === 'wompi' && data?.id) {
      const wp = await iniciarPagoServicioWompi(form.contact_phone, data.id, totalFinal, data.tracking_code);
      if (wp.ok && wp.url) {
        setBusy(false);
        window.location.href = wp.url;
        return;
      }
    }
    setBusy(false);
    pushNotify(t(tipo === 'taxi' ? 'seguimiento.buscandoTaxi' : 'seguimiento.buscando'), { body: t(tipo === 'taxi' ? 'seguimiento.buscandoTaxiDesc' : 'seguimiento.buscandoDesc'), tag: data.tracking_code });
    ofrecerInstalar();
    router.push(`/seguimiento/${data.tracking_code}`);
  };

  const detalle = tipo === 'encomienda' || tipo === 'mandado';
  const TITULO = { taxi: 'Planea tu viaje', encomienda: 'Envía tu encomienda', mandado: 'Pide tu mandado' };
  const atras = () => (onCerrar ? onCerrar() : router.push('/'));

  const opciones = tipo === 'taxi'
    ? [{ id: 'std', nombre: 'Taxi', sub: 'Cómodo y confiable', img: '/assets/svc-carro.webp', turbo: false }, { id: 'turbo', nombre: 'Turbo', sub: 'Llega más rápido', img: '/assets/svc-hora.webp', turbo: true }]
    : tipo === 'encomienda'
      ? [{ id: 'std', nombre: 'Encomienda', sub: 'Entrega directa', img: '/assets/svc-envio.webp', turbo: false }, { id: 'turbo', nombre: 'Turbo', sub: 'Prioridad en la entrega', img: '/assets/svc-hora.webp', turbo: true }]
      : [{ id: 'std', nombre: 'Mandado', sub: 'Lo hacemos por ti', img: '/assets/svc-moto.webp', turbo: false }, { id: 'turbo', nombre: 'Turbo', sub: 'Prioridad en la entrega', img: '/assets/svc-hora.webp', turbo: true }];
  const opcionActual = opciones.find((o) => o.turbo === turbo) || opciones[0];
  const contactoOk = hayContacto && telefonoValido(form.contact_phone);
  const mostrarContacto = editContacto || !contactoOk;
  const chip = (on) => ({
    padding: '9px 14px', borderRadius: 99, font: '700 12.5px Manrope,sans-serif', whiteSpace: 'nowrap', flex: 'none',
    background: on ? 'var(--inv)' : 'var(--sf)', color: on ? 'var(--invtx)' : 'var(--tx)',
    transition: 'background .2s var(--ease), color .2s var(--ease)',
  });
  const ATAJOS = ['Terminal Marítimo', 'Terminal de Transportes', 'Centro', 'Bellavista'];
  const elegirAtajo = (nombre) => {
    const l = LUGARES_BUENAVENTURA.find((x) => x.nombre === nombre);
    if (l) setDropoff({ address: `${l.nombre}, Buenaventura`, point: { lat: l.lat, lon: l.lon } });
  };
  const [recientes, setRecientes] = useState([]);
  useEffect(() => { if (sinMapa) setRecientes(leerRecientes().slice(0, 4)); }, [sinMapa]);
  const sugeridos = [
    ...recientes.map((r) => ({ nombre: r.address.split(',')[0], detalle: r.address.split(',').slice(1).join(',').trim() || 'Buenaventura', icon: 'history', address: r.address, point: r.point })),
    ...['Terminal Marítimo', 'Terminal de Transportes', 'Centro', 'Bellavista'].map((n) => {
      const l = LUGARES_BUENAVENTURA.find((x) => x.nombre === n);
      return l && { nombre: l.nombre, detalle: 'Buenaventura', icon: 'location_on', address: `${l.nombre}, Buenaventura`, point: { lat: l.lat, lon: l.lon } };
    }).filter(Boolean),
  ].filter((x, i, a) => a.findIndex((y) => y.address === x.address) === i).slice(0, 7);
  const elegirSugerido = (x) => {
    const v = { address: x.address, point: x.point };
    if (!pickup.address) setPickup(v); else setDropoff(v);
  };
  const linea = { flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };

  return (
    <>
      {embebido ? (
        !hayRuta && (
          <>
            <div style={{ position: 'absolute', left: 14, right: 14, top: 12, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'none' }}>
              <span style={{ pointerEvents: 'auto', padding: '9px 14px', borderRadius: 99, background: 'var(--bg)', boxShadow: '0 3px 14px rgba(0,0,0,.18)' }}><Wordmark size={20} /></span>
              <span style={{ pointerEvents: 'auto', display: 'flex', gap: 7, padding: 5, borderRadius: 99, background: 'var(--bg)', boxShadow: '0 3px 14px rgba(0,0,0,.18)' }}><IdiomaToggle compact /><ThemeToggle compact /></span>
            </div>
            {activo && <div style={{ position: 'absolute', left: 12, right: 12, top: 66, zIndex: 60 }}><PedidoEnVivo pedido={activo} /></div>}
          </>
        )
      ) : (
        <button aria-label={t('comun.volver')} onClick={atras} className="dx-toque" style={{ position: 'absolute', left: 14, top: 12, zIndex: 60, width: 44, height: 44, borderRadius: '50%', background: 'var(--bg)', color: 'var(--tx)', boxShadow: '0 3px 14px rgba(0,0,0,.22)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="arrow_back" size={22} />
        </button>
      )}

      <form onSubmit={(e) => { e.preventDefault(); if (hayRuta) submit(); }} className="sb" style={{ flex: 1, overflowY: 'auto', padding: embebido ? (hayRuta ? '0 16px 290px' : '0 16px 110px') : '0 16px 190px' }}>
        <div style={{ margin: '0 -16px' }}>
          {/* Mapa con altura fija: nada salta al aparecer la ruta ni los precios */}
          <div className="dx-mapa-scroll" style={{ position: 'relative', height: sinMapa ? 64 : 236, background: sinMapa ? 'var(--bg)' : 'var(--sf)' }}>
            {sinMapa && <div style={{ position: 'absolute', left: 0, right: 0, top: 12, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 20px Manrope,sans-serif', letterSpacing: '-.03em' }}>{TITULO[tipo] || 'Planea tu viaje'}</div>}
            {!sinMapa && <MapView height={236} center={BUENAVENTURA} pickup={pickup.point} dropoff={dropoff.point} route={route.coords} interactive />}
            {hayRuta && !sinMapa && (
              <>
                <div style={{ position: 'absolute', left: embebido ? 14 : 68, right: 14, top: 12, zIndex: 400, display: 'flex', alignItems: 'center', borderRadius: 22, background: 'var(--bg)', boxShadow: '0 4px 18px rgba(0,0,0,.18)' }}>
                  <div style={{ flex: 1, minWidth: 0, padding: '10px 6px 10px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 9, font: '700 13px Manrope,sans-serif' }}>
                      <span style={{ width: 11, height: 11, borderRadius: '50%', border: '3px solid #FF5A1F', flex: 'none' }} /><span style={linea}>{pickup.address.split(',')[0]}</span>
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 9, font: '700 13px Manrope,sans-serif' }}>
                      <Icon name="flag" size={14} fill /><span style={linea}>{dropoff.address.split(',')[0]}</span>
                    </span>
                  </div>
                  <button type="button" onClick={() => setDropoff({ address: '', point: null })} style={{ alignSelf: 'stretch', padding: '0 14px', borderLeft: '1px solid var(--bd2)', font: '700 13px Manrope,sans-serif', color: 'var(--mu)' }}>Cambiar</button>
                </div>
                {route.distanceKm > 0 && (
                  <>
                    <div style={{ position: 'absolute', right: 16, top: 96, zIndex: 400, padding: '7px 13px', borderRadius: 99, background: 'var(--bg)', boxShadow: '0 3px 12px rgba(0,0,0,.16)', font: '600 12.5px Manrope,sans-serif' }}>Llegada: <b>{llegada(eta)}</b></div>
                    <div style={{ position: 'absolute', left: 16, bottom: 40, zIndex: 400, padding: '7px 13px', borderRadius: 99, background: 'var(--bg)', boxShadow: '0 3px 12px rgba(0,0,0,.16)', font: '600 12.5px Manrope,sans-serif' }}>en {eta} min</div>
                  </>
                )}
              </>
            )}
          </div>

          <div style={{ position: 'relative', zIndex: 5, marginTop: sinMapa ? 0 : -24, borderRadius: sinMapa ? 0 : '26px 26px 0 0', background: 'var(--bg)', padding: '10px 16px 0', boxShadow: sinMapa ? 'none' : '0 -8px 26px rgba(0,0,0,.14)' }}>
            {!sinMapa && <div style={{ width: 38, height: 4, borderRadius: 99, background: 'var(--sf2)', margin: '0 auto 12px' }} />}
            {!sinMapa && <div style={{ font: '800 25px Manrope,sans-serif', letterSpacing: '-.04em', marginBottom: 10 }}>{t('pedir.donde')}</div>}

            {!sinMapa && <div className="sb" style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '0 -16px 12px', padding: '0 16px' }}>
              {SERVICES.filter((s) => TIPOS_VISIBLES.includes(s.value) && rules?.servicios?.[s.value] !== false).map((s) => (
                <button key={s.value} type="button" onClick={() => (s.value === 'placa_blanca' ? router.push('/cali') : setTipo(s.value))} className="dx-toque" style={{ ...chip(tipo === s.value), display: 'flex', alignItems: 'center', gap: 7 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.img} alt="" width={22} height={22} style={{ objectFit: 'contain' }} />
                  {t(`servicios.${s.value}`)}
                </button>
              ))}
            </div>}

            {sinMapa ? (
              <div style={{ border: '2px solid var(--tx)', borderRadius: 20, padding: '14px 16px 14px 14px', display: 'flex', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '16px 0 18px', flex: 'none' }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', border: '3px solid var(--tx)' }} />
                  <span style={{ width: 2, flex: 1, background: 'var(--tx)', opacity: 0.85 }} />
                  <span style={{ width: 11, height: 11, background: 'var(--tx)' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <AddressField plano required allowLocate autoFocus label={t('pedir.recogerCorto')} placeholder={t('direccion.buscar')} value={pickup.address} point={pickup.point} onChange={setPickup} />
                  <div style={{ height: 1, background: 'var(--bd2)', margin: '10px 0' }} />
                  <AddressField plano required label={t('pedir.entregarCorto')} placeholder={tipo === 'taxi' ? '¿A dónde?' : '¿Dónde entregamos?'} value={dropoff.address} point={dropoff.point} onChange={setDropoff} />
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <AddressField required allowLocate autoFocus={sinMapa} label={t('pedir.recogerCorto')} icon="trip_origin" placeholder={t('direccion.buscar')} value={pickup.address} point={pickup.point} onChange={setPickup} />
                <AddressField required label={t('pedir.entregarCorto')} icon="location_on" placeholder={t('direccion.buscar')} value={dropoff.address} point={dropoff.point} onChange={setDropoff} />
              </div>
            )}

            {sinMapa && hayRuta && (
              <div className="dx-mapa-scroll" style={{ position: 'relative', height: 230, borderRadius: 20, overflow: 'hidden', marginTop: 14, background: 'var(--sf)', border: '1px solid var(--bd2)', animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1) both' }}>
                <MapView height={230} center={BUENAVENTURA} pickup={pickup.point} dropoff={dropoff.point} route={route.coords} interactive />
                {route.distanceKm > 0 && (
                  <>
                    <div style={{ position: 'absolute', right: 10, top: 10, zIndex: 400, padding: '6px 12px', borderRadius: 99, background: 'var(--bg)', boxShadow: '0 3px 12px rgba(0,0,0,.16)', font: '600 12px Manrope,sans-serif' }}>Llegada: <b>{llegada(eta)}</b></div>
                    <div style={{ position: 'absolute', left: 10, bottom: 10, zIndex: 400, padding: '6px 12px', borderRadius: 99, background: 'var(--bg)', boxShadow: '0 3px 12px rgba(0,0,0,.16)', font: '600 12px Manrope,sans-serif' }}>en {eta} min · {route.distanceKm.toFixed(1)} km</div>
                  </>
                )}
              </div>
            )}

            {sinMapa && !hayRuta && (
              <div style={{ marginTop: 22 }}>
                <div style={{ font: '800 20px Manrope,sans-serif', letterSpacing: '-.03em', marginBottom: 6 }}>Selecciona un lugar</div>
                {sugeridos.map((x) => (
                  <button key={x.address} type="button" onClick={() => elegirSugerido(x)} className="dx-toque" style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '13px 2px', textAlign: 'left', borderBottom: '1px solid var(--bd)', color: 'var(--tx)' }}>
                    <Icon name={x.icon} size={22} fill />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', font: '700 16px Manrope,sans-serif', letterSpacing: '-.015em' }}>{x.nombre}</span>
                      <span style={{ display: 'block', font: '500 13px Manrope,sans-serif', color: 'var(--mu)', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.detalle}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {!hayRuta && !sinMapa && (
              <div className="sb" style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '12px -16px 0', padding: '0 16px' }}>
                {ATAJOS.map((n) => (
                  <button key={n} type="button" onClick={() => elegirAtajo(n)} className="dx-toque" style={{ ...chip(false), display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Icon name="near_me" size={15} /> {n}
                  </button>
                ))}
              </div>
            )}

            {/* En cuanto hay dos direcciones, aparecen los precios: sin pasos de por medio */}
            {hayRuta && (
              <div style={{ marginTop: 18, animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1) both' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 0 10px', borderTop: '1px solid var(--bd2)', font: '600 13px Manrope,sans-serif', color: 'var(--mu)' }}>
                  <Icon name={q.flags.night ? 'dark_mode' : 'verified'} size={16} fill />
                  {q.flags.night ? 'Tarifa nocturna aplicada.' : 'Precio fijo: lo ves antes de pedir.'}
                </div>

                {opciones.map((o) => {
                  const on = turbo === o.turbo;
                  const km = route.distanceKm;
                  const precio = quote({ distanceKm: km, serviceType: tipo, turbo: o.turbo, rules }).total + (on ? oferta : 0);
                  const min = route.durationMin ? Math.round(route.durationMin * (o.turbo ? 0.85 : 1)) : etaMinutes(km, o.turbo);
                  return (
                    <button
                      key={o.id} type="button" onClick={() => setTurbo(o.turbo)} className="dx-toque"
                      style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', padding: '10px 16px 10px 4px', marginBottom: 8, borderRadius: 20, border: 0, background: on ? 'var(--bg)' : 'transparent', boxShadow: on ? '0 4px 22px rgba(0,0,0,.14), 0 0 0 1px var(--bd2)' : 'none', color: 'var(--tx)', transition: 'box-shadow .2s var(--ease), background .2s var(--ease)' }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={o.img} alt="" width={96} height={70} style={{ width: 96, height: 70, objectFit: 'contain', flex: 'none' }} />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, font: '800 18px Manrope,sans-serif', letterSpacing: '-.02em' }}>
                          {o.nombre}
                          {o.turbo ? <Icon name="bolt" size={16} fill color="var(--navy)" /> : tipo === 'taxi' && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, font: '700 13px Manrope,sans-serif' }}><Icon name="person" size={14} fill />4</span>}
                        </span>
                        <span style={{ display: 'block', font: '500 13.5px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>
                          En {min} min · {llegada(min)}
                        </span>
                        {o.turbo && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 5, padding: '3px 8px', borderRadius: 6, background: 'var(--navy)', color: '#fff', font: '800 11.5px Manrope,sans-serif' }}><Icon name="bolt" size={12} fill color="#fff" /> Más rápido</span>}
                      </span>
                      <span className="num" style={{ font: '800 19px Manrope,sans-serif', letterSpacing: '-.02em', flex: 'none', color: on ? 'var(--green)' : 'var(--tx)' }}>{money(precio)}</span>
                    </button>
                  );
                })}

                {/* Pon tu precio: suma un extra para que te recojan primero */}
                {tipo === 'taxi' || tipo === 'encomienda' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px 8px 4px', marginBottom: 6 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/assets/svc-carro.webp" alt="" width={96} height={60} style={{ width: 96, height: 60, objectFit: 'contain', flex: 'none' }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', font: '800 17px Manrope,sans-serif', letterSpacing: '-.02em' }}>Pon tu precio</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 7 }}>
                        <button type="button" onClick={() => setOferta((x) => Math.max(0, x - 500))} disabled={oferta === 0} className="dx-toque" style={{ height: 38, minWidth: 54, borderRadius: 99, border: '1px solid var(--bd2)', font: '700 14px Manrope,sans-serif', opacity: oferta === 0 ? 0.4 : 1, color: 'var(--tx)' }}>-500</button>
                        <span className="num" style={{ flex: 1, textAlign: 'center', font: '800 18px Manrope,sans-serif', color: oferta > 0 ? 'var(--green)' : 'var(--tx)' }}>{money(totalFinal)}</span>
                        <button type="button" onClick={() => setOferta((x) => x + 500)} className="dx-toque" style={{ height: 38, minWidth: 54, borderRadius: 99, border: '1px solid var(--bd2)', font: '700 14px Manrope,sans-serif', color: 'var(--tx)' }}>+500</button>
                      </span>
                    </span>
                  </div>
                ) : null}

                {tipo === 'taxi' && (
                  <div className="sb" style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '8px -16px 4px', padding: '0 16px' }}>
                    {[['polarizado', 'Vidrios polarizados'], ['bodega', 'Bodega amplia']].map(([v, l]) => (
                      <button key={v} type="button" onClick={() => setForm((f) => ({ ...f, servicio_especial: f.servicio_especial === v ? 'ninguno' : v }))} className="dx-toque" style={chip(form.servicio_especial === v)}>{l}</button>
                    ))}
                  </div>
                )}

                {/* Un solo campo para encomienda y mandado, en la misma pantalla */}
                {detalle && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '12px 0' }}>
                    <Field
                      required label={tipo === 'encomienda' ? '¿Qué envías?' : '¿Qué hacemos por ti?'} icon="inventory_2"
                      placeholder={tipo === 'encomienda' ? 'Ej: caja mediana con ropa, 5 kg' : 'Ej: compras del Éxito con factura'}
                      value={form.description} onChange={set('description')}
                    />
                    {verRef ? (
                      <Field label="Indicaciones de recogida" icon="pin_drop" placeholder="Ej: local 12, pregunta por Marta" value={form.pickup_ref} onChange={set('pickup_ref')} />
                    ) : (
                      <button type="button" onClick={() => setVerRef(true)} className="dx-toque" style={{ ...chip(false), alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Icon name="add" size={16} /> Indicaciones de recogida
                      </button>
                    )}
                  </div>
                )}

                {mostrarContacto && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, margin: '12px 0' }}>
                    <GoogleBoton onPerfil={({ nombre, email }) => setForm((f) => ({ ...f, contact_name: nombre || f.contact_name, cliente_email: email || f.cliente_email }))} />
                    <Field required label={t('pedir.tuNombre')} icon="person" placeholder={t('pedir.tuNombre')} value={form.contact_name} onChange={set('contact_name')} autoComplete="name" name="name" />
                    <CampoTelefono label={t('pedir.tuCelular')} value={form.contact_phone} onChange={(v) => setForm((f) => ({ ...f, contact_phone: v }))} />
                    <Field label="Correo (opcional)" icon="mail" type="email" placeholder="Para tu recibo y avisos del servicio" value={form.cliente_email} onChange={set('cliente_email')} autoComplete="email" name="email" />
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </form>

      {(hayRuta || !embebido) && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: embebido ? 86 : 0, padding: embebido ? '12px 16px calc(12px + env(safe-area-inset-bottom, 0px))' : '12px 16px calc(20px + env(safe-area-inset-bottom, 0px))', background: 'var(--bg)', borderTop: '1px solid var(--bd2)', zIndex: 40 }}>
          {error && (
            <div role="alert" style={{ display: 'flex', gap: 9, padding: '11px 13px', borderRadius: 13, background: 'var(--redS)', color: 'var(--red)', font: '600 12.5px Manrope,sans-serif', marginBottom: 10 }}>
              <Icon name="error" size={18} fill /> {error}
            </div>
          )}
          {hayRuta && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                {[
                  { id: 'wallet', label: `Mi saldo (${money(walletSaldo)})`, icon: 'account_balance_wallet', disabled: !isDemo && walletSaldo < totalFinal },
                  { id: 'wompi', label: 'Pagar con Wompi', icon: 'credit_card', disabled: false },
                  { id: 'cash', label: 'Efectivo', icon: 'payments', disabled: false },
                ].map((m) => {
                  const on = metodoPago === m.id;
                  return (
                    <button
                      key={m.id} type="button"
                      onClick={() => {
                        if (m.id === 'wallet' && !isDemo && walletSaldo < totalFinal) {
                          return setError(`Saldo insuficiente (${money(walletSaldo)}). Recarga en Cuenta o paga directo con Wompi.`);
                        }
                        setError('');
                        setMetodoPago(m.id);
                      }}
                      style={{
                        flex: 1, padding: '8px 6px', borderRadius: 12,
                        background: on ? 'var(--inv)' : 'var(--sf)',
                        color: on ? 'var(--invtx)' : 'var(--tx)',
                        font: '700 11.5px Manrope,sans-serif',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                        opacity: m.disabled ? 0.55 : 1,
                      }}
                    >
                      <Icon name={m.icon} size={15} fill={on} />
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.label}</span>
                    </button>
                  );
                })}
              </div>
              <button type="button" onClick={() => setEditContacto((x) => !x)} className="dx-toque" style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '2px 4px 4px', textAlign: 'left', color: 'var(--tx)' }}>
                <span style={{ flex: 1, minWidth: 0, font: '600 12.5px Manrope,sans-serif', color: 'var(--mu)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {contactoOk ? `${form.contact_name} · ${form.contact_phone}` : 'Completa tus datos de contacto'}
                </span>
                <span style={{ font: '700 12px Manrope,sans-serif', color: 'var(--green)' }}>{mostrarContacto ? 'Ocultar' : 'Editar datos'}</span>
              </button>
            </div>
          )}
          <Button type="button" onClick={hayRuta ? submit : () => setError(!pickup.address ? t('pedir.faltaRecoger') : t('pedir.faltaEntregar'))} disabled={busy} icon={busy ? undefined : hayRuta ? 'check' : undefined} style={{ opacity: busy || !hayRuta ? 0.55 : 1 }}>
            {busy ? t('pedir.pidiendo') : hayRuta ? `Confirmar ${opcionActual.nombre} · ${money(totalFinal)}` : 'Elige tu destino'}
          </Button>
        </div>
      )}

      {embebido && <BottomNav />}

      {pendiente && (
        <VerificarTelefono
          telefono={pendiente.phone}
          onVerificado={async () => {
            ofrecerInstalar();
            if (pendiente.pagarWompi && pendiente.id) {
              const wp = await iniciarPagoServicioWompi(pendiente.phone, pendiente.id, pendiente.total, pendiente.code);
              if (wp.ok && wp.url) {
                window.location.href = wp.url;
                return;
              }
            }
            pushNotify(t(tipo === 'taxi' ? 'seguimiento.buscandoTaxi' : 'seguimiento.buscando'), { body: t(tipo === 'taxi' ? 'seguimiento.buscandoTaxiDesc' : 'seguimiento.buscandoDesc'), tag: pendiente.code });
            router.push(`/seguimiento/${pendiente.code}`);
          }}
          onCerrar={() => router.push(`/seguimiento/${pendiente.code}`)}
        />
      )}
    </>
  );
}
