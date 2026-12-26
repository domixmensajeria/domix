import { useDomixFeedback } from '@domix/ui';

import { Check, UserPlus } from 'lucide-react';

import { panelActions, usePanelStore } from '../lib/panelStore';

import styles from './AdminEquipo.module.css';

export function AdminEquipo() {
  const store = usePanelStore();
  const { openModal, toast } = useDomixFeedback();

  const openCreatePracticante = () => {
    openModal({
      badge: 'Control de accesos',
      title: 'Crear cuenta de practicante',
      subtitle: 'Acceso operativo a despacho, chat e inbox sin visualización de márgenes ni pagos.',
      fields: [
        {
          name: 'name',
          label: 'Nombre completo',
          placeholder: 'Ej. Andrés Angulo',
          required: true,
        },
        {
          name: 'usuario',
          label: 'Celular (10 dígitos) o correo de acceso',
          placeholder: '3XX XXX XXXX o nombre@domixmensajeria.com',
          required: true,
        },
        {
          name: 'rol',
          label: 'Rol',
          type: 'select',
          defaultValue: 'coordinador',
          options: [
            { value: 'coordinador', label: 'Coordinación (operación diaria)' },
            { value: 'admin', label: 'Administrador (acceso total, incluye pagos)' },
          ],
        },
        {
          name: 'clave',
          label: 'Clave inicial (mínimo 6 caracteres)',
          type: 'password',
          required: true,
        },
      ],
      confirmLabel: 'Crear cuenta',
      onConfirm: async (v) => {
        const created = await panelActions.createTeamMember({
          name: (v.name ?? '').trim(),
          usuario: v.usuario ?? '',
          clave: v.clave ?? '',
          rol: v.rol === 'admin' ? 'admin' : 'coordinador',
        });
        toast(`Cuenta creada. Entra con ${created.usuario}.`, 'success');
      },
    });
  };

  const openChangePassword = (id: string, name: string) => {
    openModal({
      badge: 'Seguridad de sesión',
      title: `Cambiar clave · ${name}`,
      subtitle: 'La nueva contraseña aplica de inmediato en el próximo inicio de sesión.',
      fields: [
        {
          name: 'clave',
          label: 'Nueva clave de acceso',
          type: 'password',
          required: true,
        },
      ],
      confirmLabel: 'Actualizar clave',
      onConfirm: async (v) => {
        await panelActions.changeTeamPassword(id, (v.clave ?? '').trim());
        toast(`Clave actualizada para ${name}.`, 'success');
      },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <main className={styles.s18}>
            <header className={styles.s19}>
              <h1 className={styles.s20}>Equipo y roles</h1>
              <button type="button" onClick={openCreatePracticante} className={styles.s21}>
                <UserPlus
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span>Crear cuenta de practicante</span>
              </button>
            </header>
            <section>
              <div className={styles.s22}>
                <table className={['t', styles.s23].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s24}>
                        Persona
                      </th>
                      <th scope="col" className={styles.s25}>
                        Rol
                      </th>
                      <th scope="col" className={styles.s26}>
                        Último ingreso
                      </th>
                      <th scope="col" className={styles.s27}>
                        Estado
                      </th>
                      <th scope="col" className={styles.s28}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {store.team.map((member) => (
                      <tr key={member.id}>
                        <th scope="row" className={styles.s29}>
                          {member.name}{' '}
                          <span style={{ fontWeight: 500, color: '#A3A3A6', fontSize: 12 }}>
                            @{member.usuario} · {member.sede}
                          </span>
                        </th>
                        <td className={styles.s30}>{member.rol}</td>
                        <td className={styles.s30}>{member.lastAccess}</td>
                        <td className={styles.s30}>
                          <span className={member.active ? styles.s31 : styles.s34}>
                            {member.active ? 'Activa' : 'En pausa'}
                          </span>
                        </td>
                        <td className={styles.s32}>
                          {member.rol === 'Super admin' ? null : (
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                onClick={() => openChangePassword(member.id, member.name)}
                                className={styles.s33}
                              >
                                <span>Cambiar clave</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const next = await panelActions.toggleTeamActive(member.id);
                                  toast(
                                    `${member.name}: cuenta ${next ? 'activada' : 'en pausa'}.`,
                                    'info',
                                  );
                                }}
                                className={styles.s33}
                              >
                                <span>{member.active ? 'Pausar' : 'Activar'}</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section>
              <h2 className={styles.s35}>Qué ve cada rol</h2>
              <div className={styles.s22}>
                <table className={['t', styles.s36].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s37}>
                        Sección
                      </th>
                      <th scope="col" className={styles.s38}>
                        Super admin
                      </th>
                      <th scope="col" className={styles.s38}>
                        Coordinador
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Pedidos, mapa, Cali y entrega masiva
                      </th>
                      <td className={styles.s30}>
                        <span role="img" aria-label="Sí" className={styles.s39}>
                          <Check
                            size={20}
                            strokeWidth={2.6}
                            aria-hidden="true"
                            style={{ flexShrink: '0' }}
                          />
                        </span>
                      </td>
                      <td className={styles.s30}>
                        <span role="img" aria-label="Sí" className={styles.s39}>
                          <Check
                            size={20}
                            strokeWidth={2.6}
                            aria-hidden="true"
                            style={{ flexShrink: '0' }}
                          />
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Bandeja WhatsApp con IA
                      </th>
                      <td className={styles.s30}>
                        <span role="img" aria-label="Sí" className={styles.s39}>
                          <Check
                            size={20}
                            strokeWidth={2.6}
                            aria-hidden="true"
                            style={{ flexShrink: '0' }}
                          />
                        </span>
                      </td>
                      <td className={styles.s30}>
                        <span role="img" aria-label="Sí" className={styles.s39}>
                          <Check
                            size={20}
                            strokeWidth={2.6}
                            aria-hidden="true"
                            style={{ flexShrink: '0' }}
                          />
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Repartidores y solicitudes
                      </th>
                      <td className={styles.s30}>
                        <span role="img" aria-label="Sí" className={styles.s39}>
                          <Check
                            size={20}
                            strokeWidth={2.6}
                            aria-hidden="true"
                            style={{ flexShrink: '0' }}
                          />
                        </span>
                      </td>
                      <td className={styles.s30}>
                        <span role="img" aria-label="Sí" className={styles.s39}>
                          <Check
                            size={20}
                            strokeWidth={2.6}
                            aria-hidden="true"
                            style={{ flexShrink: '0' }}
                          />
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Pagos, porcentajes y bonos
                      </th>
                      <td className={styles.s30}>
                        <span role="img" aria-label="Sí" className={styles.s39}>
                          <Check
                            size={20}
                            strokeWidth={2.6}
                            aria-hidden="true"
                            style={{ flexShrink: '0' }}
                          />
                        </span>
                      </td>
                      <td className={styles.s30}>
                        <span role="img" aria-label="No" className={styles.s40}>
                          No
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Tarifas, despacho y Turbo
                      </th>
                      <td className={styles.s30}>
                        <span role="img" aria-label="Sí" className={styles.s39}>
                          <Check
                            size={20}
                            strokeWidth={2.6}
                            aria-hidden="true"
                            style={{ flexShrink: '0' }}
                          />
                        </span>
                      </td>
                      <td className={styles.s30}>
                        <span role="img" aria-label="No" className={styles.s40}>
                          No
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Equipo, sedes y API
                      </th>
                      <td className={styles.s30}>
                        <span role="img" aria-label="Sí" className={styles.s39}>
                          <Check
                            size={20}
                            strokeWidth={2.6}
                            aria-hidden="true"
                            style={{ flexShrink: '0' }}
                          />
                        </span>
                      </td>
                      <td className={styles.s30}>
                        <span role="img" aria-label="No" className={styles.s40}>
                          No
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </main>
        </div>
      </div>
    </>
  );
}
