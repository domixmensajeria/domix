'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '../../components/BottomNav';
import { Icon, Row, Field, Button, Pill, SectionTitle } from '../../components/ui';
import { useClientSession } from '../../context/ClientSessionProvider';
import { useTheme } from '../../context/ThemeProvider';
import { useIdioma } from '../../context/IdiomaProvider';
import { olvidarDispositivo, leerDispositivo } from '../../lib/verificacion';
import { notificationPermission, requestNotificationPermission } from '../../lib/notify';

const WHATSAPP = 'https://wa.me/573157924906';

/* Dos opciones de tema y dos de idioma. En ambos casos se quitó el
   "automático": un ajuste que decide solo no se puede comprobar de un
   vistazo, y la gente lo tocaba dos veces creyendo que no funcionaba. */
const TEMAS = [
  { id: 'light', clave: 'claro', icon: 'light_mode' },
  { id: 'dark', clave: 'oscuro', icon: 'dark_mode' },
];

const IDIOMAS = [
  { id: 'es', clave: 'espanol', corto: 'ES' },
  { id: 'en', clave: 'ingles', corto: 'EN' },
];

/* Selector de dos posiciones, el mismo dibujo para tema e idioma: la
   pantalla se lee más rápido cuando dos ajustes parecidos se ven igual. */
function Duo({ opciones, valor, onChange, render }) {
  return (
    <div style={{ display: 'flex', gap: 9 }}>
      {opciones.map((o) => {
        const on = valor === o.id;
        return (
          <button
            key={o.id}
            className="dx-toque"
            onClick={() => onChange(o.id)}
            style={{
              flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '16px 8px',
              borderRadius: 15, font: '700 13px Manrope,sans-serif',
              background: on ? 'var(--inv)' : 'var(--sf)',
              color: on ? 'var(--invtx)' : 'var(--tx)',
              transition: 'background .2s var(--ease), color .2s var(--ease)',
            }}
          >
            {render(o, on)}
          </button>
        );
      })}
    </div>
  );
}

