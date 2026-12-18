import { Link as RouterLink } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { img_77f2e2c3, img_8bb835da } from '@domix/assets';
import styles from './Chat.module.css';

export function Chat() {
  return (
    <>
      <div className={styles.s1}>
        <header className={styles.s2}>
          <RouterLink to="/seguimiento/:code" aria-label="Volver" className={styles.s3}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <div className={styles.s4}>
            <div className={styles.s5}>Jhon</div>
            <div className={styles.s6}>
              <span className={styles.s7}></span>Va en camino, 8 min
            </div>
          </div>
          <button type="button" aria-label="Llamar" className={styles.s8}>
            <svg
              aria-hidden="true"
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.s9}
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
            </svg>
          </button>
        </header>
        <div className={styles.s10}>
          <div className={styles.s11}>
            <div className={styles.s12}>
              Hola, Yuli. Ya recogí tu pedido, voy saliendo del Centro.
              <div className={styles.s13}>12:37</div>
            </div>
          </div>
          <div className={styles.s14}>
            <div className={styles.s15}>
              Gracias, Jhon. El timbre está dañado, me llamas porfa.
              <div className={styles.s13}>12:38</div>
            </div>
          </div>
          <div className={styles.s11}>
            <div className={styles.s16}>
              <button type="button" aria-label="Oír nota de voz" className={styles.s17}>
                <svg
                  aria-hidden="true"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s9}
                >
                  <polygon points="6 3 20 12 6 21 6 3"></polygon>
                </svg>
              </button>
              <span aria-hidden="true" className={styles.s18}>
                <span className={styles.s19}></span>
                <span className={styles.s20}></span>
                <span className={styles.s21}></span>
                <span className={styles.s22}></span>
                <span className={styles.s23}></span>
                <span className={styles.s24}></span>
                <span className={styles.s25}></span>
                <span className={styles.s26}></span>
                <span className={styles.s27}></span>
                <span className={styles.s28}></span>
                <span className={styles.s29}></span>
                <span className={styles.s30}></span>
                <span className={styles.s31}></span>
                <span className={styles.s32}></span>
                <span className={styles.s33}></span>
                <span className={styles.s34}></span>
              </span>
              <span className={styles.s35}>0:09</span>
            </div>
          </div>
          <RouterLink to="/seguimiento/:code" className={styles.s36}>
            <div className={styles.s37}>
              <img src={img_8bb835da} alt="Vista 3D real de Buenaventura" className={styles.s38} />
              <svg
                aria-hidden="true"
                viewBox="0 0 390 560"
                width="242"
                height="347"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s39}
              >
                <path
                  d="M-10.4 1754.5L127.2 1023.2L145.5 875.5L168 725.6L190.5 625.4L197.3 564.7L205.8 500.5L212.3 458.9L218.1 394.7L225.3 302.1L227.9 279.5L232.3 267.4L231.2 265L226.9 255.5L221.1 237L215.6 221.7L209.9 212L206.1 207.4L194.9 195.2L184.6 177L181.5 172.6L174.2 164.8L170.9 158L165.8 151.6L165.8 147.8L169.4 130.1L171.1 126.7L175.7 122.6L179 119.4L181 118.1L183.8 117.3L193.3 116.2L229.1 114.6L242.6 114.1"
                  stroke="#FFFFFF"
                  strokeWidth="14.516129032258064"
                  opacity=".95"
                ></path>
                <path
                  d="M233.4 358.3L225.3 302.1L227.9 279.5L232.3 267.4L231.2 265L226.9 255.5L221.1 237L215.6 221.7L209.9 212L206.1 207.4L194.9 195.2L184.6 177L181.5 172.6L174.2 164.8L170.9 158L165.8 151.6L165.8 147.8L169.4 130.1L171.1 126.7L175.7 122.6L179 119.4L181 118.1L183.8 117.3L193.3 116.2L229.1 114.6L242.6 114.1"
                  stroke="#9AA7B5"
                  strokeWidth="8.064516129032258"
                  strokeDasharray="1.6129032258064517 15.32258064516129"
                ></path>
                <path
                  d="M-10.4 1754.5L127.2 1023.2L145.5 875.5L168 725.6L190.5 625.4L197.3 564.7L205.8 500.5L212.3 458.9L233.4 358.3"
                  stroke="#6E8F52"
                  strokeWidth="8.064516129032258"
                ></path>
              </svg>
              <div className={styles.s40}>
                <span className={styles.s41}></span>
                <span className={styles.s42}>
                  <img src={img_77f2e2c3} alt="Repartidor" className={styles.s43} />
                </span>
              </div>
              <span className={styles.s44}>© OpenStreetMap</span>
            </div>
            <span className={styles.s45}>Jhon está aquí</span>
          </RouterLink>
        </div>
        <div className={styles.s46}>
          <div className={styles.s47}>
            <button type="button" className={styles.s48}>
              Ya salgo
            </button>
            <button type="button" className={styles.s48}>
              Déjalo con Paola
            </button>
            <button type="button" className={styles.s48}>
              Estoy en la puerta
            </button>
          </div>
          <div className={styles.s49}>
            <label className={styles.s50}>
              <input placeholder="Escríbele a Jhon" aria-label="Mensaje" className={styles.s51} />
              <button type="button" aria-label="Enviar foto" className={styles.s52}>
                <svg
                  aria-hidden="true"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s9}
                >
                  <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path>
                  <circle cx="12" cy="13" r="3"></circle>
                </svg>
              </button>
            </label>
            <button type="button" aria-label="Grabar nota de voz" className={styles.s53}>
              <svg
                aria-hidden="true"
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s9}
              >
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                <line x1="12" x2="12" y1="19" y2="22"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
