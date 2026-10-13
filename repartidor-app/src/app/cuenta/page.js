'use client';

import { useCallback, useEffect, useState } from 'react';
import RequireSession from '../../components/RequireSession';
import BottomNav from '../../components/BottomNav';
import { Icon } from '../../components/ui';
import { useCourierSession } from '../../context/CourierSessionProvider';
import { useAppMode } from '../../context/AppModeProvider';
import { useTheme } from '../../context/ThemeProvider';
import { useIdioma } from '../../context/IdiomaProvider';
import HojaDocumento from '../../components/HojaDocumento';
import HojaVehiculo from '../../components/HojaVehiculo';
import HojaCuentaRetiro from '../../components/HojaCuentaRetiro';
import HojaPreferencias from '../../components/HojaPreferencias';
import { Pantalla, Hero, Tarjeta, Seccion, FilaPro, Aviso, useRol } from '../../components/pro';
import { DEMO_DOCS, DEMO_VEHICLE } from '../../lib/demo';
import { DOCS, DOC_STATUS, VEHICULOS, METODOS_RETIRO, HORARIOS, fetchDocumentos, fetchVehiculo, enlaceSoporte } from '../../lib/cuenta';

/* Cuenta del conductor: quién eres, qué tan completo está tu perfil, tu vehículo, tus documentos
   y tus preferencias. Lo que falta para recibir pedidos se ve de entrada. */

function Seg({ valor, onChange, opciones }) {
  return (
    <div style={{ display: 'flex', padding: 3, borderRadius: 12, background: 'var(--surface-container)' }}>
      {opciones.map((o) => {
        const on = valor === o.id;
        return (
          <button key={o.id} type="button" onClick={() => onChange(o.id)} aria-label={o.label} aria-pressed={on} style={{ minWidth: 42, height: 32, padding: '0 11px', borderRadius: 9, font: '800 12px Manrope,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', background: on ? 'var(--inverse-surface)' : 'transparent', color: on ? 'var(--on-inverse-surface)' : 'var(--on-surface-variant)' }}>
            {o.icon ? <Icon name={o.icon} size={17} fill={on} /> : o.texto}
          </button>
        );
      })}
    </div>
  );
}

/* La placa como se ve en la calle: amarilla para taxis, blanca para el resto */
function Placa({ placa, taxi }) {
  return (
    <span style={{ display: 'inline-block', padding: '5px 14px', borderRadius: 9, background: taxi ? '#FEE715' : '#fff', color: '#000', border: '2.5px solid #000', font: "800 20px 'IBM Plex Mono',monospace", letterSpacing: '.12em', boxShadow: '0 3px 8px rgba(0,0,0,.18)' }}>{placa}</span>
  );
}

