'use client';

import { useEffect, useState, useCallback } from 'react';
import TopBar from '../../components/TopBar';
import GuiaSeccion from '../../components/GuiaSeccion';
import { Icon, Card, CardTitle, Overline, Button, Chip, Switch } from '../../components/ui';
import { useTheme } from '../../context/ThemeProvider';
import { useIdioma } from '../../context/IdiomaProvider';
import { useOps } from '../../context/OpsProvider';
import { assignCourierPassword } from '../../lib/ops';
import { supabase } from '../../lib/supabaseClient';
import { notificationPermission, requestNotificationPermission } from '../../lib/notify';

const ROLES = [
  { id: 'admin', label: 'Administrador', icon: 'shield_person', desc: 'Control total: tarifas, sedes, billeteras, repartidores y pagos.', color: 'var(--primary-container)', fg: 'var(--on-primary-container)' },
  { id: 'coordinador', label: 'Coordinador', icon: 'headset_mic', desc: 'Opera pedidos, Viajes a Cali, WhatsApp IA y Entrega Masiva. Sin acceso a finanzas ni tarifas.', color: 'var(--tertiary-container)', fg: 'var(--on-tertiary-container)' },
  { id: 'courier', label: 'Repartidor', icon: 'two_wheeler', desc: 'Solo su app: ve sus pedidos, su ruta y sus ganancias.', color: 'var(--secondary-container)', fg: 'var(--on-secondary-container)' },
];

const TEMAS = [
  { id: 'light', label: 'Claro', icon: 'light_mode' },
  { id: 'dark', label: 'Oscuro', icon: 'dark_mode' },
];

