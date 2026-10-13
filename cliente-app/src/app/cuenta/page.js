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

/* Cuenta, en tres bloques: quién eres, cómo se ve, y lo demás.
   Cada ajuste cabe en una sola fila; los datos solo se abren si se quieren editar. */

/* Interruptor de dos posiciones dentro de una fila (tema e idioma) */
function Seg({ opciones, valor, onChange }) {
  return (
    <div style={{ display: 'flex', padding: 3, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--bd)' }}>
      {opciones.map((o) => {
        const on = valor === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-label={o.label}
            aria-pressed={on}
            onClick={() => onChange(o.id)}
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

/* Fila de lista: icono, título, algo a la derecha. Sin tarjetas sueltas. */
function Fila({ icon, titulo, sub, derecha, onClick, href, ultima }) {
  const cuerpo = (
    <span style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '13px 15px', minHeight: 56, borderBottom: ultima ? 'none' : '1px solid var(--bd)', width: '100%', textAlign: 'left' }}>
      <span style={{ width: 34, height: 34, borderRadius: 11, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
        <Icon name={icon} size={19} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', font: '700 14px Manrope,sans-serif', letterSpacing: '-.01em' }}>{titulo}</span>
        {sub && <span style={{ display: 'block', font: '500 11.5px/1.35 Manrope,sans-serif', color: 'var(--mu)', marginTop: 1 }}>{sub}</span>}
      </span>
      {derecha}
    </span>
  );
  if (href) return <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="dx-toque" style={{ display: 'block', color: 'var(--tx)' }}>{cuerpo}</a>;
  if (onClick) return <button type="button" onClick={onClick} className="dx-toque" style={{ display: 'block', width: '100%', color: 'var(--tx)' }}>{cuerpo}</button>;
  return <div>{cuerpo}</div>;
}

const Grupo = ({ children, style }) => (
  <div style={{ borderRadius: 20, background: 'var(--sf)', overflow: 'hidden', ...style }}>{children}</div>
);
const flecha = <Icon name="chevron_right" size={19} color="var(--mu)" />;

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

  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: '10px 16px 104px' }}>
        <div style={{ font: '800 26px Manrope,sans-serif', letterSpacing: '-.035em', padding: '0 0 16px', ...entra(0) }}>{t('cuenta.titulo')}</div>

        {/* Quién eres */}
        <Grupo style={{ marginBottom: 14, ...entra(1) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16 }}>
            <span style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--inv)', color: 'var(--invtx)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 19px Manrope,sans-serif', flex: 'none' }}>
              {(client?.name?.[0] || 'D').toUpperCase()}
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, font: '800 17px Manrope,sans-serif', letterSpacing: '-.02em' }}>
                <span style={{ minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{client?.name || t('cuenta.sinNombre')}</span>
                {verificado && <Icon name="verified" size={17} fill color="var(--green)" />}
              </span>
              <span style={{ display: 'block', font: '500 12.5px/1.4 Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>
                {client?.phone || t('cuenta.subtitulo')}
              </span>
            </span>
            <button type="button" onClick={() => setEditando((x) => !x)} className="dx-toque" style={{ height: 34, padding: '0 14px', borderRadius: 99, background: 'var(--bg)', border: '1px solid var(--bd)', font: '700 12.5px Manrope,sans-serif', flex: 'none' }}>
              {editando ? t('comun.cerrar') : 'Editar'}
            </button>
          </div>

          {editando && (
            <form onSubmit={guardar} style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '4px 16px 16px', animation: 'dxSube .25s cubic-bezier(.2,.8,.2,1) both' }}>
              <Field label={t('cuenta.nombre')} icon="person" placeholder={t('cuenta.nombre')} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              <CampoTelefono label={t('cuenta.celular')} value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} />
              <Field label="Correo para tus recibos (opcional)" icon="mail" type="email" placeholder="cliente@correo.com" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              <Button type="submit" variant={saved ? 'green' : 'solid'} icon={saved ? 'check' : 'save'}>
                {saved ? t('comun.listo') : t('comun.guardar')}
              </Button>
            </form>
          )}
        </Grupo>

        {/* Cómo se ve: tema e idioma en una sola tarjeta */}
        <Grupo style={{ marginBottom: 14, ...entra(2) }}>
          <Fila
            icon={theme === 'dark' ? 'dark_mode' : 'light_mode'} titulo={t('cuenta.apariencia')}
            derecha={<Seg valor={theme} onChange={changeTheme} opciones={[{ id: 'light', icon: 'light_mode', label: t('cuenta.claro') }, { id: 'dark', icon: 'dark_mode', label: t('cuenta.oscuro') }]} />}
          />
          <Fila
            icon="translate" titulo={t('cuenta.idioma')} ultima
            derecha={<Seg valor={idioma} onChange={cambiarIdioma} opciones={[{ id: 'es', texto: 'ES', label: t('cuenta.espanol') }, { id: 'en', texto: 'EN', label: t('cuenta.ingles') }]} />}
          />
        </Grupo>

        {/* Para quien trabaja con Domix: una franja, no un anuncio */}
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 22, padding: '18px 18px 16px', marginBottom: 14, color: '#fff', background: 'linear-gradient(135deg,#16181d 0%,#0b3d2e 100%)', ...entra(3) }}>
          <div aria-hidden style={{ position: 'absolute', right: -34, top: -34, width: 150, height: 150, borderRadius: '50%', background: 'radial-gradient(circle,rgba(74,222,128,.35),transparent 68%)' }} />
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 6, font: '700 10.5px Manrope,sans-serif', letterSpacing: '.14em', opacity: 0.75 }}>
            <Icon name="verified_user" size={14} fill color="#fff" /> PARA CONDUCTORES Y REPARTIDORES
          </div>
          <div style={{ position: 'relative', font: '800 21px/1.2 Manrope,sans-serif', letterSpacing: '-.03em', margin: '9px 0 5px' }}>Trabaja con Domix</div>
          <div style={{ position: 'relative', font: '500 12.5px/1.45 Manrope,sans-serif', opacity: 0.72 }}>Taxi, placa blanca, motorratón, platón, moto o bici. Tú pones el horario.</div>
          <div style={{ position: 'relative', display: 'flex', gap: 9, marginTop: 15 }}>
            <a href={`${APP_REPARTIDOR}/registro`} className="dx-toque" style={{ flex: 1.3, textDecoration: 'none' }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, height: 46, borderRadius: 14, background: '#fff', color: '#0b1f17', font: '800 13.5px Manrope,sans-serif' }}>
                Inscribirme <Icon name="arrow_forward" size={17} color="#0b1f17" />
              </span>
            </a>
            <a href={APP_REPARTIDOR} className="dx-toque" style={{ flex: 1, textDecoration: 'none' }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 46, borderRadius: 14, background: 'rgba(255,255,255,.14)', border: '1px solid rgba(255,255,255,.22)', color: '#fff', font: '800 13.5px Manrope,sans-serif' }}>
                Ya tengo cuenta
              </span>
            </a>
          </div>
        </div>

        {/* Lo demás: una sola lista */}
        <Grupo style={{ marginBottom: 16, ...entra(4) }}>
          <Fila
            icon={perm === 'granted' ? 'notifications_active' : 'notifications_off'} titulo={t('seguimiento.titulo')}
            sub={perm === 'granted' ? 'Activadas' : 'Avisos de tu pedido en el celular'}
            onClick={perm === 'granted' ? undefined : async () => setPerm(await requestNotificationPermission())}
            derecha={perm === 'granted' ? <Icon name="check_circle" size={20} fill color="var(--green)" /> : flecha}
          />
          <Fila icon="support_agent" titulo={t('cuenta.ayuda')} sub="WhatsApp · 315 792 4906" href={WHATSAPP} derecha={<Icon name="open_in_new" size={17} color="var(--mu)" />} />
          <Fila icon="description" titulo="Términos de uso" onClick={() => router.push('/terminos')} derecha={flecha} />
          <Fila icon="shield_lock" titulo="Privacidad" onClick={() => router.push('/privacidad')} derecha={flecha} ultima />
        </Grupo>

        {client?.phone && (
          <button
            type="button"
            onClick={async () => { await olvidarDispositivo(); clearClient(); router.push('/'); }}
            className="dx-toque"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, width: '100%', height: 44, color: 'var(--red)', font: '700 13px Manrope,sans-serif', ...entra(5) }}
          >
            <Icon name="logout" size={18} /> {t('cuenta.borrar')}
          </button>
        )}

        <div style={{ textAlign: 'center', font: '500 11px Manrope,sans-serif', color: 'var(--mu)', marginTop: 12 }}>
          {t('cuenta.acercaDe')}
        </div>
      </div>

      <BottomNav />
    </>
  );
}