function CuentaContent() {
  const rol = useRol();
  const { profile, courierProfile, signOut } = useCourierSession();
  const { isDemo } = useAppMode();
  const { theme, changeTheme } = useTheme();
  const { idioma, cambiarIdioma, t } = useIdioma();

  const [docs, setDocs] = useState([]);
  const [vehicle, setVehicle] = useState(null);
  const [perfil, setPerfil] = useState(courierProfile);
  const [hoja, setHoja] = useState(null);
  const [docAbierto, setDocAbierto] = useState(null);
  const courierId = courierProfile?.id;

  useEffect(() => { setPerfil(courierProfile); }, [courierProfile]);

  const recargar = useCallback(async () => {
    if (isDemo) { setDocs(DEMO_DOCS); setVehicle(DEMO_VEHICLE); return; }
    if (!courierId) return;
    const [d, v] = await Promise.all([fetchDocumentos(courierId), fetchVehiculo(courierId)]);
    setDocs(d);
    setVehicle(v);
  }, [courierId, isDemo]);
  useEffect(() => { recargar(); }, [recargar]);

  const aprobados = docs.filter((d) => d.status === 'approved').length;
  const porVencer = docs.find((d) => d.status === 'expiring_soon');
  const rechazado = docs.find((d) => d.status === 'rejected');
  const faltantes = DOCS.length - docs.length;
  const inits = ((profile?.first_name?.[0] || 'D') + (profile?.last_name?.[0] || '')).toUpperCase();

  // Perfil completo: vehículo, documentos, cuenta de retiros y horario
  const pasos = [
    { ok: !!vehicle, t: 'Registra tu vehículo' },
    { ok: aprobados === DOCS.length, t: `Documentos aprobados (${aprobados}/${DOCS.length})` },
    { ok: !!perfil?.payout_account, t: 'Agrega tu cuenta de retiros' },
    { ok: !!perfil?.preferred_schedule, t: 'Elige tu horario' },
  ];
  const pct = Math.round((pasos.filter((p) => p.ok).length / pasos.length) * 100);

  const vehTipo = VEHICULOS.find((v) => v.id === vehicle?.vehicle_type);
  const cuentaLabel = perfil?.payout_account ? `${METODOS_RETIRO.find((m) => m.id === perfil.payout_method)?.label || ''} ${perfil.payout_account}`.trim() : 'Sin registrar';
  const horarioLabel = perfil?.preferred_schedule ? (HORARIOS.find((h) => h.id === perfil.preferred_schedule)?.id || perfil.preferred_schedule) : 'Sin definir';
  const abrir = (cual) => { if (!isDemo) setHoja(cual); };
  const abrirSoporte = () => window.open(enlaceSoporte(perfil, `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim()), '_blank', 'noopener');

  return (
    <>
      <Pantalla>
        <Hero rol={rol} titulo={`${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || 'Mi cuenta'} sub={profile?.phone_number} imagen={false} alto={58}
          derecha={<span style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => cambiarIdioma(idioma === 'es' ? 'en' : 'es')} aria-label="Idioma" style={{ height: 32, minWidth: 36, padding: '0 9px', borderRadius: 10, background: 'rgba(255,255,255,.2)', font: '800 11.5px Manrope,sans-serif', color: '#fff' }}>{idioma.toUpperCase()}</button>
            <button onClick={() => changeTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Tema" style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={17} fill color="#fff" /></button>
          </span>}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 18 }}>
            <span style={{ position: 'relative', width: 74, height: 74, flex: 'none' }}>
              <svg width="74" height="74" viewBox="0 0 74 74" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
                <circle cx="37" cy="37" r="33" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="5" />
                <circle cx="37" cy="37" r="33" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(pct / 100) * 207.3} 207.3`} style={{ transition: 'stroke-dasharray .8s ease' }} />
              </svg>
              <span style={{ position: 'absolute', inset: 9, borderRadius: '50%', background: 'rgba(255,255,255,.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 20px Manrope,sans-serif' }}>{inits}</span>
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ font: '800 15px Manrope,sans-serif' }}>Perfil al {pct}%</div>
              <div style={{ font: '500 12.5px/1.4 Manrope,sans-serif', opacity: 0.88, marginTop: 2 }}>{pct === 100 ? 'Todo en orden: ya puedes recibir pedidos.' : 'Complétalo para recibir más pedidos.'}</div>
            </div>
          </div>
        </Hero>

        <div style={{ padding: '0 16px' }}>
          {/* Calificación y trayectoria */}
          <Tarjeta sube style={{ padding: '16px 8px' }}>
            <div style={{ display: 'flex' }}>
              {[
                { icono: 'star', v: Number(perfil?.rating || 5).toFixed(1), l: 'Calificación' },
                { icono: rol.tipo === 'placa_blanca' ? 'airport_shuttle' : 'task_alt', v: perfil?.total_deliveries || 0, l: rol.trabajo[0].toUpperCase() + rol.trabajo.slice(1) },
                { icono: 'verified_user', v: `${aprobados}/${DOCS.length}`, l: 'Documentos' },
              ].map((k, i) => (
                <div key={k.l} style={{ flex: 1, textAlign: 'center', borderLeft: i ? '1px solid var(--outline-variant)' : 'none' }}>
                  <Icon name={k.icono} size={20} fill color={rol.acento} />
                  <div className="num" style={{ font: '800 21px Manrope,sans-serif', letterSpacing: '-.03em', marginTop: 4 }}>{k.v}</div>
                  <div style={{ font: '600 11.5px Manrope,sans-serif', color: 'var(--on-surface-variant)', marginTop: 1 }}>{k.l}</div>
                </div>
              ))}
            </div>
          </Tarjeta>

          {pct < 100 && (
            <Tarjeta>
              <div style={{ font: '800 15px Manrope,sans-serif', marginBottom: 12 }}>Completa tu perfil</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {pasos.map((p) => (
                  <div key={p.t} style={{ display: 'flex', alignItems: 'center', gap: 11, font: `${p.ok ? 500 : 700} 13.5px Manrope,sans-serif`, color: p.ok ? 'var(--on-surface-variant)' : 'var(--on-surface)' }}>
                    <span style={{ width: 24, height: 24, borderRadius: '50%', background: p.ok ? rol.acento : 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                      <Icon name={p.ok ? 'check' : 'radio_button_unchecked'} size={15} fill color={p.ok ? '#fff' : 'var(--outline)'} />
                    </span>
                    <span style={{ textDecoration: p.ok ? 'line-through' : 'none' }}>{p.t}</span>
                  </div>
                ))}
              </div>
            </Tarjeta>
          )}
        </div>

        {/* Vehículo */}
        <Seccion titulo="Mi vehículo">
          <button type="button" onClick={() => abrir('vehiculo')} className="dx-toque" style={{ display: 'block', width: '100%', textAlign: 'left', color: 'inherit' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, borderRadius: 26, background: rol.gradiente, color: '#fff', position: 'relative', overflow: 'hidden' }}>
              <div aria-hidden style={{ position: 'absolute', right: -40, top: -50, width: 170, height: 170, borderRadius: '50%', background: 'rgba(255,255,255,.14)' }} />
              <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
                {vehicle ? (
                  <>
                    <div style={{ font: '700 11px Manrope,sans-serif', letterSpacing: '.1em', opacity: 0.85 }}>{(vehTipo?.label || vehicle.vehicle_type || '').toUpperCase()}</div>
                    <div style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-.03em', margin: '4px 0 10px' }}>{[vehicle.make, vehicle.model].filter(Boolean).join(' ') || 'Tu vehículo'}</div>
                    {vehicle.plate && <Placa placa={vehicle.plate} taxi={vehicle.vehicle_type === 'taxi'} />}
                  </>
                ) : (
                  <>
                    <div style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-.03em' }}>Registra tu vehículo</div>
                    <div style={{ font: '500 12.5px/1.45 Manrope,sans-serif', opacity: 0.88, marginTop: 4 }}>Placa, marca y modelo. Lo necesitas para recibir pedidos.</div>
                  </>
                )}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={rol.img} alt="" width={96} height={96} style={{ position: 'relative', width: 96, height: 96, objectFit: 'contain', flex: 'none', filter: 'drop-shadow(0 12px 12px rgba(0,0,0,.3))' }} />
            </div>
          </button>
        </Seccion>

        {/* Documentos */}
        <Seccion titulo="Documentos" derecha={<span style={{ font: '800 12.5px Manrope,sans-serif', color: aprobados === DOCS.length ? '#16a34a' : 'var(--on-surface-variant)' }}>{aprobados} de {DOCS.length} aprobados</span>}>
          <Tarjeta style={{ marginTop: 0, padding: '6px 16px 10px' }}>
            <div style={{ height: 6, borderRadius: 99, background: 'var(--surface-container)', margin: '10px 0 4px', overflow: 'hidden' }}>
              <div style={{ width: `${(aprobados / DOCS.length) * 100}%`, height: '100%', background: rol.acento, borderRadius: 99, transition: 'width .6s ease' }} />
            </div>
            {DOCS.map((d, i) => {
              const doc = docs.find((x) => x.doc_type === d.type);
              const st = DOC_STATUS[doc ? doc.status : 'falta'];
              return (
                <FilaPro
                  key={d.type} icono={d.icon} color={doc ? st.color : 'var(--outline)'} titulo={d.label}
                  detalle={doc?.expires_at ? `Vence el ${new Date(`${doc.expires_at}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}` : doc ? undefined : 'Toca para subirlo'}
                  derecha={doc
                    ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 99, background: `${st.color}1f`, font: '800 11px Manrope,sans-serif', color: st.color }}><Icon name={st.icon} size={14} fill color={st.color} />{st.label}</span>
                    : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 13px', borderRadius: 99, background: rol.acento, color: '#fff', font: '800 12px Manrope,sans-serif' }}><Icon name="upload" size={15} fill color="#fff" />Subir</span>}
                  onClick={() => !isDemo && setDocAbierto(d)} ultima={i === DOCS.length - 1}
                />
              );
            })}
          </Tarjeta>
          {(porVencer || rechazado || faltantes > 0) && (
            <div style={{ marginTop: 10 }}>
              <Aviso tipo={rechazado ? 'error' : 'aviso'}>
                {rechazado ? `Tu ${DOCS.find((d) => d.type === rechazado.doc_type)?.label} fue rechazada. Tócala para subirla otra vez.` : porVencer ? `Tu ${DOCS.find((d) => d.type === porVencer.doc_type)?.label} vence pronto. Súbela actualizada para no quedar inactivo.` : `Te faltan ${faltantes} ${faltantes === 1 ? 'documento' : 'documentos'}. Con todos aprobados te llegan más pedidos.`}
              </Aviso>
            </div>
          )}
        </Seccion>

        {/* Preferencias */}
        <Seccion titulo="Preferencias">
          <Tarjeta style={{ marginTop: 0, padding: '4px 16px' }}>
            <FilaPro icono="account_balance" color={rol.acento} titulo="Cuenta para retiros" detalle={cuentaLabel} derecha={<Icon name="chevron_right" size={20} color="var(--outline)" />} onClick={() => abrir('retiro')} />
            <FilaPro icono="map" color={rol.acento} titulo="Zona de trabajo" detalle={perfil?.work_zone || 'Centro'} derecha={<Icon name="chevron_right" size={20} color="var(--outline)" />} onClick={() => abrir('preferencias')} />
            <FilaPro icono="schedule" color={rol.acento} titulo="Horario" detalle={horarioLabel} derecha={<Icon name="chevron_right" size={20} color="var(--outline)" />} onClick={() => abrir('preferencias')} ultima />
          </Tarjeta>
        </Seccion>

        <Seccion titulo="Ayuda y ajustes">
          <Tarjeta style={{ marginTop: 0, padding: '4px 16px' }}>
            <FilaPro icono="support_agent" color="#16a34a" titulo="Soporte Domix" detalle="Escríbenos por WhatsApp" derecha={<Icon name="open_in_new" size={18} color="var(--outline)" />} onClick={abrirSoporte} />
            <FilaPro icono={theme === 'dark' ? 'dark_mode' : 'light_mode'} color={rol.acento} titulo="Apariencia" derecha={<Seg valor={theme} onChange={changeTheme} opciones={[{ id: 'light', icon: 'light_mode', label: 'Claro' }, { id: 'dark', icon: 'dark_mode', label: 'Oscuro' }]} />} />
            <FilaPro icono="translate" color={rol.acento} titulo="Idioma" derecha={<Seg valor={idioma} onChange={cambiarIdioma} opciones={[{ id: 'es', texto: 'ES', label: 'Español' }, { id: 'en', texto: 'EN', label: 'English' }]} />} ultima />
          </Tarjeta>

          <button type="button" onClick={signOut} className="dx-toque" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', height: 52, marginTop: 14, borderRadius: 18, border: '1.5px solid var(--outline-variant)', font: '800 14px Manrope,sans-serif', color: 'var(--error)' }}>
            <Icon name="logout" size={19} fill /> Cerrar sesión
          </button>
          <div style={{ textAlign: 'center', font: '500 11px Manrope,sans-serif', color: 'var(--on-surface-variant)', margin: '16px 0 4px' }}>DomiX Conductores · Mensajería &amp; Logística · Buenaventura</div>
        </Seccion>
      </Pantalla>

      <HojaDocumento abierta={!!docAbierto} doc={docAbierto} actual={docs.find((x) => x.doc_type === docAbierto?.type)} courierId={courierId} onClose={() => setDocAbierto(null)} onGuardado={recargar} />
      <HojaVehiculo abierta={hoja === 'vehiculo'} actual={vehicle} courierId={courierId} onClose={() => setHoja(null)} onGuardado={setVehicle} />
      <HojaPreferencias abierta={hoja === 'preferencias'} perfil={perfil} courierId={courierId} onClose={() => setHoja(null)} onGuardado={setPerfil} />
      <HojaCuentaRetiro abierta={hoja === 'retiro'} perfil={perfil} courierId={courierId} onClose={() => setHoja(null)} onGuardado={setPerfil} />

      <BottomNav />
    </>
  );
}

export default function CuentaPage() {
  return <RequireSession><CuentaContent /></RequireSession>;
}
