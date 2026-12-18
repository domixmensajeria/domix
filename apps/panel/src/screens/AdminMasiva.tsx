import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, LayoutDashboard, Plus } from 'lucide-react';
import { img_d1b9d809, img_f56f6ab7 } from '@domix/assets';
import styles from './AdminMasiva.module.css';

export function AdminMasiva() {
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
              <RouterLink to="/masiva" aria-current="page" className={styles.s12}>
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
              <h1 className={styles.s20}>Entrega masiva</h1>
              <button type="button" className={styles.s21}>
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
                  <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"></path>
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path>
                  <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"></path>
                  <path d="M2 7h20"></path>
                  <path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"></path>
                </svg>
                <span>Empresas aliadas</span>
              </button>
              <button type="button" className={styles.s22}>
                <Plus size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
                <span>Nuevo lote</span>
              </button>
            </header>
            <section className={styles.s23}>
              <img src={img_f56f6ab7} alt="" className={styles.s24} />
              <div className={styles.s25}>
                <div className={styles.s26}>Paquetes hoy</div>
                <div className={styles.s27}>36</div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>Lotes</div>
                <div className={styles.s27}>2</div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>Ingreso</div>
                <div className={styles.s27}>$150.000</div>
              </div>
            </section>
            <section>
              <div className={styles.s28}>
                <table className={['t', styles.s29].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s30}>
                        Lote
                      </th>
                      <th scope="col" className={styles.s31}>
                        Comercio
                      </th>
                      <th scope="col" className={styles.s32}>
                        Recogida
                      </th>
                      <th scope="col" className={styles.s33}>
                        Envíos
                      </th>
                      <th scope="col" className={styles.s34}>
                        Unidad
                      </th>
                      <th scope="col" className={styles.s35}>
                        Total
                      </th>
                      <th scope="col" className={styles.s32}>
                        Avance
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className={styles.s36}>
                        MAS-9C40B7
                      </th>
                      <td className={styles.s37}>Variedades del Pacífico</td>
                      <td className={styles.s37}>Hoy, 8 a 12</td>
                      <td className={styles.s38}>24</td>
                      <td className={styles.s38}>$4.000</td>
                      <td className={styles.s38}>$96.000</td>
                      <td className={styles.s37}>
                        <div className={styles.s39}>
                          <span className={styles.s40}>En ruta</span>
                          <span className={styles.s41}>
                            <span className={styles.s42}></span>
                            <span className={styles.s42}></span>
                            <span className={styles.s42}></span>
                            <span className={styles.s43}></span>
                          </span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s36}>
                        MAS-9C3F12
                      </th>
                      <td className={styles.s37}>Droguería San Rafael</td>
                      <td className={styles.s37}>Hoy, 2 a 6</td>
                      <td className={styles.s38}>12</td>
                      <td className={styles.s38}>$4.500</td>
                      <td className={styles.s38}>$54.000</td>
                      <td className={styles.s37}>
                        <div className={styles.s39}>
                          <span className={styles.s40}>Confirmada</span>
                          <span className={styles.s41}>
                            <span className={styles.s42}></span>
                            <span className={styles.s42}></span>
                            <span className={styles.s43}></span>
                            <span className={styles.s43}></span>
                          </span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s36}>
                        MAS-9C5A08
                      </th>
                      <td className={styles.s37}>Tienda Mar y Sol</td>
                      <td className={styles.s37}>Mañana, 8 a 12</td>
                      <td className={styles.s38}>8</td>
                      <td className={styles.s38}>$5.000</td>
                      <td className={styles.s38}>$40.000</td>
                      <td className={styles.s37}>
                        <div className={styles.s39}>
                          <span className={styles.s40}>Programada</span>
                          <span className={styles.s41}>
                            <span className={styles.s42}></span>
                            <span className={styles.s43}></span>
                            <span className={styles.s43}></span>
                            <span className={styles.s43}></span>
                          </span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s36}>
                        MAS-9C5B31
                      </th>
                      <td className={styles.s37}>Calzado El Paso</td>
                      <td className={styles.s37}>Mañana, flexible</td>
                      <td className={styles.s38}>31</td>
                      <td className={styles.s38}>$3.800</td>
                      <td className={styles.s38}>$117.800</td>
                      <td className={styles.s37}>
                        <div className={styles.s39}>
                          <span className={styles.s40}>Programada</span>
                          <span className={styles.s41}>
                            <span className={styles.s42}></span>
                            <span className={styles.s43}></span>
                            <span className={styles.s43}></span>
                            <span className={styles.s43}></span>
                          </span>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
            <p className={styles.s44}>
              Calzado El Paso tiene tarifa de convenio: $3.800 por unidad.
            </p>
            <section>
              <h2 className={styles.s45}>Tarifa por volumen</h2>
              <div className={styles.s46}>
                <div className={styles.s47}>
                  <div className={styles.s26}>1 a 4 envíos</div>
                  <div className={styles.s48}>$6.000</div>
                </div>
                <div className={styles.s47}>
                  <div className={styles.s26}>5 a 9 envíos</div>
                  <div className={styles.s48}>$5.000</div>
                </div>
                <div className={styles.s47}>
                  <div className={styles.s26}>10 a 19 envíos</div>
                  <div className={styles.s48}>$4.500</div>
                </div>
                <div className={styles.s47}>
                  <div className={styles.s26}>20 o más envíos</div>
                  <div className={styles.s48}>$4.000</div>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>
    </>
  );
}
