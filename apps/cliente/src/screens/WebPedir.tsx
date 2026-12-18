import { copFormatter, cotizarMandado } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ArrowUpDown, Minus, Plus } from 'lucide-react';
import {
  img_1b611469,
  img_1cfcea97,
  img_36b4c297,
  img_49809b3d,
  img_ba504eb2,
  img_d1b9d809,
  img_f2f43f45,
} from '@domix/assets';
import styles from './WebPedir.module.css';
import { useWebPedirLogic } from './WebPedir.logic';

export function WebPedir() {
  const { toast } = useDomixFeedback();
  const [pickup, setPickup] = useState('Centro, Cra. 3 #2-10');
  const [dropoff, setDropoff] = useState('Zona Pesquera, casa azul');
  const [waitMinutes, setWaitMinutes] = useState(15);
  const {
    b_domicilio,
    b_encomienda,
    b_mandado,
    b_mensajeria,
    baseTxt,
    eta,
    extraTxt,
    g_domicilio,
    g_encomienda,
    g_mandado,
    g_mensajeria,
    km,
    mas,
    menos,
    ofertaTxt,
    p_domicilio,
    p_encomienda,
    p_mandado,
    p_mensajeria,
    s_domicilio,
    s_encomienda,
    s_mandado,
    s_mensajeria,
    svcN,
    tBg,
    tX,
    tgl,
    total,
    turbo,
    turboTxt,
  } = useWebPedirLogic();

  const mandadoQuote = cotizarMandado({ distanceKm: 3, waitMinutes });
  const mandadoFinal = mandadoQuote.total + (turbo ? 3500 : 0);
  const displayTotal = s_mandado ? copFormatter(mandadoFinal) : total;

  const swapAddresses = () => {
    setPickup(dropoff);
    setDropoff(pickup);
    toast('Direcciones invertidas.', 'info');
  };
  return (
    <>
      <div className={styles.s1}>
        <header className={styles.s2}>
          <div className={styles.s3}>
            <img src={img_d1b9d809} alt="Domix" className={styles.s4} />
            <nav aria-label="Principal" className={styles.s5}>
              <RouterLink to="/" className={styles.s7}>
                Inicio
              </RouterLink>
              <RouterLink to="/web/pedir" className={styles.s6}>
                Pedir
              </RouterLink>
              <RouterLink to="/logistica" className={styles.s7}>
                Logística
              </RouterLink>
              <RouterLink to="/pedidos" className={styles.s7}>
                Actividad
              </RouterLink>
            </nav>
            <RouterLink to="/cuenta" className={styles.s8}>
              <span className={styles.s9}>YR</span>$45.000
            </RouterLink>
          </div>
        </header>
        <main className={styles.s10}>
          <div className={styles.s11}>
            <div className={styles.s12}>
              <img src={img_1cfcea97} alt="Vista 3D real de Buenaventura" className={styles.s13} />
              <svg
                aria-hidden="true"
                viewBox="0 0 640 860"
                width="640"
                height="860"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s14}
              >
                <path
                  d="M116.3 820.7L121.9 815L128.3 809.2L142.2 792.9L144 789.8L144.7 788.1L144.4 786.4L142.9 784.6L135 778.2L116.7 761.8L114.7 759.9L113.5 757.6L113.3 755.3L112.4 744.8L109.3 722.5L106.9 702.8L106.2 689.9L106.7 687.4L107.9 683.4L111 675.3L116.2 664L127.4 644.1L135.8 631.7L141.6 621.5L156.9 602.4L160.1 597.7L163.8 590.9L166.8 582.9L175.7 571.2L178.1 567.4L184.2 556.3L205.8 519.9L209.3 513L212.6 507.4L224 486L226.5 480.9L230.1 470.8L232.6 463.9L239 451.3L245.4 436L248.7 427.7L251.4 418.5L252.3 410.8L254 405L253.5 403L251.9 395.4L251.3 387.6L247.4 370.8L245.2 355.6L245.2 352.6L247 348L246.7 345.6L243.8 334.3L240.8 326.3L236.4 317.2L235.5 313.5L232.6 302L230.5 291.4L228.5 282L225.7 270.1L225 263.8L223.5 256.7L223.2 250.4L219.6 227.3L217.9 206.9L216.3 199.8L214.7 190.3L214.3 182L213.1 176.2L211.7 169L210.9 163.7L208.7 154.2L204.3 136.9L203.2 131.8L203.2 128.7L202.8 128.1L201.1 126L198.2 121.3L195.5 117.3L193.1 114.6L191.7 113.4L187.5 110.1L182.5 104.4L181.1 103L178 100.5L176 98.2L173.6 96L172.9 94.5L170.8 86.9L170.7 85.4L171.2 83.3L171.6 81.7L172 80.9L172.7 80.4L175.3 79.4L185.9 76.7L189.9 75.8"
                  stroke="#FFFFFF"
                  strokeWidth="10"
                  opacity=".95"
                ></path>
                <path
                  d="M116.3 820.7L121.9 815L128.3 809.2L142.2 792.9L144 789.8L144.7 788.1L144.4 786.4L142.9 784.6L135 778.2L116.7 761.8L114.7 759.9L113.5 757.6L113.3 755.3L112.4 744.8L109.3 722.5L106.9 702.8L106.2 689.9L106.7 687.4L107.9 683.4L111 675.3L116.2 664L127.4 644.1L135.8 631.7L141.6 621.5L156.9 602.4L160.1 597.7L163.8 590.9L166.8 582.9L175.7 571.2L178.1 567.4L184.2 556.3L205.8 519.9L209.3 513L212.6 507.4L224 486L226.5 480.9L230.1 470.8L232.6 463.9L239 451.3L245.4 436L248.7 427.7L251.4 418.5L252.3 410.8L254 405L253.5 403L251.9 395.4L251.3 387.6L247.4 370.8L245.2 355.6L245.2 352.6L247 348L246.7 345.6L243.8 334.3L240.8 326.3L236.4 317.2L235.5 313.5L232.6 302L230.5 291.4L228.5 282L225.7 270.1L225 263.8L223.5 256.7L223.2 250.4L219.6 227.3L217.9 206.9L216.3 199.8L214.7 190.3L214.3 182L213.1 176.2L211.7 169L210.9 163.7L208.7 154.2L204.3 136.9L203.2 131.8L203.2 128.7L202.8 128.1L201.1 126L198.2 121.3L195.5 117.3L193.1 114.6L191.7 113.4L187.5 110.1L182.5 104.4L181.1 103L178 100.5L176 98.2L173.6 96L172.9 94.5L170.8 86.9L170.7 85.4L171.2 83.3L171.6 81.7L172 80.9L172.7 80.4L175.3 79.4L185.9 76.7L189.9 75.8"
                  stroke="#0E2238"
                  strokeWidth="6"
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset="0"
                  className={styles.s15}
                ></path>
              </svg>
              <span className={styles.s16}>Puente El Piñal</span>
              <span className={styles.s17}>Pueblo Nuevo</span>
              <span className={styles.s18}>Zona Pesquera</span>
              <span className={styles.s19}>Centro</span>
              <div className={styles.s20}>
                <span className={styles.s21}></span>
                <div className={styles.s22}>
                  <span className={styles.s23}>
                    <svg
                      aria-hidden="true"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={styles.s24}
                    >
                      <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"></path>
                      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path>
                      <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"></path>
                      <path d="M2 7h20"></path>
                      <path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"></path>
                    </svg>
                  </span>
                </div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>
                  <img src={img_1b611469} alt="Destino" className={styles.s27} />
                </div>
              </div>
              <span className={styles.s28}>© OpenStreetMap</span>
            </div>
            <div className={styles.s29}>
              <div>
                <div className={styles.s30}>Distancia</div>
                <div className={styles.s31}>{km}</div>
              </div>
              <div>
                <div className={styles.s30}>Llega en</div>
                <div className={styles.s31}>{eta}</div>
              </div>
            </div>
            <span className={styles.s32}>© OpenStreetMap</span>
          </div>
          <div className={styles.s33}>
            <h1 className={styles.s34}>¿Qué llevamos hoy?</h1>
            <div className={styles.s35}>
              <div className={styles.s36}>
                <div className={styles.s37}>
                  <span className={styles.s38}></span>
                  <span className={styles.s39}></span>
                  <span className={styles.s40}></span>
                </div>
                <div className={styles.s41}>
                  <div className={styles.s42}>
                    <label htmlFor="web-pickup" className={styles.s43}>
                      Recogemos en
                    </label>
                    <input
                      id="web-pickup"
                      value={pickup}
                      onChange={(e) => setPickup(e.target.value)}
                      placeholder="Barrio, calle y referencia"
                      className={styles.s44}
                      style={{
                        border: 0,
                        background: 'transparent',
                        width: '100%',
                        padding: 0,
                        font: 'inherit',
                        color: 'inherit',
                        outline: 'none',
                      }}
                    />
                  </div>
                  <div className={styles.s45}>
                    <label htmlFor="web-dropoff" className={styles.s43}>
                      Entregamos en
                    </label>
                    <input
                      id="web-dropoff"
                      value={dropoff}
                      onChange={(e) => setDropoff(e.target.value)}
                      placeholder="Destino exacto"
                      className={styles.s44}
                      style={{
                        border: 0,
                        background: 'transparent',
                        width: '100%',
                        padding: 0,
                        font: 'inherit',
                        color: 'inherit',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={swapAddresses}
                  aria-label="Invertir direcciones"
                  className={styles.s46}
                >
                  <ArrowUpDown
                    size={17}
                    strokeWidth={1.7}
                    aria-hidden="true"
                    style={{ flexShrink: '0' }}
                  />
                </button>
              </div>
            </div>
            <div className={styles.s47}>
              <div role="group" aria-label="Servicio" className={styles.s48}>
                <button
                  type="button"
                  onClick={p_domicilio}
                  aria-pressed={s_domicilio}
                  style={{
                    font: 'inherit',
                    cursor: 'pointer',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                    borderRadius: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    paddingTop: '8px',
                    paddingBottom: '10px',
                    paddingLeft: '2px',
                    paddingRight: '2px',
                    color: '#0E2238',
                    background: `${g_domicilio}`,
                    border: `2px solid ${b_domicilio}`,
                  }}
                >
                  <img src={img_ba504eb2} alt="" className={styles.s49} />
                  <span className={styles.s50}>Domicilio</span>
                </button>
                <button
                  type="button"
                  onClick={p_mensajeria}
                  aria-pressed={s_mensajeria}
                  style={{
                    font: 'inherit',
                    cursor: 'pointer',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                    borderRadius: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    paddingTop: '8px',
                    paddingBottom: '10px',
                    paddingLeft: '2px',
                    paddingRight: '2px',
                    color: '#0E2238',
                    background: `${g_mensajeria}`,
                    border: `2px solid ${b_mensajeria}`,
                  }}
                >
                  <img src={img_36b4c297} alt="" className={styles.s49} />
                  <span className={styles.s50}>Mensajería</span>
                </button>
                <button
                  type="button"
                  onClick={p_mandado}
                  aria-pressed={s_mandado}
                  style={{
                    font: 'inherit',
                    cursor: 'pointer',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                    borderRadius: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    paddingTop: '8px',
                    paddingBottom: '10px',
                    paddingLeft: '2px',
                    paddingRight: '2px',
                    color: '#0E2238',
                    background: `${g_mandado}`,
                    border: `2px solid ${b_mandado}`,
                  }}
                >
                  <img src={img_f2f43f45} alt="" className={styles.s49} />
                  <span className={styles.s50}>Mandado</span>
                </button>
                <button
                  type="button"
                  onClick={p_encomienda}
                  aria-pressed={s_encomienda}
                  style={{
                    font: 'inherit',
                    cursor: 'pointer',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                    borderRadius: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    paddingTop: '8px',
                    paddingBottom: '10px',
                    paddingLeft: '2px',
                    paddingRight: '2px',
                    color: '#0E2238',
                    background: `${g_encomienda}`,
                    border: `2px solid ${b_encomienda}`,
                  }}
                >
                  <img src={img_49809b3d} alt="" className={styles.s49} />
                  <span className={styles.s50}>Paquete</span>
                </button>
              </div>
            </div>
            <div className={styles.s51}>
              <span className={styles.s52}>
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
                  className={styles.s24}
                >
                  <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"></path>
                </svg>
              </span>
              <div className={styles.s41}>
                <div className={styles.s53}>Lo necesito ya</div>
                <div className={styles.s54}>Turbo, llega en 14 min por $3.500 más</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={turbo}
                aria-label="Activar Turbo"
                onClick={tgl}
                style={{
                  border: '0',
                  font: 'inherit',
                  cursor: 'pointer',
                  textDecoration: 'none',
                  boxSizing: 'border-box',
                  position: 'relative',
                  width: '50px',
                  height: '30px',
                  borderRadius: '15px',
                  flexShrink: '0',
                  padding: '0',
                  background: `${tBg}`,
                  transition: 'background .2s',
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: '2px',
                    width: '26px',
                    height: '26px',
                    borderRadius: '13px',
                    background: '#FFFFFF',
                    left: `${tX}`,
                    transition: 'left .2s',
                    boxShadow: '0 2px 5px rgba(14,34,56,.25)',
                  }}
                ></span>
              </button>
            </div>
            <div className={styles.s55}>
              <div className={styles.s56}>
                <div className={styles.s41}>
                  <div className={styles.s53}>Pon tu precio</div>
                  <div className={styles.s57}>{ofertaTxt}</div>
                </div>
                <button type="button" aria-label="Bajar 500" onClick={menos} className={styles.s58}>
                  <Minus
                    size={17}
                    strokeWidth={1.7}
                    aria-hidden="true"
                    style={{ flexShrink: '0' }}
                  />
                </button>
                <span className={styles.s59}>{displayTotal}</span>
                <button type="button" aria-label="Subir 500" onClick={mas} className={styles.s58}>
                  <Plus
                    size={17}
                    strokeWidth={1.7}
                    aria-hidden="true"
                    style={{ flexShrink: '0' }}
                  />
                </button>
              </div>
              {s_mandado ? (
                <div
                  style={{
                    background: '#FAF6EE',
                    border: '1px solid #EADDC7',
                    borderRadius: 16,
                    padding: '10px 14px',
                    marginTop: 8,
                    marginBottom: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>
                      Mandado / trámite (15 min incl.)
                    </div>
                    <div style={{ fontSize: 12, color: '#616E80' }}>
                      Base $5.000 · {mandadoQuote.extraWaitMinutes} min extra (+
                      {copFormatter(mandadoQuote.waitFee)}) · Pago previo Wompi/Saldo
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setWaitMinutes((m) => Math.max(0, m - 5))}
                      className={styles.s58}
                      aria-label="Restar 5 minutos"
                    >
                      −
                    </button>
                    <span
                      style={{ fontSize: 13, fontWeight: 700, minWidth: 44, textAlign: 'center' }}
                    >
                      {waitMinutes} min
                    </span>
                    <button
                      type="button"
                      onClick={() => setWaitMinutes((m) => Math.min(90, m + 5))}
                      className={styles.s58}
                      aria-label="Sumar 5 minutos"
                    >
                      +
                    </button>
                  </div>
                </div>
              ) : null}
              <div className={styles.s60}>
                <div className={styles.s61}>
                  <span className={styles.s62}>
                    {s_mandado ? 'Mandado, base 15 min' : `${svcN}, primeros 2 km`}
                  </span>
                  <span className={styles.s63}>{s_mandado ? '$5.000' : baseTxt}</span>
                </div>
                <div className={styles.s61}>
                  <span className={styles.s62}>
                    {s_mandado ? '3 km × $1.200 + espera' : '1,7 km más'}
                  </span>
                  <span className={styles.s63}>
                    {s_mandado
                      ? copFormatter(mandadoQuote.distanceFee + mandadoQuote.waitFee)
                      : extraTxt}
                  </span>
                </div>
                <div className={styles.s61}>
                  <span className={styles.s62}>Turbo</span>
                  <span className={styles.s63}>{turboTxt}</span>
                </div>
              </div>
            </div>
            <RouterLink to="/web/pago" className={styles.s64}>
              <span>
                {'Pagar '}
                {displayTotal}
              </span>
            </RouterLink>
          </div>
        </main>
      </div>
    </>
  );
}
