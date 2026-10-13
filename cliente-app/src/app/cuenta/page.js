'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '../../components/BottomNav';
import { Icon, Field, Button } from '../../components/ui';
import CampoTelefono from '../../components/CampoTelefono';
import { useClientSession } from '../../context/ClientSessionProvider';
import { useTheme } from '../../context/ThemeProvider';
import { useIdioma } from '../../context/IdiomaProvider';
import { olvidarDispositivo, leerDispositivo } from '../../lib/verificacion';
import { notificationPermission, requestNotificationPermission } from '../../lib/notify';

const WHATSAPP = 'https://wa.me/573157924906';
const APP_REPARTIDOR = 'https://app.domixmensajeria.com';

/* Cuenta al estilo de las apps de movilidad: nombre grande, cuatro accesos en cuadrícula,
   tarjetas con ilustración y una lista limpia debajo. */

function Seg({ opciones, valor, onChange }) {
  return (
    <div style={{ display: 'flex', padding: 3, borderRadius: 12, background: 'var(--sf)' }}>
      {opciones.map((o) => {
        const on = valor === o.id;
        return (
          <button
            key={o.id} type="button" aria-label={o.label} aria-pressed={on} onClick={() => onChange(o.id)}
            style={{
              minWidth: 40, height: 32, padding: '0 11px', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center',
              font: '800 12px Manrope,sans-serif', letterSpacing: '.04em',
              background: on ? 'var(--inv)' : 'transparent', color: on ? 'var(--invtx)' : 'var(--mu)',
              transition: 'background .2s var(--ease), color .2s var(--ease)',
            }}
          >
            {o.icon ? <Icon name={o.icon} size={17} fill={on} /> : o.texto}
          </button>
        );
      })}
    </div>
  );
}

/* Acceso de la cuadrícula 2×2 */
function Acceso({ icon, texto, onClick, href, punto }) {
  const cuerpo = (
    <span style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 11, height: 58, padding: '0 16px', borderRadius: 16, background: 'var(--sf)', font: '700 15px Manrope,sans-serif', letterSpacing: '-.01em' }}>
      <Icon name={icon} size={21} fill />
      {texto}
      {punto && <span style={{ position: 'absolute', top: 12, right: 14, width: 9, height: 9, borderRadius: '50%', background: 'var(--navy)' }} />}
    </span>
  );
  if (href) return <a href={href} target="_blank" rel="noreferrer" className="dx-toque" style={{ display: 'block', color: 'var(--tx)' }}>{cuerpo}</a>;
  return <button type="button" onClick={onClick} className="dx-toque" style={{ display: 'block', width: '100%', textAlign: 'left', color: 'var(--tx)' }}>{cuerpo}</button>;
}

/* Tarjeta con ilustración a la derecha */
function Promo({ titulo, texto, img, href, onClick, acento }) {
  const cuerpo = (
    <span style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '16px 14px 16px 18px', borderRadius: 18, background: 'var(--sf)', minHeight: 104 }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', font: '800 17px Manrope,sans-serif', letterSpacing: '-.02em' }}>{titulo}</span>
        <span style={{ display: 'block', font: '500 13px/1.45 Manrope,sans-serif', color: 'var(--mu)', marginTop: 4 }}>{texto}</span>
        {acento && <span style={{ display: 'inline-block', marginTop: 8, font: '800 12.5px Manrope,sans-serif', color: 'var(--green)' }}>{acento}</span>}
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt="" width={84} height={84} style={{ width: 84, height: 84, objectFit: 'contain', flex: 'none' }} />
    </span>
  );
  if (href) return <a href={href} className="dx-toque" style={{ display: 'block', color: 'var(--tx)' }}>{cuerpo}</a>;
  return <button type="button" onClick={onClick} className="dx-toque" style={{ display: 'block', width: '100%', textAlign: 'left', color: 'var(--tx)' }}>{cuerpo}</button>;
}