export default function CuentaPage() {
  const router = useRouter();
  const { client, saveClient, clearClient } = useClientSession();
  const { theme, changeTheme } = useTheme();
  const { idioma, cambiarIdioma, t } = useIdioma();

  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [saved, setSaved] = useState(false);
  const [perm, setPerm] = useState('default');

  useEffect(() => {
    setForm({ name: client?.name || '', phone: client?.phone || '', email: client?.email || '' });
    setPerm(notificationPermission());
  }, [client]);

  const guardar = (e) => {
    e.preventDefault();
    saveClient({ name: form.name, phone: form.phone, email: form.email });
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  const entra = (n) => ({ animation: `dxSube .34s cubic-bezier(.2,.8,.2,1) ${n * 45}ms both` });

  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: '10px 0 104px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 18px', ...entra(0) }}>
          <div style={{ font: '800 26px Manrope,sans-serif', letterSpacing: '-.035em' }}>{t('cuenta.titulo')}</div>
        </div>

        <div style={{ padding: '0 16px 22px', ...entra(1) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 17, borderRadius: 18, background: 'var(--sf)' }}>
            <span style={{ width: 54, height: 54, borderRadius: '50%', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 19px Manrope,sans-serif', flex: 'none', boxShadow: 'var(--sh2)' }}>
              {(client?.name?.[0] || 'D').toUpperCase()}
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', font: '800 17px Manrope,sans-serif', letterSpacing: '-.02em' }}>
                {client?.name || t('cuenta.sinNombre')}
              </span>
              <span style={{ display: 'block', font: '500 12.5px/1.4 Manrope,sans-serif', color: 'var(--mu)', marginTop: 3 }}>
                {client?.phone || t('cuenta.subtitulo')}
              </span>
            </span>
          </div>
        </div>

        <div style={entra(2)}>
          <SectionTitle>{t('cuenta.misDatos')}</SectionTitle>
          <form onSubmit={guardar} style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 26 }}>
            <Field
              label={t('cuenta.nombre')} icon="person"
              placeholder={t('cuenta.nombre')}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Field
              label={t('cuenta.celular')} icon="call" type="tel"
              placeholder="315 792 4906"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />

            <Field
              label="Correo electrónico (opcional)" icon="mail" type="email"
              placeholder="cliente@correo.com"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
            <div style={{ font: '500 11.5px/1.5 Manrope,sans-serif', color: 'var(--mu)', marginTop: -4, paddingLeft: 3 }}>
              Con tu correo te enviamos el recibo de cada viaje, con recorrido, tiempo y precio.
            </div>

            <Button type="submit" variant={saved ? 'green' : 'solid'} icon={saved ? 'check' : 'save'}>
              {saved ? t('comun.listo') : t('comun.guardar')}
            </Button>
            <div style={{ font: '500 11.5px/1.5 Manrope,sans-serif', color: 'var(--mu)', textAlign: 'center' }}>
              {t('cuenta.privacidad')}
            </div>
          </form>
        </div>

        <div style={entra(3)}>
          <SectionTitle>{t('cuenta.apariencia')}</SectionTitle>
          <div style={{ padding: '0 16px', marginBottom: 26 }}>
            <Duo
              opciones={TEMAS}
              valor={theme}
              onChange={changeTheme}
              render={(o, on) => (<><Icon name={o.icon} size={21} fill={on} />{t(`cuenta.${o.clave}`)}</>)}
            />
          </div>
        </div>

        <div style={entra(4)}>
          <SectionTitle>{t('cuenta.idioma')}</SectionTitle>
          <div style={{ padding: '0 16px', marginBottom: 26 }}>
            <Duo
              opciones={IDIOMAS}
              valor={idioma}
              onChange={cambiarIdioma}
              render={(o, on) => (
                <>
                  <span style={{ font: '800 15px Manrope,sans-serif', letterSpacing: '.06em', opacity: on ? 1 : 0.55 }}>{o.corto}</span>
                  {t(`cuenta.${o.clave}`)}
                </>
              )}
            />
          </div>
        </div>

        {/* Conductores y repartidores entran por su propia app, sin escribir la dirección */}
        <div style={{ padding: '0 16px 24px', ...entra(5) }}>
          <div style={{ borderRadius: 20, background: 'var(--inv)', color: 'var(--invtx)', padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 46, height: 46, borderRadius: 14, background: 'rgba(255,255,255,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                <Icon name="two_wheeler" size={24} fill color="var(--invtx)" />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', font: '800 16px Manrope,sans-serif', letterSpacing: '-.02em' }}>¿Eres conductor o repartidor?</span>
                <span style={{ display: 'block', font: '500 12px/1.4 Manrope,sans-serif', opacity: 0.7, marginTop: 2 }}>Taxi, placa blanca, motorratón, camioneta de platón, moto o bici.</span>
              </span>
            </div>
            <div style={{ display: 'flex', gap: 9, marginTop: 14 }}>
              <a href="https://app.domixmensajeria.com" style={{ flex: 1, textDecoration: 'none' }}>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, height: 46, borderRadius: 13, background: 'var(--green)', color: '#fff', font: '800 13.5px Manrope,sans-serif' }}>
                  <Icon name="login" size={18} fill color="#fff" /> Iniciar sesión
                </span>
              </a>
              <a href="https://app.domixmensajeria.com/registro" style={{ flex: 1, textDecoration: 'none' }}>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, height: 46, borderRadius: 13, background: 'rgba(255,255,255,.14)', color: 'var(--invtx)', font: '800 13.5px Manrope,sans-serif' }}>
                  <Icon name="how_to_reg" size={18} fill color="var(--invtx)" /> Inscribirme
                </span>
              </a>
            </div>
          </div>
        </div>

        <div style={entra(5)}>
          <SectionTitle>{t('cuenta.ayuda')}</SectionTitle>
          <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 24 }}>
            <Row
              icon={perm === 'granted' ? 'notifications_active' : 'notifications_off'}
              iconBg={perm === 'granted' ? 'var(--greenS)' : undefined}
              title={t('seguimiento.titulo')}
              subtitle={t('pedir.celularPista')}
              onClick={async () => setPerm(await requestNotificationPermission())}
              right={perm === 'granted' ? <Pill tone="green" icon="check">{t('comun.listo')}</Pill> : <Pill>{t('comun.continuar')}</Pill>}
            />
            <Row icon="description" title="Términos de uso" subtitle="Cómo funciona el servicio" onClick={() => router.push('/terminos')} right={<Icon name="chevron_right" size={20} color="var(--mu)" />} />
            <Row icon="shield_lock" title="Política de privacidad" subtitle="Cómo cuidamos tus datos" onClick={() => router.push('/privacidad')} right={<Icon name="chevron_right" size={20} color="var(--mu)" />} />
            <a href={WHATSAPP} target="_blank" rel="noreferrer" style={{ color: 'var(--tx)' }}>
              <Row
                icon="support_agent"
                title={t('cuenta.ayuda')}
                subtitle={`${t('cuenta.ayudaSub')} · 315 792 4906`}
                right={<Icon name="open_in_new" size={18} color="var(--mu)" />}
              />
            </a>
          </div>
        </div>

        {client?.phone && leerDispositivo() && (
          <div style={{ padding: '0 16px 14px', ...entra(6) }}>
            <div style={{ display: 'flex', gap: 11, alignItems: 'center', padding: 14, borderRadius: 16, background: 'var(--greenS)', color: 'var(--green)', font: '700 12.5px/1.4 Manrope,sans-serif' }}>
              <Icon name='verified_user' size={20} fill /> Celular verificado en este dispositivo. Tu historial te acompaña en cualquier aparato donde verifiques este número.
            </div>
          </div>
        )}

        {client?.phone && (
          <div style={{ padding: '0 16px', ...entra(6) }}>
            <Button variant="outline" icon="delete" onClick={async () => { await olvidarDispositivo(); clearClient(); router.push('/'); }} style={{ color: 'var(--red)' }}>
              {t('cuenta.borrar')}
            </Button>
          </div>
        )}

        <div style={{ textAlign: 'center', font: '500 11px Manrope,sans-serif', color: 'var(--mu)', marginTop: 26 }}>
          {t('cuenta.acercaDe')}
        </div>
      </div>

      <BottomNav />
    </>
  );
}
