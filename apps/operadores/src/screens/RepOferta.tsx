import { useDomixFeedback } from '@domix/ui';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { X } from 'lucide-react';
import { img_1959f9ad, img_ba504eb2 } from '@domix/assets';
import styles from './RepOferta.module.css';

export function RepOferta() {
  const [secondsLeft, setSecondsLeft] = useState(18);
  const navigate = useNavigate();
  const { toast } = useDomixFeedback();

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 18 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const strokeOffset = Math.round(((18 - secondsLeft) / 18) * 207);
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <img src={img_1959f9ad} alt="Vista 3D real de Buenaventura" className={styles.s3} />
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
              stroke="#0D1D2F"
              strokeWidth="9"
              opacity=".95"
            ></path>
            <path
              d="M124.6 350.2L126.9 347.9L129.5 345.5L135.1 338.9L135.8 337.6L136 336.9L135.9 336.2L135.2 335.5L131.9 332.9L124 326.2L123.1 325.4L122.6 324.4L122.5 323.5L122 319.2L120.3 310L119.1 301.8L118.6 296.5L118.8 295.5L119.2 293.8L120.4 290.4L122.4 285.7L126.9 277.4L130.3 272.2L132.6 268L138.9 259.9L140.1 257.9L141.6 255.1L142.8 251.7L146.4 246.8L147.4 245.2L149.9 240.4L158.6 225L160 222L161.4 219.6L166 210.5L167.1 208.3L168.5 203.9L169.5 201L172.1 195.6L174.7 188.9L176.1 185.4L177.1 181.4L177.4 178L178.1 175.5L177.9 174.6L177.1 171.3L176.8 167.9L174.9 160.6L173.9 154L173.8 152.6L174.5 150.6L174.4 149.5L173 144.6L171.6 141.1L169.7 137L169.2 135.4L167.8 130.4L166.8 125.6L165.8 121.5L164.5 116.2L164.1 113.4L163.4 110.3L163.2 107.5L161.4 97.1L160.4 88L159.6 84.8L158.8 80.5L158.5 76.8L157.9 74.1L157.2 70.9L156.8 68.5L155.7 64.2L153.6 56.3L153.1 54L153 52.6L152.8 52.4L152.1 51.4L150.7 49.2L149.5 47.4L148.4 46.2L147.8 45.6L145.9 44.1L143.6 41.6L142.9 40.9L141.6 39.8L140.7 38.7L139.5 37.7L139.2 37L138.2 33.5L138.1 32.8L138.3 31.9L138.5 31.1L138.6 30.8L138.9 30.5L140.1 30.1L144.7 28.9L146.5 28.4"
              stroke="#B5CE9E"
              strokeWidth="5"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset="0"
              className={styles.s5}
            ></path>
          </svg>
          <span className={styles.s6}>Recoges en el Centro</span>
          <span className={styles.s7}>Zona Pesquera</span>
          <div className={styles.s8}>
            <span className={styles.s9}></span>
            <div className={styles.s10}>
              <span className={styles.s11}>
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
                  className={styles.s12}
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
          <div className={styles.s13}>
            <span className={styles.s9}></span>
            <div className={styles.s10}>
              <span className={styles.s14}>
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
                  className={styles.s12}
                >
                  <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>
                  <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                </svg>
              </span>
            </div>
          </div>
          <span className={styles.s15}>© OpenStreetMap</span>
        </div>
        <span className={styles.s16}>© OpenStreetMap</span>
        <div className={styles.s17}>
          <div className={styles.s18}>
            <div>
              <span className={styles.s19}>
                <svg
                  aria-hidden="true"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s12}
                >
                  <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"></path>
                </svg>
                Domicilio Turbo
              </span>
              <div className={styles.s20}>$8.050</div>
              <div className={styles.s21}>para ti, de $11.500</div>
            </div>
            <div
              role="timer"
              aria-label={`${secondsLeft} segundos para aceptar`}
              className={styles.s22}
            >
              <svg
                aria-hidden="true"
                width="76"
                height="76"
                viewBox="0 0 76 76"
                fill="none"
                strokeWidth="6"
              >
                <circle cx="38" cy="38" r="33" stroke="#E0CFB4"></circle>
                <circle
                  cx="38"
                  cy="38"
                  r="33"
                  stroke="#0E2238"
                  strokeLinecap="round"
                  strokeDasharray="207"
                  strokeDashoffset={strokeOffset}
                  transform="rotate(-90 38 38)"
                ></circle>
              </svg>
              <span className={styles.s23}>{secondsLeft}</span>
            </div>
          </div>
          <div className={styles.s24}>
            <div>
              <div className={styles.s25}>1,1 km</div>
              <div className={styles.s26}>para recoger</div>
            </div>
            <div>
              <div className={styles.s25}>3,7 km</div>
              <div className={styles.s26}>de recorrido</div>
            </div>
            <div>
              <div className={styles.s25}>14 min</div>
              <div className={styles.s26}>para entregar</div>
            </div>
          </div>
          <div className={styles.s27}>
            <img src={img_ba504eb2} alt="" className={styles.s28} />
            <div className={styles.s29}>
              <div className={styles.s30}>Centro a Zona Pesquera</div>
              <div className={styles.s26}>Comida, bolsa mediana. Ya está pagado.</div>
            </div>
          </div>
          <div className={styles.s31}>
            <button
              type="button"
              aria-label="Rechazar"
              onClick={() => {
                toast('Oferta rechazada. Sigues en línea para el siguiente pedido.', 'info');
                navigate('/home');
              }}
              className={styles.s32}
            >
              <X size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            </button>
            <RouterLink
              to="/home/entrega"
              onClick={() => toast('Pedido aceptado. Dirígete al punto de recogida.', 'success')}
              className={styles.s33}
            >
              Aceptar pedido
            </RouterLink>
          </div>
        </div>
      </div>
    </>
  );
}