/* Fila de lista sin tarjeta */
function Fila({ icon, titulo, sub, derecha, onClick }) {
  const cuerpo = (
    <span style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '15px 2px', width: '100%', textAlign: 'left' }}>
      <Icon name={icon} size={23} fill />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', font: '700 16.5px Manrope,sans-serif', letterSpacing: '-.015em' }}>{titulo}</span>
        {sub && <span style={{ display: 'block', font: '500 13px/1.4 Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>{sub}</span>}
      </span>
      {derecha}
    </span>
  );
  if (onClick) return <button type="button" onClick={onClick} className="dx-toque" style={{ display: 'block', width: '100%', color: 'var(--tx)' }}>{cuerpo}</button>;
  return <div>{cuerpo}</div>;
}

/* Invitación a conductores y repartidores: tres perfiles, cada uno entra directo a su inscripción */
function TrabajaConDomix() {
  const perfiles = [
    { id: 'taxi', nombre: 'Taxi', frase: 'Carreras en Buenaventura, con el precio a la vista', img: '/assets/svc-carro.webp', color: '#f3b13c' },
    { id: 'placa_blanca', nombre: 'Carro placa blanca', frase: 'Viajes a Cali: $63.000 limpios por pasajero', img: '/assets/svc-hora.webp', color: '#2fbf99' },
    { id: 'moto', nombre: 'Moto · Repartidor', frase: 'Domicilios, mensajería y encomiendas a tu ritmo', img: '/assets/svc-moto.webp', color: '#6aa7ff' },
  ];
  return (
    <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 28, padding: '24px 16px 16px', color: '#fff', background: 'linear-gradient(155deg,#0b0f14 0%,#0a3a2c 62%,#12583f 100%)', boxShadow: '0 22px 50px rgba(8,60,42,.35)' }}>
      <div aria-hidden style={{ position: 'absolute', right: -60, top: -60, width: 230, height: 230, borderRadius: '50%', background: 'radial-gradient(circle,rgba(74,222,128,.5),transparent 68%)' }} />
      <div aria-hidden style={{ position: 'absolute', left: -70, bottom: -90, width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle,rgba(27,79,143,.55),transparent 68%)' }} />
      <div style={{ position: 'relative' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 99, background: 'rgba(255,255,255,.14)', font: '800 10.5px Manrope,sans-serif', letterSpacing: '.12em' }}>
          <Icon name="payments" size={13} fill color="#fff" /> GANA CON DOMIX
        </div>
        <div style={{ font: '800 30px/1.08 Manrope,sans-serif', letterSpacing: '-.045em', margin: '14px 0 8px' }}>Tu vehículo,<br />tu horario, tus ingresos.</div>
        <div style={{ font: '500 14px/1.5 Manrope,sans-serif', opacity: 0.78 }}>Elige cómo quieres trabajar. Te inscribes en 3 minutos y Domix te responde en cerca de 24 horas.</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '18px 0 12px' }}>
          {perfiles.map((p, i) => (
            <a key={p.id} href={`${APP_REPARTIDOR}/registro?tipo=${p.id}`} className="dx-toque" style={{ display: 'block', textDecoration: 'none', color: '#fff', animation: `dxSube .4s cubic-bezier(.2,.8,.2,1) ${i * 70}ms both` }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px 10px 8px', borderRadius: 20, background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.18)', backdropFilter: 'blur(10px)' }}>
                <span style={{ width: 84, height: 70, flex: 'none', borderRadius: 16, background: `radial-gradient(circle at 50% 60%, ${p.color}55, transparent 72%)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.img} alt="" width={80} height={66} style={{ width: 80, height: 66, objectFit: 'contain', filter: 'drop-shadow(0 10px 10px rgba(0,0,0,.45))' }} />
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', font: '800 16px Manrope,sans-serif', letterSpacing: '-.02em' }}>{p.nombre}</span>
                  <span style={{ display: 'block', font: '500 12.5px/1.4 Manrope,sans-serif', opacity: 0.75, marginTop: 2 }}>{p.frase}</span>
                </span>
                <span style={{ width: 36, height: 36, borderRadius: '50%', background: '#fff', color: '#0b0f14', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  <Icon name="arrow_forward" size={18} color="#0b0f14" />
                </span>
              </span>
            </a>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '4px 2px 10px', font: '700 11.5px Manrope,sans-serif', opacity: 0.85 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Icon name="schedule" size={14} fill color="#4ADE80" /> Tú pones el horario</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Icon name="verified_user" size={14} fill color="#4ADE80" /> Cuenta aprobada por Domix</span>
        </div>
        <a href={APP_REPARTIDOR} style={{ display: 'block', textAlign: 'center', font: '700 13px Manrope,sans-serif', color: 'rgba(255,255,255,.85)', padding: '10px 0 2px', borderTop: '1px solid rgba(255,255,255,.14)' }}>¿Ya eres conductor? Iniciar sesión</a>
      </div>
    </div>
  );
}

export default function CuentaPage() {
  const router = useRouter();
  const { client, saveClient, clearClient } = useClientSession();
  const { theme, changeTheme } = useTheme();
  const { idioma, cambiarIdioma, t } = useIdioma();

  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [editando, setEditando] = useState(false);
  const [saved, setSaved] = useState(false);
  const [perm, setPerm] = useState('default');
  const [verificado, setVerificado] = useState(false);

  useEffect(() => {
    setForm({ name: client?.name || '', phone: client?.phone || '', email: client?.email || '' });
    setPerm(notificationPermission());
    setVerificado(!!(client?.phone && leerDispositivo()));
  }, [client]);

  const guardar = (e) => {
    e.preventDefault();
    saveClient({ name: form.name, phone: form.phone, email: form.email });
    setSaved(true);
    setTimeout(() => { setSaved(false); setEditando(false); }, 900);
  };

  const entra = (n) => ({ animation: `dxSube .34s cubic-bezier(.2,.8,.2,1) ${n * 45}ms both` });
  const nombre = client?.name || t('cuenta.sinNombre');

  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: '14px 16px 104px' }}>
        {/* Nombre grande + foto */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, ...entra(0) }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: '800 32px/1.08 Manrope,sans-serif', letterSpacing: '-.04em', overflowWrap: 'anywhere' }}>{nombre}</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 10, padding: '5px 10px', borderRadius: 9, background: 'var(--sf)', font: '700 12.5px Manrope,sans-serif' }}>
              {verificado ? <><Icon name="verified" size={15} fill color="var(--green)" /> Verificado</> : <><Icon name="call" size={14} /> {client?.phone || t('cuenta.subtitulo')}</>}
            </div>
          </div>
          <span style={{ width: 84, height: 84, borderRadius: '50%', background: 'var(--sf)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 30px Manrope,sans-serif', color: 'var(--mu)', flex: 'none' }}>
            {client?.name ? client.name[0].toUpperCase() : <Icon name="person" size={44} fill />}
          </span>
        </div>

        {/* Cuatro accesos */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, margin: '20px 0 16px', ...entra(1) }}>
          <Acceso icon="support_agent" texto="Ayuda" href={WHATSAPP} />
          <Acceso icon="edit" texto="Mis datos" onClick={() => setEditando((x) => !x)} />
          <Acceso icon="shield_lock" texto="Privacidad" onClick={() => router.push('/privacidad')} />
          <Acceso icon={perm === 'granted' ? 'notifications_active' : 'notifications'} texto="Avisos" punto={perm !== 'granted'} onClick={async () => setPerm(await requestNotificationPermission())} />
        </div>

        {editando && (
          <form onSubmit={guardar} style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, borderRadius: 18, background: 'var(--sf)', marginBottom: 16, animation: 'dxSube .25s cubic-bezier(.2,.8,.2,1) both' }}>
            <Field label={t('cuenta.nombre')} icon="person" placeholder={t('cuenta.nombre')} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            <CampoTelefono label={t('cuenta.celular')} value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} />
            <Field label="Correo para tus recibos (opcional)" icon="mail" type="email" placeholder="cliente@correo.com" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            <Button type="submit" variant={saved ? 'green' : 'solid'} icon={saved ? 'check' : 'save'}>
              {saved ? t('comun.listo') : t('comun.guardar')}
            </Button>
          </form>
        )}

        {/* Tarjetas con ilustración */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12, ...entra(2) }}>
          <Promo titulo="Viajes a Cali" texto="Reserva tu puesto en van, con ticket QR." img="/assets/svc-reserva.webp" onClick={() => router.push('/cali')} />
          <TrabajaConDomix />
        </div>


        {/* Lista limpia */}
        <div style={entra(4)}>
          <Fila
            icon={theme === 'dark' ? 'dark_mode' : 'light_mode'} titulo={t('cuenta.apariencia')}
            derecha={<Seg valor={theme} onChange={changeTheme} opciones={[{ id: 'light', icon: 'light_mode', label: t('cuenta.claro') }, { id: 'dark', icon: 'dark_mode', label: t('cuenta.oscuro') }]} />}
          />
          <Fila
            icon="translate" titulo={t('cuenta.idioma')}
            derecha={<Seg valor={idioma} onChange={cambiarIdioma} opciones={[{ id: 'es', texto: 'ES', label: t('cuenta.espanol') }, { id: 'en', texto: 'EN', label: t('cuenta.ingles') }]} />}
          />
          <Fila icon="description" titulo="Términos de uso" onClick={() => router.push('/terminos')} />
          {client?.phone && (
            <Fila
              icon="logout" titulo={t('cuenta.borrar')}
              onClick={async () => { await olvidarDispositivo(); clearClient(); router.push('/'); }}
            />
          )}
        </div>

        <div style={{ textAlign: 'center', font: '500 11px Manrope,sans-serif', color: 'var(--mu)', marginTop: 14 }}>
          {t('cuenta.acercaDe')}
        </div>
      </div>

      <BottomNav />
    </>
  );
}
