import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront } from 'lucide-react';
import { img_c26a806b } from '@domix/assets';
import styles from './PlacaLiquidacion.module.css';

export function PlacaLiquidacion() {
  return (
    <>
      <div className={styles.s1}>
        <main className={styles.s2}>
          <div className={styles.s3}>
            <div>
              <div className={styles.s4}>Vienen en camino</div>
              <h1 className={styles.s5}>$182.000</h1>
              <div className={styles.s6}>a tu Bancolombia, antes de 48 h</div>
            </div>
            <div className={styles.s7}>
              <img src={img_c26a806b} alt="Billetera" className={styles.s8} />
            </div>
          </div>
          <section className={styles.s9}>
            <h2 className={styles.s10}>De cada puesto de $70.000</h2>
            <div
              role="img"
              aria-label="De 70.000 pesos: 49.000 en efectivo, 14.000 en dispersión y 7.000 para Domix"
              className={styles.s11}
            >
              <span className={styles.s12}></span>
              <span className={styles.s13}></span>
              <span className={styles.s14}></span>
            </div>
            <div className={styles.s15}>
              <span className={styles.s16}></span>
              <span className={styles.s17}>Te pagan al subir</span>
              <span className={styles.s18}>$49.000</span>
            </div>
            <div className={styles.s15}>
              <span className={styles.s19}></span>
              <span className={styles.s17}>Te lo enviamos en 48 h</span>
              <span className={styles.s18}>$14.000</span>
            </div>
            <div className={styles.s15}>
              <span className={styles.s20}></span>
              <span className={styles.s17}>Domix, 10%</span>
              <span className={styles.s18}>$7.000</span>
            </div>
            <div className={styles.s21}>
              <span>Para ti</span>
              <span className={styles.s22}>$63.000</span>
            </div>
          </section>
          <section>
            <h2 className={styles.s23}>Tus viajes</h2>
            <div className={styles.s24}>
              <span className={styles.s25}>
                <BusFront
                  size={19}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
              </span>
              <div className={styles.s26}>
                <div className={styles.s27}>Hoy, a Cali</div>
                <div className={styles.s28}>4 puestos</div>
              </div>
              <div className={styles.s29}>
                <div className={styles.s30}>$56.000</div>
                <div className={styles.s31}>Al terminar</div>
              </div>
            </div>
            <div className={styles.s24}>
              <span className={styles.s25}>
                <BusFront
                  size={19}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
              </span>
              <div className={styles.s26}>
                <div className={styles.s27}>Ayer, a Buenaventura</div>
                <div className={styles.s28}>9 puestos</div>
              </div>
              <div className={styles.s29}>
                <div className={styles.s30}>$126.000</div>
                <div className={styles.s32}>Faltan 22 h</div>
              </div>
            </div>
            <div className={styles.s24}>
              <span className={styles.s25}>
                <BusFront
                  size={19}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
              </span>
              <div className={styles.s26}>
                <div className={styles.s27}>15 dic, a Cali</div>
                <div className={styles.s28}>11 puestos</div>
              </div>
              <div className={styles.s29}>
                <div className={styles.s30}>$154.000</div>
                <div className={styles.s31}>Pagado</div>
              </div>
            </div>
          </section>
        </main>
        <nav aria-label="Principal" className={styles.s33}>
          <RouterLink to="/cali" aria-label="Mi salida" className={styles.s34}>
            <BusFront size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <RouterLink to="/cali/programar" aria-label="Programar" className={styles.s34}>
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
              className={styles.s35}
            >
              <path d="M8 2v4"></path>
              <path d="M16 2v4"></path>
              <path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8"></path>
              <path d="M3 10h18"></path>
              <path d="M16 19h6"></path>
              <path d="M19 16v6"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cali/encomienda" aria-label="Carga" className={styles.s34}>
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
              className={styles.s35}
            >
              <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
              <path d="M12 22V12"></path>
              <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
              <path d="m7.5 4.27 9 5.15"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cali/liquidacion" aria-current="page" className={styles.s36}>
            <Banknote size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            Pagos
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
