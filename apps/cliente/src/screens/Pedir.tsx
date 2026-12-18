import { copFormatter, cotizarMandado } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft, ArrowUpDown } from 'lucide-react';
import {
  img_1b611469,
  img_36b4c297,
  img_49809b3d,
  img_ba504eb2,
  img_f2f43f45,
  img_f47fae34,
} from '@domix/assets';
import styles from './Pedir.module.css';
import { usePedirLogic } from './Pedir.logic';

export function Pedir() {
  const { toast } = useDomixFeedback();
  const [pickup, setPickup] = useState(
    () =>
      (typeof window !== 'undefined' &&
        (new URLSearchParams(window.location.search).get('from') ||
          sessionStorage.getItem('domix_pickup_address'))) ||
      'Centro, Cra. 3 #2-10',
  );
  const [dropoff, setDropoff] = useState(
    () =>
      (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('to')) ||
      'Zona Pesquera, casa azul',
  );
  const [waitMinutes, setWaitMinutes] = useState(15);
  const {
    b_domicilio,
    b_encomienda,
    b_mandado,
    b_mensajeria,
    eta,
    g_domicilio,
    g_encomienda,
    g_mandado,
    g_mensajeria,
    km,
    p_domicilio,
    p_encomienda,
    p_mandado,
    p_mensajeria,
    s_domicilio,
    s_encomienda,
    s_mandado,
    s_mensajeria,
    tBg,
    tX,
    tgl,
    total,
    turbo,
  } = usePedirLogic();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const tipo = new URLSearchParams(window.location.search).get('tipo');
    if (tipo === 'mandado') p_mandado();
    else if (tipo === 'domicilio') p_domicilio();
    // Ejecutar solo al montar según query string inicial.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        <div className={styles.s2}>
          <img src={img_f47fae34} alt="Vista 3D real de Buenaventura" className={styles.s3} />
          <svg
            aria-hidden="true"
            viewBox="0 0 390 400"
            width="390"
            height="400"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={styles.s4}
          >
            <path
              d="M124.6 350.2L126.9 347.9L129.5 345.5L135.1 338.9L135.8 337.6L136 336.9L135.9 336.2L135.2 335.5L131.9 332.9L124 326.2L123.1 325.4L122.6 324.4L122.5 323.5L122 319.2L120.3 310L119.1 301.8L118.6 296.5L118.8 295.5L119.2 293.8L120.4 290.4L122.4 285.7L126.9 277.4L130.3 272.2L132.6 268L138.9 259.9L140.1 257.9L141.6 255.1L142.8 251.7L146.4 246.8L147.4 245.2L149.9 240.4L158.6 225L160 222L161.4 219.6L166 210.5L167.1 208.3L168.5 203.9L169.5 201L172.1 195.6L174.7 188.9L176.1 185.4L177.1 181.4L177.4 178L178.1 175.5L177.9 174.6L177.1 171.3L176.8 167.9L174.9 160.6L173.9 154L173.8 152.6L174.5 150.6L174.4 149.5L173 144.6L171.6 141.1L169.7 137L169.2 135.4L167.8 130.4L166.8 125.6L165.8 121.5L164.5 116.2L164.1 113.4L163.4 110.3L163.2 107.5L161.4 97.1L160.4 88L159.6 84.8L158.8 80.5L158.5 76.8L157.9 74.1L157.2 70.9L156.8 68.5L155.7 64.2L153.6 56.3L153.1 54L153 52.6L152.8 52.4L152.1 51.4L150.7 49.2L149.5 47.4L148.4 46.2L147.8 45.6L145.9 44.1L143.6 41.6L142.9 40.9L141.6 39.8L140.7 38.7L139.5 37.7L139.2 37L138.2 33.5L138.1 32.8L138.3 31.9L138.5 31.1L138.6 30.8L138.9 30.5L140.1 30.1L144.7 28.9L146.5 28.4"
              stroke="#FFFFFF"
              strokeWidth="9"
              opacity=".95"
            ></path>
            <path
              d="M124.6 350.2L126.9 347.9L129.5 345.5L135.1 338.9L135.8 337.6L136 336.9L135.9 336.2L135.2 335.5L131.9 332.9L124 326.2L123.1 325.4L122.6 324.4L122.5 323.5L122 319.2L120.3 310L119.1 301.8L118.6 296.5L118.8 295.5L119.2 293.8L120.4 290.4L122.4 285.7L126.9 277.4L130.3 272.2L132.6 268L138.9 259.9L140.1 257.9L141.6 255.1L142.8 251.7L146.4 246.8L147.4 245.2L149.9 240.4L158.6 225L160 222L161.4 219.6L166 210.5L167.1 208.3L168.5 203.9L169.5 201L172.1 195.6L174.7 188.9L176.1 185.4L177.1 181.4L177.4 178L178.1 175.5L177.9 174.6L177.1 171.3L176.8 167.9L174.9 160.6L173.9 154L173.8 152.6L174.5 150.6L174.4 149.5L173 144.6L171.6 141.1L169.7 137L169.2 135.4L167.8 130.4L166.8 125.6L165.8 121.5L164.5 116.2L164.1 113.4L163.4 110.3L163.2 107.5L161.4 97.1L160.4 88L159.6 84.8L158.8 80.5L158.5 76.8L157.9 74.1L157.2 70.9L156.8 68.5L155.7 64.2L153.6 56.3L153.1 54L153 52.6L152.8 52.4L152.1 51.4L150.7 49.2L149.5 47.4L148.4 46.2L147.8 45.6L145.9 44.1L143.6 41.6L142.9 40.9L141.6 39.8L140.7 38.7L139.5 37.7L139.2 37L138.2 33.5L138.1 32.8L138.3 31.9L138.5 31.1L138.6 30.8L138.9 30.5L140.1 30.1L144.7 28.9L146.5 28.4"
              stroke="#0E2238"
              strokeWidth="5"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset="0"
              className={styles.s5}
            ></path>
          </svg>
          <span className={styles.s6}>Puente El Piñal</span>
          <span className={styles.s7}>Pueblo Nuevo</span>
          <span className={styles.s8}>Centro</span>
          <div className={styles.s9}></div>
          <div className={styles.s10}>
            <span className={styles.s11}></span>
            <div className={styles.s12}>
              <span className={styles.s13}>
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
                  className={styles.s14}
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
          <div className={styles.s15}>
            <div className={styles.s16}>
              <img src={img_1b611469} alt="Destino" className={styles.s17} />
            </div>
          </div>
          <span className={styles.s18}>© OpenStreetMap</span>
        </div>
        <div className={styles.s19}>
          <RouterLink to="/" aria-label="Volver" className={styles.s20}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </div>
        <span className={styles.s21}>© OpenStreetMap</span>
        <div className={styles.s22}>
          <span className={styles.s23}></span>
          <div className={styles.s24}>
            <div className={styles.s25}>
              <span className={styles.s26}></span>
              <span className={styles.s27}></span>
              <span className={styles.s28}></span>
            </div>
            <div className={styles.s29}>
              <div className={styles.s30}>
                <label htmlFor="pedir-pickup" className={styles.s31}>
                  Recogemos en
                </label>
                <input
                  id="pedir-pickup"
                  value={pickup}
                  onChange={(e) => {
                    setPickup(e.target.value);
                    sessionStorage.setItem('domix_pickup_address', e.target.value);
                  }}
                  placeholder="Barrio, calle y referencia"
                  className={styles.s32}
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
              <div className={styles.s33}>
                <label htmlFor="pedir-dropoff" className={styles.s31}>
                  Entregamos en
                </label>
                <input
                  id="pedir-dropoff"
                  value={dropoff}
                  onChange={(e) => {
                    setDropoff(e.target.value);
                    sessionStorage.setItem('domix_dropoff_address', e.target.value);
                  }}
                  placeholder="Destino exacto"
                  className={styles.s32}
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
              className={styles.s34}
            >
              <ArrowUpDown
                size={17}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
            </button>
          </div>
          <div role="group" aria-label="Servicio" className={styles.s35}>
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
              <img src={img_ba504eb2} alt="" className={styles.s36} />
              <span className={styles.s37}>Domicilio</span>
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
              <img src={img_36b4c297} alt="" className={styles.s36} />
              <span className={styles.s37}>Mensajería</span>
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
              <img src={img_f2f43f45} alt="" className={styles.s36} />
              <span className={styles.s37}>Mandado</span>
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
              <img src={img_49809b3d} alt="" className={styles.s36} />
              <span className={styles.s37}>Paquete</span>
            </button>
          </div>
          <div className={styles.s38}>
            <span className={styles.s39}>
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
                className={styles.s14}
              >
                <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"></path>
              </svg>
            </span>
            <div className={styles.s29}>
              <div className={styles.s40}>Lo necesito ya</div>
              <div className={styles.s41}>Turbo, llega en 14 min por $3.500 más</div>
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
          {s_mandado ? (
            <div
              style={{
                background: '#FAF6EE',
                border: '1px solid #EADDC7',
                borderRadius: 18,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                marginBottom: 12,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0E2238' }}>
                    Tiempo de espera / compra
                  </div>
                  <div style={{ fontSize: 12, color: '#616E80' }}>
                    Incluye compras, filas y trámites · Base 15 min ($5.000) gratis, luego $250/min
                    extra
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    aria-label="Restar 5 minutos de espera"
                    onClick={() => setWaitMinutes((m) => Math.max(0, m - 5))}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      border: '1px solid #D7D0C4',
                      background: '#FFFFFF',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    −
                  </button>
                  <span
                    style={{
                      minWidth: 48,
                      textAlign: 'center',
                      fontSize: 13,
                      fontWeight: 700,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {waitMinutes} min
                  </span>
                  <button
                    type="button"
                    aria-label="Sumar 5 minutos de espera"
                    onClick={() => setWaitMinutes((m) => Math.min(90, m + 5))}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      border: '1px solid #D7D0C4',
                      background: '#FFFFFF',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
              <div style={{ fontSize: 12, color: '#436527', fontWeight: 600 }}>
                Fórmula: $5.000 base + 3 km ($3.600) + {mandadoQuote.extraWaitMinutes} min extra (
                {copFormatter(mandadoQuote.waitFee)}){turbo ? ' + $3.500 Turbo' : ''} · Pago previo
                Saldo Domix o Wompi
              </div>
            </div>
          ) : null}
          <div className={styles.s42}>
            <div>
              <div className={styles.s43}>
                {km}
                {', '}
                {eta}
              </div>
              <div className={styles.s44}>{displayTotal}</div>
            </div>
            <div className={styles.s29}>
              <RouterLink
                to="/pedir/paquete"
                onClick={() => {
                  sessionStorage.setItem('domix_pickup_address', pickup);
                  sessionStorage.setItem('domix_dropoff_address', dropoff);
                  sessionStorage.setItem('domix_quoted_total', displayTotal);
                }}
                className={styles.s45}
              >
                <span>Seguir</span>
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