export default function EquipoPage() {
  const { theme, changeTheme } = useTheme();
  const { idioma, cambiarIdioma, t: tr } = useIdioma();
  const { couriers, isDemo } = useOps();
  const [perm, setPerm] = useState('default');
  const [sound, setSound] = useState(true);
  const [panelUsers, setPanelUsers] = useState([]);
  const [form, setForm] = useState({ nombre: '', apellido: '', celular: '', correo: '', clave: '', rol: 'coordinador' });
  const [creando, setCreando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const cargarEquipo = useCallback(async () => {
    if (isDemo) return;
    const { data } = await supabase.rpc('listar_equipo_panel');
    if (Array.isArray(data)) setPanelUsers(data);
  }, [isDemo]);

  useEffect(() => {
    setPerm(notificationPermission());
    cargarEquipo();
  }, [cargarEquipo]);

  const crearCoordinador = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim() || (!form.celular.trim() && !form.correo.trim()) || form.clave.length < 6) {
      return setFeedback({ ok: false, texto: 'Ingresa nombre, celular o correo y una clave de mínimo 6 caracteres.' });
    }
    setCreando(true);
    setFeedback(null);
    const { data, error } = await supabase.rpc('crear_cuenta_panel', {
      p_nombre: form.nombre.trim(),
      p_apellido: form.apellido.trim(),
      p_celular: form.celular.trim(),
      p_correo: form.correo.trim() || null,
      p_clave: form.clave,
      p_rol: form.rol,
    });
    setCreando(false);
    if (error || data?.ok === false) {
      return setFeedback({ ok: false, texto: data?.error || error?.message || 'No se pudo crear la cuenta.' });
    }
    setFeedback({ ok: true, texto: `Cuenta ${form.rol === 'admin' ? 'Administrador' : 'Coordinador'} creada para ${form.nombre}.` });
    setForm({ nombre: '', apellido: '', celular: '', correo: '', clave: '', rol: 'coordinador' });
    cargarEquipo();
  };

  const toggleActivo = async (u) => {
    await supabase.rpc('toggle_usuario_panel', { p_profile_id: u.id, p_activo: !u.is_active });
    cargarEquipo();
  };

  const countAdmins = panelUsers.filter((u) => u.role === 'admin' && u.is_active).length || 1;
  const countCoords = panelUsers.filter((u) => (u.role === 'coordinador' || u.role === 'despachador') && u.is_active).length;

  return (
    <>
      <TopBar title="Seguridad y equipo" subtitle="Quién entra al panel, cuentas de Coordinador, apariencia y alertas" />

      <div className="dx-content sb" style={{ animation: 'trFade .3s ease' }}>
        <GuiaSeccion
          id="equipo"
          tono="navy"
          titulo="Quién entra y qué puede tocar"
          frase="Cada persona ve solo lo suyo. El Coordinador opera pedidos, Cali, WhatsApp y Entrega masiva sin ver finanzas ni tarifas; el repartidor solo ve su app."
          puntos={[{ i: 'shield_person', t: 'Por rol', s: 'Administrador, coordinador, repartidor' }, { i: 'dark_mode', t: 'Apariencia', s: 'Claro, oscuro o automático' }, { i: 'notifications_active', t: 'Alertas', s: 'Para no perderse un pedido' }]}
        />


      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 16, alignItems: 'start' }}>
        <Card style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 15, fontWeight: 800 }}>Roles y permisos</span>
            <Chip icon="workspace_premium" bg="var(--tertiary-container)" color="var(--on-tertiary-container)">PRO</Chip>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--on-surface-variant)', marginTop: 5, lineHeight: 1.5 }}>
            Cada persona ve solo lo que necesita para su trabajo.
          </div>

          <div style={{ marginTop: 16 }}>
            {ROLES.map((r, i) => {
              const count = r.id === 'courier' ? couriers.length : r.id === 'admin' ? countAdmins : countCoords;
              return (
                <div key={r.id} style={{ display: 'flex', gap: 13, padding: '14px 0', borderTop: i ? '1px solid var(--outline-variant)' : 'none' }}>
                  <span style={{ width: 42, height: 42, borderRadius: 'var(--sh-sm)', background: r.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                    <Icon name={r.icon} size={21} fill color={r.fg} />
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 13.5, fontWeight: 800 }}>{r.label}</span>
                    <span style={{ display: 'block', fontSize: 11.5, color: 'var(--on-surface-variant)', marginTop: 2, lineHeight: 1.45 }}>{r.desc}</span>
                  </span>
                  <Chip>{count} {count === 1 ? 'persona' : 'personas'}</Chip>
                </div>
              );
            })}
          </div>

          {/* Gestión real de cuentas de Coordinadores y Administradores */}
          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--outline-variant)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>Cuentas de Coordinadores (Practicantes)</div>
                <div style={{ fontSize: 11.5, color: 'var(--on-surface-variant)' }}>Acceso exclusivo a operación (sin pagos, billeteras ni tarifas).</div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <Button
                  variant="ghost"
                  onClick={() => setForm({ nombre: 'Practicante 1', apellido: 'Domix', celular: '', correo: 'coordinador1@domixmensajeria.com', clave: '', rol: 'coordinador' })}
                >
                  Plantilla 1
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setForm({ nombre: 'Practicante 2', apellido: 'Domix', celular: '', correo: 'coordinador2@domixmensajeria.com', clave: '', rol: 'coordinador' })}
                >
                  Plantilla 2
                </Button>
              </div>
            </div>

            {panelUsers.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                {panelUsers.map((u) => {
                  const initials = `${(u.first_name || 'D')[0]}${(u.last_name || '')[0] || ''}`.toUpperCase();
                  const esAdmin = u.role === 'admin';
                  return (
                    <div key={u.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '11px 13px', borderRadius: 14, background: 'var(--sf)', border: '1px solid var(--bd2)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <span style={{
                          width: 34, height: 34, borderRadius: '50%', flex: 'none',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: esAdmin ? 'var(--navyS)' : 'var(--greenS)',
                          color: esAdmin ? 'var(--navy)' : 'var(--green)',
                          font: '800 12px Manrope,sans-serif',
                        }}>
                          {initials}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 13, fontWeight: 800 }}>{u.first_name} {u.last_name}</span>
                            <span style={{
                              fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 99,
                              background: esAdmin ? 'var(--navyS)' : 'var(--amberS)',
                              color: esAdmin ? 'var(--navy)' : 'var(--amber)',
                            }}>
                              {esAdmin ? 'Admin' : 'Coordinador'}
                            </span>
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--mu)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email || u.phone_number}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flex: 'none' }}>
                        <Button
                          variant="ghost"
                          onClick={async () => {
                            const nueva = window.prompt(`Nueva clave para ${u.first_name} (mínimo 6 caracteres):`);
                            if (!nueva || nueva.length < 6) return;
                            const { error } = await assignCourierPassword(u.id, nueva);
                            setFeedback(error ? { ok: false, texto: error.message } : { ok: true, texto: `Clave actualizada para ${u.first_name}.` });
                          }}
                        >
                          Clave
                        </Button>
                        <Button variant={u.is_active ? 'ghost' : 'primary'} onClick={() => toggleActivo(u)}>
                          {u.is_active ? 'Pausar' : 'Activar'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={crearCoordinador} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
              <input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Nombre *" style={{ height: 38, padding: '0 10px', borderRadius: 10, border: '1px solid var(--outline-variant)', background: 'var(--surface)', fontSize: 12.5 }} />
              <input value={form.apellido} onChange={(e) => setForm({ ...form, apellido: e.target.value })} placeholder="Apellido" style={{ height: 38, padding: '0 10px', borderRadius: 10, border: '1px solid var(--outline-variant)', background: 'var(--surface)', fontSize: 12.5 }} />
              <input value={form.celular} onChange={(e) => setForm({ ...form, celular: e.target.value })} placeholder="Celular (ej: 315...)" style={{ height: 38, padding: '0 10px', borderRadius: 10, border: '1px solid var(--outline-variant)', background: 'var(--surface)', fontSize: 12.5 }} />
              <input value={form.correo} onChange={(e) => setForm({ ...form, correo: e.target.value })} placeholder="Correo corporativo" style={{ height: 38, padding: '0 10px', borderRadius: 10, border: '1px solid var(--outline-variant)', background: 'var(--surface)', fontSize: 12.5 }} />
              <input type="password" value={form.clave} onChange={(e) => setForm({ ...form, clave: e.target.value })} placeholder="Clave (mín. 6) *" style={{ height: 38, padding: '0 10px', borderRadius: 10, border: '1px solid var(--outline-variant)', background: 'var(--surface)', fontSize: 12.5 }} />
              <select value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })} style={{ height: 38, padding: '0 10px', borderRadius: 10, border: '1px solid var(--outline-variant)', background: 'var(--surface)', fontSize: 12.5 }}>
                <option value="coordinador">Coordinador</option>
                <option value="admin">Administrador</option>
              </select>
              <Button type="submit" disabled={creando || isDemo} icon="person_add" style={{ gridColumn: '1 / -1', height: 40, justifyContent: 'center' }}>
                {creando ? 'Creando cuenta…' : 'Crear acceso al panel'}
              </Button>
            </form>
            {feedback && (
              <div style={{ marginTop: 8, fontSize: 12, fontWeight: 700, color: feedback.ok ? 'var(--secondary)' : 'var(--error)' }}>
                {feedback.texto}
              </div>
            )}
          </div>
        </Card>

        <div>
          <Card style={{ padding: 20 }}>
            <span style={{ fontSize: 15, fontWeight: 800 }}>Apariencia</span>
            <div style={{ fontSize: 12.5, color: 'var(--on-surface-variant)', marginTop: 5, lineHeight: 1.5 }}>
              Claro para el día, oscuro para la noche. Se recuerda en este navegador.
            </div>
            <div style={{ display: 'flex', gap: 9, marginTop: 16 }}>
              {TEMAS.map((t) => {
                const on = theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => changeTheme(t.id)}
                    style={{
                      flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '16px 10px',
                      borderRadius: 'var(--sh-md)', fontSize: 12.5, fontWeight: 800,
                      background: on ? 'var(--primary)' : 'var(--surface-container)',
                      color: on ? 'var(--on-primary)' : 'var(--on-surface-variant)',
                      border: `1px solid ${on ? 'var(--primary)' : 'var(--outline-variant)'}`,
                      boxShadow: on ? 'var(--elev-2)' : 'none',
                    }}
                  >
                    <Icon name={t.icon} size={22} fill={on} />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Idioma del panel. Los datos (nombres, direcciones, barrios)
              no se traducen nunca: son de Buenaventura y así se quedan. */}
          <Card>
            <CardTitle sub="Para socios o auditores que no leen español.">Idioma</CardTitle>
            <div style={{ display: 'flex', gap: 9, marginTop: 16 }}>
              {[
                { id: 'es', label: 'Español', corto: 'ES' },
                { id: 'en', label: 'English', corto: 'EN' },
              ].map((o) => {
                const on = idioma === o.id;
                return (
                  <button
                    key={o.id}
                    onClick={() => cambiarIdioma(o.id)}
                    style={{
                      flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '16px 10px',
                      borderRadius: 'var(--sh-md)', fontSize: 12.5, fontWeight: 800,
                      background: on ? 'var(--primary)' : 'var(--surface-container)',
                      color: on ? 'var(--on-primary)' : 'var(--on-surface-variant)',
                      border: `1px solid ${on ? 'var(--primary)' : 'var(--outline-variant)'}`,
                    }}
                  >
                    <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: '.06em', opacity: on ? 1 : .6 }}>{o.corto}</span>
                    {o.label}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card style={{ padding: 20, marginTop: 16 }}>
            <span style={{ fontSize: 15, fontWeight: 800 }}>Alertas</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13, marginTop: 16 }}>
              <span style={{ width: 42, height: 42, borderRadius: 'var(--sh-sm)', background: perm === 'granted' ? 'var(--secondary-container)' : 'var(--tertiary-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                <Icon name={perm === 'granted' ? 'notifications_active' : 'notifications_off'} size={21} fill color={perm === 'granted' ? 'var(--on-secondary-container)' : 'var(--on-tertiary-container)'} />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 13.5, fontWeight: 800 }}>Notificaciones del navegador</span>
                <span style={{ display: 'block', fontSize: 11.5, color: 'var(--on-surface-variant)', marginTop: 2, lineHeight: 1.45 }}>
                  Aviso inmediato cuando entra un pedido, aunque el panel esté en otra pestaña.
                </span>
              </span>
              {perm === 'granted'
                ? <Chip icon="check_circle" bg="var(--secondary-container)" color="var(--on-secondary-container)">Activas</Chip>
                : <Button onClick={async () => setPerm(await requestNotificationPermission())} style={{ height: 40, fontSize: 12.5 }}>Activar</Button>}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 13, marginTop: 4, paddingTop: 14, borderTop: '1px solid var(--outline-variant)' }}>
              <span style={{ width: 42, height: 42, borderRadius: 'var(--sh-sm)', background: sound ? 'var(--secondary-container)' : 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                <Icon name={sound ? 'volume_up' : 'volume_off'} size={21} fill color={sound ? 'var(--on-secondary-container)' : 'var(--on-surface-variant)'} />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 13.5, fontWeight: 800 }}>Sonido de pedido nuevo</span>
                <span style={{ display: 'block', fontSize: 11.5, color: 'var(--on-surface-variant)', marginTop: 2 }}>Campanita corta al entrar un servicio.</span>
              </span>
              <span style={{ background: 'var(--surface-high)', borderRadius: 999, padding: 2, display: 'flex' }}>
                <Switch checked={sound} onChange={() => setSound((s) => !s)} />
              </span>
            </div>
          </Card>

          <Card style={{ padding: 20, marginTop: 16 }}>
            <span style={{ fontSize: 15, fontWeight: 800 }}>Soporte Domix</span>
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <a href="https://wa.me/573157924906" target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 13, borderRadius: 'var(--sh-md)', background: 'var(--secondary-container)', color: 'var(--on-secondary-container)' }}>
                <Icon name="chat" size={20} fill />
                <span style={{ flex: 1, fontSize: 13, fontWeight: 800 }}>WhatsApp 315 792 4906</span>
                <Icon name="open_in_new" size={17} />
              </a>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 13, borderRadius: 'var(--sh-md)', background: 'var(--surface-container)' }}>
                <Icon name="menu_book" size={20} color="var(--on-surface-variant)" />
                <span style={{ flex: 1, fontSize: 13, fontWeight: 700 }}>Documentación Domix</span>
                <Chip>Pronto</Chip>
              </div>
            </div>
          </Card>
        </div>
      </div>
      </div>
    </>
  );
}
