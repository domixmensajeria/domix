import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, Check, LayoutDashboard, UserPlus } from 'lucide-react';
import { img_d1b9d809 } from '@domix/assets';
import styles from './AdminEquipo.module.css';

export function AdminEquipo() {
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <aside className={styles.s3}>
            <div className={styles.s4}>
              <img src={img_d1b9d809} alt="Domix" className={styles.s5} />
            </div>
            <div className={styles.s6}>
              <div className={styles.s7}>Operación</div>
              <RouterLink to="/" className={styles.s8}>
                <LayoutDashboard
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Inicio</span>
              </RouterLink>
              <RouterLink to="/pedidos" className={styles.s8}>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s10}
                >
                  <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
                  <path d="M12 22V12"></path>
                  <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
                  <path d="m7.5 4.27 9 5.15"></path>
                </svg>
                <span className={styles.s9}>Pedidos en vivo</span>
                <span className={styles.s11}>5</span>
              </RouterLink>
              <RouterLink to="/cali" className={styles.s8}>
                <BusFront
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Viajes a Cali</span>
              </RouterLink>
              <RouterLink to="/masiva" className={styles.s8}>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s10}
                >
                  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z"></path>
                  <path d="m7 16.5-4.74-2.85"></path>
                  <path d="m7 16.5 5-3"></path>
                  <path d="M7 16.5v5.17"></path>
                  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z"></path>
                  <path d="m17 16.5-5-3"></path>
                  <path d="m17 16.5 4.74-2.85"></path>
                  <path d="M17 16.5v5.17"></path>
                  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z"></path>
                  <path d="M12 8 7.26 5.15"></path>
                  <path d="m12 8 4.74-2.85"></path>
                  <path d="M12 13.5V8"></path>
                </svg>
                <span className={styles.s9}>Entrega masiva</span>
              </RouterLink>
              <RouterLink to="/bandeja" className={styles.s8}>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s10}
                >
                  <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
                </svg>
                <span className={styles.s9}>Bandeja WhatsApp</span>
                <span className={styles.s11}>3</span>
              </RouterLink>
              <RouterLink to="/solicitudes" className={styles.s8}>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s10}
                >
                  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
                  <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                  <path d="m9 15 2 2 4-4"></path>
                </svg>
                <span className={styles.s9}>Solicitudes</span>
                <span className={styles.s11}>4</span>
              </RouterLink>
            </div>
            <div className={styles.s6}>
              <div className={styles.s7}>Dinero</div>
              <RouterLink to="/pagos" className={styles.s8}>
                <Banknote
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Pagos y 48 h</span>
              </RouterLink>
              <RouterLink to="/despacho" className={styles.s8}>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s10}
                >
                  <line x1="21" x2="14" y1="4" y2="4"></line>
                  <line x1="10" x2="3" y1="4" y2="4"></line>
                  <line x1="21" x2="12" y1="12" y2="12"></line>
                  <line x1="8" x2="3" y1="12" y2="12"></line>
                  <line x1="21" x2="16" y1="20" y2="20"></line>
                  <line x1="12" x2="3" y1="20" y2="20"></line>
                  <line x1="14" x2="14" y1="2" y2="6"></line>
                  <line x1="8" x2="8" y1="10" y2="14"></line>
                  <line x1="16" x2="16" y1="18" y2="22"></line>
                </svg>
                <span className={styles.s9}>Tarifas y Turbo</span>
              </RouterLink>
            </div>
            <div className={styles.s6}>
              <div className={styles.s7}>Sistema</div>
              <RouterLink to="/avisos" className={styles.s8}>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s10}
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
                  <path d="M4 2C2.8 3.7 2 5.7 2 8"></path>
                  <path d="M22 8c0-2.3-.8-4.3-2-6"></path>
                </svg>
                <span className={styles.s9}>Avisos y PIN</span>
              </RouterLink>
              <RouterLink to="/equipo" aria-current="page" className={styles.s12}>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s10}
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
                <span className={styles.s9}>Equipo y roles</span>
              </RouterLink>
            </div>
            <div className={styles.s13}>
              <span className={styles.s14}>MA</span>
              <div className={styles.s15}>
                <div className={styles.s16}>Manuelle</div>
                <div className={styles.s17}>Super admin</div>
              </div>
            </div>
          </aside>
          <main className={styles.s18}>
            <header className={styles.s19}>
              <h1 className={styles.s20}>Equipo y roles</h1>
              <button type="button" className={styles.s21}>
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
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Manuelle
                      </th>
                      <td className={styles.s30}>Super admin</td>
                      <td className={styles.s30}>Hoy, 11:52 a. m.</td>
                      <td className={styles.s30}>
                        <span className={styles.s31}>Activa</span>
                      </td>
                      <td className={styles.s32}></td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Practicante 1
                      </th>
                      <td className={styles.s30}>Coordinador</td>
                      <td className={styles.s30}>Hoy, 8:03 a. m.</td>
                      <td className={styles.s30}>
                        <span className={styles.s31}>Activa</span>
                      </td>
                      <td className={styles.s32}>
                        <button type="button" className={styles.s33}>
                          <span>Cambiar clave</span>
                        </button>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Practicante 2
                      </th>
                      <td className={styles.s30}>Coordinador</td>
                      <td className={styles.s30}>Ayer, 5:40 p. m.</td>
                      <td className={styles.s30}>
                        <span className={styles.s34}>En pausa</span>
                      </td>
                      <td className={styles.s32}>
                        <button type="button" className={styles.s33}>
                          <span>Activar</span>
                        </button>
                      </td>
                    </tr>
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
