import { Link as RouterLink } from 'react-router';
import { Banknote, User } from 'lucide-react';
import { img_2016ced8, img_49809b3d, img_ba504eb2, img_c26a806b } from '@domix/assets';
import styles from './RepGanancias.module.css';

export function RepGanancias() {
  return (
    <>
      <div className={styles.s1}>
        <main className={styles.s2}>
          <div className={styles.s3}>
            <div className={styles.s4}>Para retirar</div>
            <h1 className={styles.s5}>$98.200</h1>
            <div className={styles.s6}>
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
                className={styles.s7}
              >
                <path d="M8 2v4"></path>
                <path d="M16 2v4"></path>
                <rect width="18" height="18" x="3" y="4" rx="2"></rect>
                <path d="M3 10h18"></path>
                <path d="m9 16 2 2 4-4"></path>
              </svg>
              Mañana a las 2:00 p. m.
            </div>
            <div className={styles.s8}>a tu cuenta Nequi</div>
            <span className={styles.s9}>
              <div className={styles.s10}>
                <img src={img_c26a806b} alt="Billetera" className={styles.s11} />
              </div>
            </span>
          </div>
          <section className={styles.s12}>
            <div className={styles.s13}>
              <h2 className={styles.s14}>Tu semana</h2>
              <span className={styles.s15}>$352.500</span>
            </div>
            <div
              role="img"
              aria-label="Ganancias diarias: viernes 52.400, sábado 61.800, domingo 38.200, lunes 44.600, martes 57.300, miércoles 49.900 y hoy 48.300 pesos"
              className={styles.s16}
            >
              <div title="$52.400" className={styles.s17}>
                <span className={styles.s18}>52,4</span>
                <span className={styles.s19}></span>
                <span className={styles.s20}>V</span>
              </div>
              <div title="$61.800" className={styles.s17}>
                <span className={styles.s18}>61,8</span>
                <span className={styles.s21}></span>
                <span className={styles.s20}>S</span>
              </div>
              <div title="$38.200" className={styles.s17}>
                <span className={styles.s18}>38,2</span>
                <span className={styles.s22}></span>
                <span className={styles.s20}>D</span>
              </div>
              <div title="$44.600" className={styles.s17}>
                <span className={styles.s18}>44,6</span>
                <span className={styles.s23}></span>
                <span className={styles.s20}>L</span>
              </div>
              <div title="$57.300" className={styles.s17}>
                <span className={styles.s18}>57,3</span>
                <span className={styles.s24}></span>
                <span className={styles.s20}>M</span>
              </div>
              <div title="$49.900" className={styles.s17}>
                <span className={styles.s18}>49,9</span>
                <span className={styles.s25}></span>
                <span className={styles.s20}>M</span>
              </div>
              <div title="$48.300" className={styles.s17}>
                <span className={styles.s26}>48,3</span>
                <span className={styles.s27}></span>
                <span className={styles.s28}>Hoy</span>
              </div>
            </div>
            <div className={styles.s29}>En miles de pesos</div>
          </section>
          <section>
            <div className={styles.s30}>
              <span className={styles.s31}>
                <img src={img_ba504eb2} alt="" className={styles.s32} />
              </span>
              <div className={styles.s33}>
                <div className={styles.s34}>Turbo a Zona Pesquera</div>
                <div className={styles.s35}>Hoy, 11:48 a. m.</div>
              </div>
              <span className={styles.s36}>+$8.050</span>
            </div>
            <div className={styles.s30}>
              <span className={styles.s31}>
                <img src={img_49809b3d} alt="" className={styles.s32} />
              </span>
              <div className={styles.s33}>
                <div className={styles.s34}>Encomienda a Bellavista</div>
                <div className={styles.s35}>Hoy, 10:20 a. m.</div>
              </div>
              <span className={styles.s36}>+$7.140</span>
            </div>
            <div className={styles.s30}>
              <span className={styles.s31}>
                <img src={img_2016ced8} alt="" className={styles.s32} />
              </span>
              <div className={styles.s33}>
                <div className={styles.s34}>Regalo de Domix</div>
                <div className={styles.s35}>Ayer, por 50 entregas</div>
              </div>
              <span className={styles.s36}>+$10.000</span>
            </div>
          </section>
        </main>
        <nav aria-label="Principal" className={styles.s37}>
          <RouterLink to="/home" aria-label="Cabina" className={styles.s38}>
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
              className={styles.s7}
            >
              <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
            </svg>
          </RouterLink>
          <RouterLink to="/home/entrega" aria-label="Entregas" className={styles.s38}>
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
              className={styles.s7}
            >
              <path d="m16 16 2 2 4-4"></path>
              <path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"></path>
              <path d="m7.5 4.27 9 5.15"></path>
              <polyline points="3.29 7 12 12 20.71 7"></polyline>
              <line x1="12" x2="12" y1="22" y2="12"></line>
            </svg>
          </RouterLink>
          <RouterLink to="/ganancias" aria-current="page" className={styles.s39}>
            <Banknote size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            Ganancias
          </RouterLink>
          <RouterLink to="/cuenta" aria-label="Cuenta" className={styles.s38}>
            <User size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
