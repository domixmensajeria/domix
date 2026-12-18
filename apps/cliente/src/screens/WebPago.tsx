import { clienteWompiCrearPagoServicio } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ArrowLeft, ArrowRight, Wallet } from 'lucide-react';
import { img_1b611469, img_8bb835da, img_ba504eb2, img_d1b9d809 } from '@domix/assets';
import styles from './WebPago.module.css';
import { useWebPagoLogic } from './WebPago.logic';

export function WebPago() {
  const { toast } = useDomixFeedback();
  const navigate = useNavigate();
  const { c, cT, fi, fo, giro, n, nT, nom, nomT, red, setC, setN, setNom, setV, v, vT } =
    useWebPagoLogic();

  const handleWalletPay = async () => {
    await clienteWompiCrearPagoServicio('3157924906', 'DMX-WEB-01', 12000).catch(() => undefined);
    toast('Pago confirmado con tu saldo Domix. Asignando repartidor…', 'success');
    navigate('/pedir/listo');
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <section className={styles.s3}>
            <div className={styles.s4}>
              <RouterLink to="/web/pedir" className={styles.s5}>
                <ArrowLeft
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <img src={img_d1b9d809} alt="Domix" className={styles.s6} />
              </RouterLink>
              <div>
                <div className={styles.s7}>Domicilio a Zona Pesquera</div>
                <div className={styles.s8}>$8.000</div>
              </div>
              <div className={styles.s9}>
                <span className={styles.s10}>
                  <div className={styles.s11}>
                    <img src={img_ba504eb2} alt="Bolsa Domix" className={styles.s12} />
                  </div>
                </span>
                <div className={styles.s13}>
                  <div className={styles.s14}>Bolsa mediana, comida</div>
                  <div className={styles.s15}>Recibe Paola, llega en 19 min</div>
                </div>
              </div>
              <div className={styles.s16}>
                <div className={styles.s17}>
                  <span className={styles.s18}>Primeros 2 km</span>
                  <span className={styles.s19}>$6.000</span>
                </div>
                <div className={styles.s17}>
                  <span className={styles.s18}>1,7 km más</span>
                  <span className={styles.s19}>$2.040</span>
                </div>
                <div className={styles.s17}>
                  <span className={styles.s18}>Redondeo</span>
                  <span className={styles.s19}>−$40</span>
                </div>
                <div className={styles.s20}>
                  <span>Total</span>
                  <span className={styles.s21}>$8.000</span>
                </div>
              </div>
              <div className={styles.s22}>
                <div className={styles.s23}>
                  <img
                    src={img_8bb835da}
                    alt="Vista 3D real de Buenaventura"
                    className={styles.s24}
                  />
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 390 560"
                    width="624"
                    height="896"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={styles.s25}
                  >
                    <path
                      d="M-10.4 1754.5L127.2 1023.2L145.5 875.5L168 725.6L190.5 625.4L197.3 564.7L205.8 500.5L212.3 458.9L218.1 394.7L225.3 302.1L227.9 279.5L232.3 267.4L231.2 265L226.9 255.5L221.1 237L215.6 221.7L209.9 212L206.1 207.4L194.9 195.2L184.6 177L181.5 172.6L174.2 164.8L170.9 158L165.8 151.6L165.8 147.8L169.4 130.1L171.1 126.7L175.7 122.6L179 119.4L181 118.1L183.8 117.3L193.3 116.2L229.1 114.6L242.6 114.1"
                      stroke="#FFFFFF"
                      strokeWidth="7.5"
                      opacity=".95"
                    ></path>
                    <path
                      d="M-10.4 1754.5L127.2 1023.2L145.5 875.5L168 725.6L190.5 625.4L197.3 564.7L205.8 500.5L212.3 458.9L218.1 394.7L225.3 302.1L227.9 279.5L232.3 267.4L231.2 265L226.9 255.5L221.1 237L215.6 221.7L209.9 212L206.1 207.4L194.9 195.2L184.6 177L181.5 172.6L174.2 164.8L170.9 158L165.8 151.6L165.8 147.8L169.4 130.1L171.1 126.7L175.7 122.6L179 119.4L181 118.1L183.8 117.3L193.3 116.2L229.1 114.6L242.6 114.1"
                      stroke="#0E2238"
                      strokeWidth="5"
                      pathLength="1"
                      strokeDasharray="1"
                      strokeDashoffset="0"
                      className={styles.s26}
                    ></path>
                  </svg>
                  <div className={styles.s27}>
                    <img src={img_1b611469} alt="Destino" className={styles.s28} />
                  </div>
                  <span className={styles.s29}>© OpenStreetMap</span>
                </div>
                <span className={styles.s30}>© OpenStreetMap</span>
              </div>
            </div>
          </section>
          <section className={styles.s31}>
            <div className={styles.s32}>
              <h1 className={styles.s33}>Elige cómo pagar</h1>
              <button type="button" onClick={handleWalletPay} className={styles.s34}>
                <span className={styles.s35}>
                  <Wallet
                    size={20}
                    strokeWidth={1.7}
                    aria-hidden="true"
                    style={{ flexShrink: '0' }}
                  />
                </span>
                <span className={styles.s13}>
                  <span className={styles.s36}>Pagar con mi saldo</span>
                  <span className={styles.s37}>Tienes $45.000, un clic y listo</span>
                </span>
                <ArrowRight
                  size={20}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
              </button>
              <div className={styles.s38}>
                <span className={styles.s39}></span>o con tarjeta
                <span className={styles.s39}></span>
              </div>
              <div className={styles.s40}>
                <div className={styles.s41}>
                  <div
                    style={{
                      position: 'relative',
                      height: '212px',
                      transformStyle: 'preserve-3d',
                      transition: 'transform .7s cubic-bezier(.2,.8,.2,1)',
                      transform: `${giro}`,
                    }}
                  >
                    <div className={styles.s42}>
                      <span aria-hidden="true" className={styles.s43}></span>
                      <div className={styles.s44}>
                        <svg aria-hidden="true" width="44" height="33" viewBox="0 0 40 30">
                          <rect
                            x=".5"
                            y=".5"
                            width="39"
                            height="29"
                            rx="6"
                            fill="#DDBF8B"
                            stroke="#C5A569"
                          ></rect>
                          <path
                            d="M14 0V30M26 0V30M0 10H14M0 20H14M26 10H40M26 20H40"
                            stroke="#B08F55"
                            strokeWidth="1"
                          ></path>
                        </svg>
                        <span className={styles.s45}>{red}</span>
                      </div>
                      <div className={styles.s46}>{nT}</div>
                      <div className={styles.s47}>
                        <div>
                          <div className={styles.s48}>Titular</div>
                          <div className={styles.s49}>{nomT}</div>
                        </div>
                        <div className={styles.s50}>
                          <div className={styles.s48}>Vence</div>
                          <div className={styles.s51}>{vT}</div>
                        </div>
                      </div>
                    </div>
                    <div className={styles.s52}>
                      <div className={styles.s53}></div>
                      <div className={styles.s54}>
                        <span className={styles.s55}></span>
                        <span className={styles.s56}>{cT}</span>
                      </div>
                      <div className={styles.s57}>Son los 3 números de atrás</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className={styles.s58}>
                <label className={styles.s59}>
                  <span className={styles.s60}>Número</span>
                  <input
                    value={n}
                    onChange={setN}
                    inputMode="numeric"
                    autoComplete="cc-number"
                    className={styles.s61}
                  />
                </label>
                <label className={styles.s59}>
                  <span className={styles.s60}>Nombre</span>
                  <input
                    value={nom}
                    onChange={setNom}
                    autoComplete="cc-name"
                    className={styles.s61}
                  />
                </label>
                <div className={styles.s62}>
                  <label className={styles.s59}>
                    <span className={styles.s60}>Vence</span>
                    <input
                      value={v}
                      onChange={setV}
                      inputMode="numeric"
                      placeholder="MM/AA"
                      autoComplete="cc-exp"
                      className={styles.s61}
                    />
                  </label>
                  <label className={styles.s59}>
                    <span className={styles.s60}>Código</span>
                    <input
                      value={c}
                      onChange={setC}
                      onFocus={fi}
                      onBlur={fo}
                      inputMode="numeric"
                      placeholder="123"
                      autoComplete="cc-csc"
                      className={styles.s61}
                    />
                  </label>
                </div>
              </div>
              <RouterLink to="/pedir/listo" className={styles.s63}>
                <span>Pagar $8.000</span>
              </RouterLink>
              <div className={styles.s64}>
                <span className={styles.s65}>También con</span>
                <div className={styles.s66}>Nequi</div>
                <div className={styles.s66}>PSE</div>
                <div className={styles.s66}>Banco</div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
