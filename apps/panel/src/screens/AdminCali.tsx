import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, LayoutDashboard, Plus } from 'lucide-react';
import { img_1c130f49, img_d1b9d809 } from '@domix/assets';
import styles from './AdminCali.module.css';

export function AdminCali() {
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
              <RouterLink to="/cali" aria-current="page" className={styles.s12}>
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
              <h1 className={styles.s20}>Viajes a Cali</h1>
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
                  <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
                  <path d="M12 22V12"></path>
                  <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
                  <path d="m7.5 4.27 9 5.15"></path>
                </svg>
                <span>Registrar encomienda</span>
              </button>
              <button type="button" className={styles.s22}>
                <Plus size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
                <span>Programar salida</span>
              </button>
            </header>
            <section className={styles.s23}>
              <img src={img_1c130f49} alt="" className={styles.s24} />
              <div className={styles.s25}>
                <div className={styles.s26}>Puestos vendidos</div>
                <div className={styles.s27}>20 de 44</div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>Pasajes</div>
                <div className={styles.s27}>$1.400.000</div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>Conductores, 90%</div>
                <div className={styles.s27}>$1.260.000</div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>Domix, 10%</div>
                <div className={styles.s27}>$140.000</div>
              </div>
            </section>
            <section>
              <h2 className={styles.s28}>Salidas y liquidación de hoy</h2>
              <div className={styles.s29}>
                <table className={['t', styles.s30].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s31}>
                        Salida
                      </th>
                      <th scope="col" className={styles.s32}>
                        Placa
                      </th>
                      <th scope="col" className={styles.s33}>
                        Conductor
                      </th>
                      <th scope="col" className={styles.s34}>
                        Puestos
                      </th>
                      <th scope="col" className={styles.s35}>
                        Pasajes
                      </th>
                      <th scope="col" className={styles.s35}>
                        Su 90%
                      </th>
                      <th scope="col" className={styles.s36}>
                        Enviar en 48 h
                      </th>
                      <th scope="col" className={styles.s35}></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className={styles.s37}>
                        5:30 a. m.
                        <br />
                        <span className={styles.s38}>a Buenaventura</span>
                      </th>
                      <td className={styles.s39}>
                        <div className={styles.s40}>
                          <div className={styles.s41}>VMQ 735</div>
                          <div className={styles.s42}>BUENAVENTURA</div>
                        </div>
                      </td>
                      <td className={styles.s39}>Luis Caicedo</td>
                      <td className={styles.s43}>7 de 11</td>
                      <td className={styles.s43}>$490.000</td>
                      <td className={styles.s43}>$441.000</td>
                      <td className={styles.s43}>$98.000</td>
                      <td className={styles.s43}>
                        <button type="button" className={styles.s22}>
                          <span>Dispersar</span>
                        </button>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s37}>
                        2:00 p. m.
                        <br />
                        <span className={styles.s38}>a Cali</span>
                      </th>
                      <td className={styles.s39}>
                        <div className={styles.s40}>
                          <div className={styles.s41}>WXK 482</div>
                          <div className={styles.s42}>BUENAVENTURA</div>
                        </div>
                      </td>
                      <td className={styles.s39}>Óscar Valencia</td>
                      <td className={styles.s43}>4 de 11</td>
                      <td className={styles.s43}>$280.000</td>
                      <td className={styles.s43}>$252.000</td>
                      <td className={styles.s43}>$56.000</td>
                      <td className={styles.s43}>
                        <span className={styles.s44}>Programada</span>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s37}>
                        4:30 p. m.
                        <br />
                        <span className={styles.s38}>a Cali</span>
                      </th>
                      <td className={styles.s39}>
                        <div className={styles.s40}>
                          <div className={styles.s41}>SRT 190</div>
                          <div className={styles.s42}>BUENAVENTURA</div>
                        </div>
                      </td>
                      <td className={styles.s39}>Nubia Riascos</td>
                      <td className={styles.s43}>9 de 11</td>
                      <td className={styles.s43}>$630.000</td>
                      <td className={styles.s43}>$567.000</td>
                      <td className={styles.s43}>$126.000</td>
                      <td className={styles.s43}>
                        <span className={styles.s44}>Programada</span>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s37}>
                        6:00 p. m.
                        <br />
                        <span className={styles.s38}>a Cali</span>
                      </th>
                      <td className={styles.s39}>
                        <div className={styles.s40}>
                          <div className={styles.s41}>VMQ 735</div>
                          <div className={styles.s42}>BUENAVENTURA</div>
                        </div>
                      </td>
                      <td className={styles.s39}>Luis Caicedo</td>
                      <td className={styles.s43}>0 de 11</td>
                      <td className={styles.s43}>$0</td>
                      <td className={styles.s43}>$0</td>
                      <td className={styles.s43}>$0</td>
                      <td className={styles.s43}>
                        <span className={styles.s44}>Programada</span>
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row" className={styles.s45}>
                        Total
                      </th>
                      <td className={styles.s45}>
                        <br />
                      </td>
                      <td className={styles.s45}>
                        <br />
                      </td>
                      <td className={styles.s46}>20 de 44</td>
                      <td className={styles.s46}>$1.400.000</td>
                      <td className={styles.s46}>$1.260.000</td>
                      <td className={styles.s46}>$280.000</td>
                      <td className={styles.s46}>
                        <br />
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className={styles.s47}>Enviar en 48 h: abono del 30% menos el 10% de Domix.</p>
            </section>
            <section>
              <h2 className={styles.s28}>Encomiendas en ruta</h2>
              <div className={styles.s29}>
                <table className={['t', styles.s48].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s49}>
                        Guía
                      </th>
                      <th scope="col" className={styles.s50}>
                        Destinatario
                      </th>
                      <th scope="col" className={styles.s51}>
                        Medidas y peso
                      </th>
                      <th scope="col" className={styles.s36}>
                        Cobro
                      </th>
                      <th scope="col" className={styles.s35}>
                        Domix, 30%
                      </th>
                      <th scope="col" className={styles.s35}></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className={styles.s37}>
                        ENC-4F81
                      </th>
                      <td className={styles.s39}>Ferretería La Quinta, Cali</td>
                      <td className={styles.s39}>40 × 30 × 30 cm, 8 kg</td>
                      <td className={styles.s43}>$32.000</td>
                      <td className={styles.s43}>$9.600</td>
                      <td className={styles.s43}>
                        <span className={styles.s52}>A bordo</span>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className={styles.s37}>
                        ENC-4F7C
                      </th>
                      <td className={styles.s39}>Diana Cuero, Cali</td>
                      <td className={styles.s39}>60 × 40 × 35 cm, 14 kg</td>
                      <td className={styles.s43}>$33.500</td>
                      <td className={styles.s43}>$10.100</td>
                      <td className={styles.s43}>
                        <span className={styles.s52}>A bordo</span>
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
