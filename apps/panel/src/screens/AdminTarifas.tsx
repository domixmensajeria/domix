import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, Check, LayoutDashboard, MapPin } from 'lucide-react';
import { img_d1b9d809 } from '@domix/assets';
import styles from './AdminTarifas.module.css';
import { useAdminTarifasLogic } from './AdminTarifas.logic';

export function AdminTarifas() {
  const {
    c_lluvia,
    c_noche,
    c_turbo,
    con,
    dom,
    eta,
    km,
    kv,
    lluvia,
    noche,
    setK,
    setS,
    surge,
    sv,
    t_lluvia,
    t_noche,
    t_turbo,
    total,
    turbo,
    x_lluvia,
    x_noche,
    x_turbo,
  } = useAdminTarifasLogic();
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
              <RouterLink to="/despacho" aria-current="page" className={styles.s12}>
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
              <RouterLink to="/equipo" className={styles.s8}>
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
              <h1 className={styles.s20}>Tarifas y Turbo</h1>
              <button type="button" className={styles.s21}>
                <MapPin
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span>Buenaventura</span>
              </button>
              <button type="button" className={styles.s22}>
                <Check size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
                <span>Guardar cambios</span>
              </button>
            </header>
            <section>
              <h2 className={styles.s23}>Cada servicio con su tarifa</h2>
              <div className={styles.s24}>
                <table className={['t', styles.s25].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s26}>
                        Servicio
                      </th>
                      <th scope="col" className={styles.s27}>
                        Base
                      </th>
                      <th scope="col" className={styles.s28}>
                        Km incluidos
                      </th>
                      <th scope="col" className={styles.s27}>
                        Km adicional
                      </th>
                      <th scope="col" className={styles.s27}>
                        Mínima
                      </th>
                      <th scope="col" className={styles.s28}>
                        Conductor
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Domicilio
                      </th>
                      <td className={styles.s30}>
                        <input defaultValue="$6.000" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="2" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="$1.200" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="$6.000" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="70%" aria-label="Valor" className={styles.s31} />
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Mensajería
                      </th>
                      <td className={styles.s30}>
                        <input defaultValue="$6.000" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="2" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="$1.200" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="$6.000" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="70%" aria-label="Valor" className={styles.s31} />
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Mandado
                      </th>
                      <td className={styles.s30}>
                        <input defaultValue="$7.000" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="2" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="$1.200" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="$7.000" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="70%" aria-label="Valor" className={styles.s31} />
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s29}>
                        Encomienda
                      </th>
                      <td className={styles.s30}>
                        <input defaultValue="$8.000" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="2" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="$1.400" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="$8.000" aria-label="Valor" className={styles.s31} />
                      </td>
                      <td className={styles.s30}>
                        <input defaultValue="70%" aria-label="Valor" className={styles.s31} />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className={styles.s32}>
                Placa blanca va aparte: $70.000 por puesto, 90% para el conductor.
              </p>
            </section>
            <div className={styles.s33}>
              <section className={styles.s34}>
                <h2 className={styles.s35}>Recargos</h2>
                <div className={styles.s36}>
                  <div className={styles.s15}>
                    <div className={styles.s37}>Domix Turbo</div>
                    <div className={styles.s38}>
                      Recargo express vigente: $3.500, radio 3 km, menos de 20 min
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Domix Turbo"
                    aria-checked={turbo}
                    onClick={t_turbo}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      position: 'relative',
                      width: '52px',
                      height: '32px',
                      borderRadius: '16px',
                      flexShrink: '0',
                      padding: '0',
                      background: `${c_turbo}`,
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: '2px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '14px',
                        background: '#FFFFFF',
                        left: `${x_turbo}`,
                      }}
                    ></span>
                  </button>
                </div>
                <div className={styles.s36}>
                  <div className={styles.s15}>
                    <div className={styles.s37}>Nocturno</div>
                    <div className={styles.s38}>20% entre 10 p. m. y 5:59 a. m.</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Nocturno"
                    aria-checked={noche}
                    onClick={t_noche}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      position: 'relative',
                      width: '52px',
                      height: '32px',
                      borderRadius: '16px',
                      flexShrink: '0',
                      padding: '0',
                      background: `${c_noche}`,
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: '2px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '14px',
                        background: '#FFFFFF',
                        left: `${x_noche}`,
                      }}
                    ></span>
                  </button>
                </div>
                <div className={styles.s36}>
                  <div className={styles.s15}>
                    <div className={styles.s37}>Lluvia</div>
                    <div className={styles.s38}>$2.500 fijos</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Lluvia"
                    aria-checked={lluvia}
                    onClick={t_lluvia}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      position: 'relative',
                      width: '52px',
                      height: '32px',
                      borderRadius: '16px',
                      flexShrink: '0',
                      padding: '0',
                      background: `${c_lluvia}`,
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: '2px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '14px',
                        background: '#FFFFFF',
                        left: `${x_lluvia}`,
                      }}
                    ></span>
                  </button>
                </div>
                <div className={styles.s39}>
                  <div className={styles.s40}>
                    <span>Demanda</span>
                    <span className={styles.s41}>{surge}x</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="2"
                    step="0.1"
                    value={sv}
                    onChange={setS}
                    aria-label="Multiplicador de demanda"
                    className={styles.s42}
                  />
                </div>
              </section>
              <section className={styles.s43}>
                <h2 className={styles.s35}>Prueba una cotización</h2>
                <label className={styles.s44}>
                  <span className={styles.s45}>
                    <span>Domicilio, distancia</span>
                    <span className={styles.s46}>
                      {km}
                      {' km'}
                    </span>
                  </span>
                  <input
                    type="range"
                    min="1"
                    max="15"
                    step="0.1"
                    value={kv}
                    onChange={setK}
                    className={styles.s47}
                  />
                </label>
                <div className={styles.s48}>{total}</div>
                <div className={styles.s49}>
                  <span>
                    {'Conductor '}
                    <b className={styles.s46}>{con}</b>
                  </span>
                  <span>
                    {'Domix '}
                    <b className={styles.s46}>{dom}</b>
                  </span>
                  <span>
                    {'Llega en '}
                    <b className={styles.s46}>
                      {eta}
                      {' min'}
                    </b>
                  </span>
                </div>
              </section>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
