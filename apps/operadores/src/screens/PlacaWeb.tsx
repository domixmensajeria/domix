import { Fragment } from 'react';
import { Link as RouterLink } from 'react-router';
import { Plus } from 'lucide-react';
import { img_018527c6, img_1c130f49, img_49809b3d, img_c26a806b } from '@domix/assets';
import styles from './PlacaWeb.module.css';
import { usePlacaWebLogic } from './PlacaWeb.logic';

export function PlacaWeb() {
  const { abord, pax, pct } = usePlacaWebLogic();
  return (
    <>
      <div className={styles.s1}>
        <header className={styles.s2}>
          <img src={img_018527c6} alt="Domix" className={styles.s3} />
          <nav aria-label="Principal" className={styles.s4}>
            <RouterLink to="/cali/panel" aria-current="page" className={styles.s5}>
              Salidas
            </RouterLink>
            <RouterLink to="/cali/encomienda" className={styles.s6}>
              Carga
            </RouterLink>
            <RouterLink to="/cali/liquidacion" className={styles.s6}>
              Pagos
            </RouterLink>
          </nav>
          <RouterLink to="/cali/programar" className={styles.s7}>
            <Plus size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            Programar salida
          </RouterLink>
        </header>
        <main className={styles.s8}>
          <section className={styles.s9}>
            <img src={img_1c130f49} alt="Van blanca en la vía a Cali" className={styles.s10} />
            <div className={styles.s11}>
              <div className={styles.s12}>
                <div className={styles.s13}>
                  <div className={styles.s14}>WXK 482</div>
                  <div className={styles.s15}>BUENAVENTURA</div>
                </div>
                <div>
                  <h1 className={styles.s16}>Hoy, 2:00 p. m.</h1>
                  <div className={styles.s17}>Buenaventura a Cali, esperas 30 min</div>
                </div>
              </div>
              <div>
                <svg
                  role="img"
                  aria-label="Recorrido real por carretera entre Buenaventura y Cali, 117 kilómetros"
                  width="100%"
                  height="60"
                  viewBox="0 0 320 72"
                  preserveAspectRatio="none"
                  fill="none"
                >
                  <path
                    d="M0 66C40 65 70 62 104 52C132 44 140 48 160 42C186 34 204 8 226 8C244 8 256 34 320 38L320 72L0 72Z"
                    fill="#3A5672"
                    opacity=".32"
                  ></path>
                  <path
                    d="M0 66C40 65 70 62 104 52C132 44 140 48 160 42C186 34 204 8 226 8C244 8 256 34 320 38"
                    stroke="#EBD9BC"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  ></path>
                </svg>
                <div className={styles.s18}>
                  <span>Muelle El Piñal</span>
                  <span className={styles.s19}>117 km</span>
                  <span>Terminal de Cali</span>
                </div>
              </div>
              <div>
                <div className={styles.s20}>
                  <h2 className={styles.s21}>Pasajeros</h2>
                  <span className={styles.s22}>{abord}</span>
                </div>
                <div className={styles.s23}>
                  <span
                    style={{
                      display: 'block',
                      height: '6px',
                      borderRadius: '3px',
                      background: '#B5CE9E',
                      width: `${pct}`,
                      transition: 'width .3s',
                    }}
                  ></span>
                </div>
                {(pax as any[]).map((p: any, _i: number) => (
                  <Fragment key={_i}>
                    <div className={styles.s24}>
                      <span className={styles.s25}>{p.s}</span>
                      <div className={styles.s26}>
                        <div className={styles.s27}>{p.n}</div>
                      </div>
                      <span className={styles.s28}>{p.t}</span>
                      <button
                        type="button"
                        onClick={p.tg}
                        aria-pressed={p.on}
                        style={{
                          border: '0',
                          font: 'inherit',
                          cursor: 'pointer',
                          textDecoration: 'none',
                          boxSizing: 'border-box',
                          height: '44px',
                          paddingLeft: '14px',
                          paddingRight: '14px',
                          borderRadius: '22px',
                          fontSize: '13px',
                          fontWeight: '600',
                          whiteSpace: 'nowrap',
                          background: `${p.bg}`,
                          color: `${p.fg}`,
                          minWidth: '136px',
                          transition: 'background .2s',
                        }}
                      >
                        {p.l}
                      </button>
                    </div>
                  </Fragment>
                ))}
              </div>
            </div>
          </section>
          <aside className={styles.s29}>
            <section className={styles.s30}>
              <div className={styles.s31}>
                <div>
                  <div className={styles.s32}>Te llegan en 48 h</div>
                  <div className={styles.s33}>$182.000</div>
                </div>
                <div className={styles.s34}>
                  <img src={img_c26a806b} alt="Billetera" className={styles.s35} />
                </div>
              </div>
              <div
                role="img"
                aria-label="De 70.000 pesos: 49.000 en efectivo, 14.000 en dispersión y 7.000 para Domix"
                className={styles.s36}
              >
                <span className={styles.s37}></span>
                <span className={styles.s38}></span>
                <span className={styles.s39}></span>
              </div>
              <div className={styles.s40}>
                <span className={styles.s41}></span>
                <span className={styles.s42}>Te pagan al subir</span>
                <span className={styles.s43}>$49.000</span>
              </div>
              <div className={styles.s40}>
                <span className={styles.s44}></span>
                <span className={styles.s42}>Te lo enviamos en 48 h</span>
                <span className={styles.s43}>$14.000</span>
              </div>
              <div className={styles.s40}>
                <span className={styles.s45}></span>
                <span className={styles.s42}>Domix, 10%</span>
                <span className={styles.s43}>$7.000</span>
              </div>
            </section>
            <section className={styles.s46}>
              <h2 className={styles.s47}>Carga a bordo</h2>
              <div className={styles.s48}>
                <span className={styles.s49}>
                  <img src={img_49809b3d} alt="" className={styles.s50} />
                </span>
                <div className={styles.s26}>
                  <div className={styles.s51}>ENC-4F81</div>
                  <div className={styles.s52}>40 × 30 × 30 cm, 8 kg</div>
                </div>
                <span className={styles.s53}>$22.400</span>
              </div>
              <div className={styles.s48}>
                <span className={styles.s49}>
                  <img src={img_49809b3d} alt="" className={styles.s50} />
                </span>
                <div className={styles.s26}>
                  <div className={styles.s51}>ENC-4F7C</div>
                  <div className={styles.s52}>60 × 40 × 35 cm, 14 kg</div>
                </div>
                <span className={styles.s53}>$23.400</span>
              </div>
              <RouterLink to="/cali/encomienda" className={styles.s54}>
                Registrar otra
              </RouterLink>
            </section>
          </aside>
          <section className={styles.s55}>
            <h2 className={styles.s56}>Tus salidas</h2>
            <div className={styles.s57}>
              <table className={['t', styles.s58].join(' ')}>
                <thead>
                  <tr>
                    <th scope="col" className={styles.s59}>
                      Salida
                    </th>
                    <th scope="col" className={styles.s60}>
                      Ruta
                    </th>
                    <th scope="col" className={styles.s61}>
                      Puestos
                    </th>
                    <th scope="col" className={styles.s62}>
                      Pasajes
                    </th>
                    <th scope="col" className={styles.s63}>
                      Para ti, 90%
                    </th>
                    <th scope="col" className={styles.s61}>
                      Domix, 10%
                    </th>
                    <th scope="col" className={styles.s63}>
                      En 48 h
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row" className={styles.s64}>
                      Hoy, 2:00 p. m.
                    </th>
                    <td className={styles.s65}>Buenaventura a Cali</td>
                    <td className={styles.s66}>4 de 11</td>
                    <td className={styles.s66}>$280.000</td>
                    <td className={styles.s66}>$252.000</td>
                    <td className={styles.s66}>$28.000</td>
                    <td className={styles.s66}>$56.000</td>
                  </tr>
                  <tr>
                    <th scope="row" className={styles.s64}>
                      Ayer, 5:00 p. m.
                    </th>
                    <td className={styles.s65}>Cali a Buenaventura</td>
                    <td className={styles.s66}>9 de 11</td>
                    <td className={styles.s66}>$630.000</td>
                    <td className={styles.s66}>$567.000</td>
                    <td className={styles.s66}>$63.000</td>
                    <td className={styles.s66}>$126.000</td>
                  </tr>
                  <tr>
                    <th scope="row" className={styles.s64}>
                      15 dic, 9:00 a. m.
                    </th>
                    <td className={styles.s65}>Buenaventura a Cali</td>
                    <td className={styles.s66}>11 de 11</td>
                    <td className={styles.s66}>$770.000</td>
                    <td className={styles.s66}>$693.000</td>
                    <td className={styles.s66}>$77.000</td>
                    <td className={styles.s66}>
                      <span className={styles.s67}>Pagado</span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className={styles.s64}>
                      14 dic, 4:00 p. m.
                    </th>
                    <td className={styles.s65}>Cali a Buenaventura</td>
                    <td className={styles.s66}>8 de 11</td>
                    <td className={styles.s66}>$560.000</td>
                    <td className={styles.s66}>$504.000</td>
                    <td className={styles.s66}>$56.000</td>
                    <td className={styles.s66}>
                      <span className={styles.s67}>Pagado</span>
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" className={styles.s68}>
                      Total
                    </th>
                    <td className={styles.s68}>
                      <br />
                    </td>
                    <td className={styles.s69}>32 de 44</td>
                    <td className={styles.s69}>$2.240.000</td>
                    <td className={styles.s69}>$2.016.000</td>
                    <td className={styles.s69}>$224.000</td>
                    <td className={styles.s69}>$182.000</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}
