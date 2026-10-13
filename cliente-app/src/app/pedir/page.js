'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AddressField from '../../components/AddressField';
import MapView from '../../components/MapView';
import VerificarTelefono from '../../components/VerificarTelefono';
import CampoTelefono, { telefonoValido } from '../../components/CampoTelefono';
import { Icon, Button, Field, Pill, Spinner } from '../../components/ui';
import { useClientSession } from '../../context/ClientSessionProvider';
import { useAppMode } from '../../context/AppModeProvider';
import { useIdioma } from '../../context/IdiomaProvider';
import { SERVICES, createRequest } from '../../lib/services';
import { ofrecerInstalar } from '../../lib/instalar';
import { quote, etaMinutes, money, DEFAULT_RULES } from '../../lib/pricing';
import { routeBetween, estimarRuta, BUENAVENTURA } from '../../lib/geo';
import { pushNotify } from '../../lib/notify';
import { supabase } from '../../lib/supabaseClient';

/* Pedir en dos pasos, no en un formulario de ocho campos.

   Uber, DiDi y Yango preguntan primero a dónde vas y solo después
   muestran precio y confirmación. La razón es práctica: hasta que no
   hay dos direcciones no hay precio real que mostrar, así que enseñar
   la tarifa desde el principio obliga a inventar una cifra que después
   cambia. Y ocho campos de golpe en un celular hacen que la gente
   abandone antes de llegar al botón. */

function PedirForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { client, saveClient } = useClientSession();
  const { isDemo } = useAppMode();
  const { t } = useIdioma();

  const [paso, setPaso] = useState(1);
  const TIPOS_VISIBLES = ['taxi', 'placa_blanca', 'encomienda', 'mandado'];
  const tipoInicial = TIPOS_VISIBLES.includes(params.get('tipo')) ? params.get('tipo') : 'mandado';
  const [tipo, setTipo] = useState(tipoInicial);
  const [turbo, setTurbo] = useState(params.get('turbo') === '1');
  const [pickup, setPickup] = useState({ address: '', point: null });
  const [dropoff, setDropoff] = useState({ address: '', point: null });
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
  const [editContacto, setEditContacto] = useState(false);
  const [verDesglose, setVerDesglose] = useState(false);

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
          setRules((prev) => ({ ...prev, ...data.pricing_rules }));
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

  const q = quote({ distanceKm: route.distanceKm, serviceType: tipo, turbo, rules });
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
      price: q.total,
      source: 'app',
      turbo,
      distance_km: route.distanceKm || null,
      eta_minutes: eta,
      pickup_lat: pickup.point?.lat ?? null,
      pickup_lon: pickup.point?.lon ?? null,
      dropoff_lat: dropoff.point?.lat ?? null,
      dropoff_lon: dropoff.point?.lon ?? null,
      price_breakdown: q.breakdown,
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
      pushNotify(t('seguimiento.buscando'), { body: t('seguimiento.buscandoDesc'), tag: `demo-${code}` });
      setBusy(false);
      return router.push(`/seguimiento/${code}`);
    }

    const { data, error: err } = await createRequest(payload);
    setBusy(false);
    if (err) return setError(t('pedir.errorEnvio'));

    /* El cliente siempre llega hasta el final. Si el dispositivo no está
       verificado, el pedido ya quedó guardado como pendiente (los
       repartidores no lo ven) y aquí se confirma el celular por SMS. */
    if (data.status === 'pending_verification') {
      setPendiente({ code: data.tracking_code, phone: form.contact_phone });
      return;
    }
    pushNotify(t('seguimiento.buscando'), { body: t('seguimiento.buscandoDesc'), tag: data.tracking_code });
    ofrecerInstalar();
    router.push(`/seguimiento/${data.tracking_code}`);
  };

  const detalle = tipo === 'encomienda' || tipo === 'mandado';
  const pasos = detalle ? ['ruta', 'detalle', 'confirmar'] : ['ruta', 'confirmar'];
  const actual = pasos[Math.min(paso, pasos.length) - 1];
  const titulos = { ruta: t('pedir.donde'), detalle: tipo === 'encomienda' ? '¿Qué envías?' : '¿Qué hacemos?', confirmar: t('pedir.confirmar') };

  const atras = () => (paso === 1 ? router.push('/') : (setPaso((p) => p - 1), setError('')));

  const siguiente = () => {
    let f = null;
    if (actual === 'ruta') f = !pickup.address ? t('pedir.faltaRecoger') : !dropoff.address ? t('pedir.faltaEntregar') : null;
    if (actual === 'detalle' && form.description.trim().length < 8) f = tipo === 'encomienda' ? 'Cuéntanos qué vas a enviar (unas palabras bastan).' : 'Cuéntanos qué debe hacer el repartidor.';
    if (f) return setError(f);
    setError('');
    setPaso((p) => p + 1);
  };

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
  const linea = { flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };

  return (
    <>
      {actual === 'detalle' ? (
      <div style={{ flex: 'none', padding: '10px 16px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
          <button
            aria-label={t('comun.volver')}
            onClick={atras}
            style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--sf)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}
          >
            <Icon name="arrow_back" size={20} />
          </button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: '800 21px Manrope,sans-serif', letterSpacing: '-.03em' }}>{titulos[actual]}</div>
            <div style={{ font: '600 11px Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>
              {paso} / {pasos.length}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 5, marginTop: 13 }}>
          {pasos.map((n, i) => (
            <span key={n} style={{ flex: 1, height: 3, borderRadius: 99, background: i < paso ? 'var(--tx)' : 'var(--sf2)', transition: 'background .3s var(--ease)' }} />
          ))}
        </div>
      </div>
      ) : (
        <button aria-label={t('comun.volver')} onClick={atras} className="dx-toque" style={{ position: 'absolute', left: 14, top: 12, zIndex: 60, width: 44, height: 44, borderRadius: '50%', background: 'var(--bg)', color: 'var(--tx)', boxShadow: '0 3px 14px rgba(0,0,0,.22)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="arrow_back" size={22} />
        </button>
      )}

      <form onSubmit={(e) => { e.preventDefault(); actual === 'confirmar' ? submit() : siguiente(); }} className="sb" style={{ flex: 1, overflowY: 'auto', padding: actual === 'detalle' ? '4px 16px 176px' : '0 16px 176px' }}>

        {actual === 'ruta' && (
          <div style={{ margin: '0 -16px' }}>
            {/* Mapa a lo grande; la hoja con el buscador sube sobre él */}
            <div style={{ position: 'relative', height: 300, background: 'var(--sf)' }}>
              <MapView height={300} center={BUENAVENTURA} pickup={pickup.point} dropoff={dropoff.point} route={route.coords} interactive={false} />
              {route.distanceKm > 0 && (
                <div style={{ position: 'absolute', right: 14, top: 14, zIndex: 400 }}>
                  <Pill icon="near_me">{route.distanceKm.toFixed(1)} {t('comun.km')} · {eta} {t('comun.minutos')}</Pill>
                </div>
              )}
            </div>

            <div style={{ position: 'relative', zIndex: 5, marginTop: -26, borderRadius: '26px 26px 0 0', background: 'var(--bg)', padding: '10px 16px 0', boxShadow: '0 -8px 26px rgba(0,0,0,.14)', animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1) both' }}>
              <div style={{ width: 38, height: 4, borderRadius: 99, background: 'var(--sf2)', margin: '0 auto 14px' }} />
              <div style={{ font: '800 26px Manrope,sans-serif', letterSpacing: '-.04em', marginBottom: 12 }}>{t('pedir.donde')}</div>

              <div className="sb" style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '0 -16px 14px', padding: '0 16px' }}>
                {SERVICES.filter((s) => TIPOS_VISIBLES.includes(s.value)).map((s) => (
                  <button key={s.value} type="button" onClick={() => (s.value === 'placa_blanca' ? router.push('/cali') : setTipo(s.value))} className="dx-toque" style={{ ...chip(tipo === s.value), display: 'flex', alignItems: 'center', gap: 7 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.img} alt="" width={22} height={22} style={{ objectFit: 'contain' }} />
                    {t(`servicios.${s.value}`)}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <AddressField required allowLocate label={t('pedir.recogerCorto')} icon="trip_origin" placeholder={t('direccion.buscar')} value={pickup.address} point={pickup.point} onChange={setPickup} />
                <AddressField required label={t('pedir.entregarCorto')} icon="location_on" placeholder={t('direccion.buscar')} value={dropoff.address} point={dropoff.point} onChange={setDropoff} />
              </div>
            </div>
          </div>
        )}

        {actual === 'detalle' && (
          <div style={{ animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1) both', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Field
              required label={tipo === 'encomienda' ? '¿Qué artículo es?' : '¿Qué recogemos o qué debe hacer?'} icon="inventory_2" rows={3}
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

        {actual === 'confirmar' && (
          <div style={{ animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1) both', margin: '0 -16px 0' }}>
            {/* Mapa arriba con la ruta; la hoja con las opciones sube sobre él */}
            <div style={{ position: 'relative', height: 200, background: 'var(--sf)' }}>
              <MapView height={200} center={BUENAVENTURA} pickup={pickup.point} dropoff={dropoff.point} route={route.coords} interactive={false} />
              <div style={{ position: 'absolute', left: 68, right: 14, top: 14, zIndex: 400, display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', borderRadius: 99, background: 'var(--bg)', boxShadow: '0 4px 16px rgba(0,0,0,.18)', font: '700 12.5px Manrope,sans-serif' }}>
                <span style={linea}>{pickup.address.split(',')[0]}</span>
                <Icon name="arrow_forward" size={14} color="var(--mu)" />
                <span style={linea}>{dropoff.address.split(',')[0]}</span>
              </div>
            </div>

            <div style={{ position: 'relative', zIndex: 2, marginTop: -20, borderRadius: '24px 24px 0 0', background: 'var(--bg)', padding: '10px 16px 0', boxShadow: '0 -8px 24px rgba(0,0,0,.14)' }}>
              <div style={{ width: 38, height: 4, borderRadius: 99, background: 'var(--sf2)', margin: '0 auto 12px' }} />
              <div style={{ font: '800 19px Manrope,sans-serif', letterSpacing: '-.03em', textAlign: 'center', paddingBottom: 12, marginBottom: 10, borderBottom: '1px solid var(--bd2)' }}>Elige un viaje</div>
              <div style={{ font: '800 17px Manrope,sans-serif', letterSpacing: '-.02em', margin: '2px 0 8px' }}>Los que te recomendamos</div>

              {opciones.map((o) => {
                const on = turbo === o.turbo;
                const km = route.distanceKm;
                const precio = quote({ distanceKm: km, serviceType: tipo, turbo: o.turbo, rules }).total;
                const min = route.durationMin ? Math.round(route.durationMin * (o.turbo ? 0.85 : 1)) : etaMinutes(km, o.turbo);
                return (
                  <button
                    key={o.id} type="button" onClick={() => setTurbo(o.turbo)} className="dx-toque"
                    style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', padding: '8px 14px 8px 8px', marginBottom: 6, borderRadius: 14, border: `2.5px solid ${on ? 'var(--tx)' : 'transparent'}`, background: 'var(--bg)', color: 'var(--tx)', transition: 'border-color .18s var(--ease)' }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={o.img} alt="" width={78} height={62} style={{ width: 78, height: 62, objectFit: 'contain', flex: 'none' }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, font: '800 16px Manrope,sans-serif', letterSpacing: '-.02em' }}>
                        {o.nombre}{o.turbo && <Icon name="bolt" size={15} fill color="var(--navy)" />}
                      </span>
                      <span style={{ display: 'block', font: '600 12.5px Manrope,sans-serif', color: 'var(--mu)', marginTop: 1 }}>
                        {calculando ? 'Calculando…' : `${min} ${t('comun.minutos')}${km > 0 ? ` · ${km.toFixed(1)} ${t('comun.km')}` : ''}`}
                      </span>
                      {o.turbo
                        ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4, padding: '3px 8px', borderRadius: 6, background: 'var(--navy)', color: '#fff', font: '800 11.5px Manrope,sans-serif' }}><Icon name="bolt" size={12} fill color="#fff" /> Más rápido</span>
                        : <span style={{ display: 'block', font: '500 12px Manrope,sans-serif', color: 'var(--mu)' }}>{o.sub}</span>}
                    </span>
                    <span className="num" style={{ font: '800 16px Manrope,sans-serif', letterSpacing: '-.02em', flex: 'none' }}>{money(precio)}</span>
                  </button>
                );
              })}

              {tipo === 'taxi' && (
                <div className="sb" style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '8px -16px 4px', padding: '0 16px' }}>
                  {[['polarizado', 'Vidrios polarizados'], ['bodega', 'Bodega amplia']].map(([v, l]) => (
                    <button key={v} type="button" onClick={() => setForm((f) => ({ ...f, servicio_especial: f.servicio_especial === v ? 'ninguno' : v }))} className="dx-toque" style={chip(form.servicio_especial === v)}>{l}</button>
                  ))}
                </div>
              )}

              {mostrarContacto ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, margin: '12px 0' }}>
                  <Field required label={t('pedir.tuNombre')} icon="person" placeholder={t('pedir.tuNombre')} value={form.contact_name} onChange={set('contact_name')} autoComplete="name" name="name" />
                  <CampoTelefono label={t('pedir.tuCelular')} value={form.contact_phone} onChange={(v) => setForm((f) => ({ ...f, contact_phone: v }))} />
                </div>
              ) : null}
            </div>
          </div>
        )}

        {error && (
          <div style={{ display: 'flex', gap: 9, padding: 13, borderRadius: 13, background: 'var(--redS)', color: 'var(--red)', font: '600 12.5px Manrope,sans-serif', marginTop: 14 }}>
            <Icon name="error" size={18} fill /> {error}
          </div>
        )}
      </form>

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '12px 16px 20px', background: 'var(--bg)', borderTop: '1px solid var(--bd2)', zIndex: 40 }}>
        {actual !== 'confirmar' ? (
          <Button type="button" onClick={siguiente} icon="arrow_forward" style={{ opacity: actual === 'ruta' ? (hayRuta ? 1 : 0.55) : (form.description.trim().length >= 8 ? 1 : 0.55) }}>
            {t('pedir.siguiente')}
          </Button>
        ) : (
          <>
            <button type="button" onClick={() => setEditContacto((x) => !x)} className="dx-toque" style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '2px 4px 12px', textAlign: 'left', color: 'var(--tx)' }}>
              <span style={{ width: 30, height: 30, borderRadius: 9, background: 'var(--green)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name="payments" size={17} fill color="#fff" /></span>
              <span style={{ flex: 1, minWidth: 0, font: '700 13.5px Manrope,sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Efectivo{contactoOk ? ` · ${form.contact_name}` : ''}
              </span>
              <Icon name="chevron_right" size={19} color="var(--mu)" />
            </button>
            <Button type="button" onClick={submit} disabled={busy} icon={busy ? undefined : 'check'} style={{ opacity: busy || !contactoOk ? 0.55 : 1 }}>
              {busy ? t('pedir.pidiendo') : `Pedir ${opcionActual.nombre} · ${money(q.total)}`}
            </Button>
          </>
        )}
      </div>

      {pendiente && (
        <VerificarTelefono
          telefono={pendiente.phone}
          onVerificado={() => {
            ofrecerInstalar();
            pushNotify(t('seguimiento.buscando'), { body: t('seguimiento.buscandoDesc'), tag: pendiente.code });
            router.push(`/seguimiento/${pendiente.code}`);
          }}
          onCerrar={() => router.push(`/seguimiento/${pendiente.code}`)}
        />
      )}
    </>
  );
}

export default function PedirPage() {
  return <Suspense fallback={<div style={{ flex: 1 }} />}><PedirForm /></Suspense>;
}
