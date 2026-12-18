import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { User } from 'lucide-react';
import { img_48eacd18, img_49809b3d, img_bc39efbf, img_f56f6ab7 } from '@domix/assets';
import styles from './Actividad.module.css';

type FilterTab = 'en_camino' | 'anteriores' | 'programados';

export function Actividad() {
  const [tab, setTab] = useState<FilterTab>('en_camino');
  const showActiveUrban = tab === 'en_camino';
  const showScheduledCali = tab === 'en_camino' || tab === 'programados';
  const showPast = tab === 'en_camino' || tab === 'anteriores';

  return (
    <>
      <div className={styles.s1}>
        <main className={styles.s2}>
          <h1 className={styles.s3}>Lo tuyo</h1>
          <div role="group" aria-label="Filtro" className={styles.s4}>
            <button
              type="button"
              onClick={() => setTab('en_camino')}
              aria-pressed={tab === 'en_camino'}
              className={tab === 'en_camino' ? styles.s5 : styles.s6}
            >
              En camino
            </button>
            <button
              type="button"
              onClick={() => setTab('anteriores')}
              aria-pressed={tab === 'anteriores'}
              className={tab === 'anteriores' ? styles.s5 : styles.s6}
            >
              Anteriores
            </button>
            <button
              type="button"
              onClick={() => setTab('programados')}
              aria-pressed={tab === 'programados'}
              className={tab === 'programados' ? styles.s5 : styles.s6}
            >
              Programados
            </button>
          </div>
          {showActiveUrban ? (
            <RouterLink to="/seguimiento/DMX-4821" className={styles.s7}>
              <span className={styles.s8}>En camino</span>
              <span className={styles.s9}>Domicilio</span>
              <span className={styles.s10}>
                <div role="img" aria-label="Paso 3 de 4" className={styles.s11}>
                  <span className={styles.s12}></span>
                  <span className={styles.s13}></span>
                  <span className={styles.s12}></span>
                  <span className={styles.s13}></span>
                  <span className={styles.s14}></span>
                  <span className={styles.s15}></span>
                  <span className={styles.s16}></span>
                </div>
              </span>
              <span className={styles.s17}>
                <span>
                  <span className={styles.s18}>Sale de</span>
                  <span className={styles.s19}>Centro</span>
                </span>
                <span>
                  <span className={styles.s18}>Llega</span>
                  <span className={styles.s19}>12:56</span>
                </span>
              </span>
              <span className={styles.s20}>
                <div className={styles.s21}>
                  <img src={img_49809b3d} alt="" className={styles.s22} />
                </div>
              </span>
            </RouterLink>
          ) : null}
          {showScheduledCali ? (
            <RouterLink to="/cali/ticket" className={styles.s23}>
              <span className={styles.s8}>Hoy, 2:00 p. m.</span>
              <span className={styles.s9}>Puesto 6 a Cali</span>
              <span className={styles.s10}>
                <div role="img" aria-label="Paso 2 de 4" className={styles.s11}>
                  <span className={styles.s12}></span>
                  <span className={styles.s13}></span>
                  <span className={styles.s14}></span>
                  <span className={styles.s15}></span>
                  <span className={styles.s16}></span>
                  <span className={styles.s15}></span>
                  <span className={styles.s16}></span>
                </div>
              </span>
              <span className={styles.s17}>
                <span>
                  <span className={styles.s18}>Placa</span>
                  <span className={styles.s19}>WXK 482</span>
                </span>
                <span>
                  <span className={styles.s18}>Al subir</span>
                  <span className={styles.s19}>$49.000</span>
                </span>
              </span>
              <span className={styles.s20}>
                <div role="img" aria-label="Van" className={styles.s24}>
                  <img src={img_bc39efbf} alt="" className={styles.s25} />
                </div>
              </span>
            </RouterLink>
          ) : null}
          {showPast ? (
            <section>
              <h2 className={styles.s26}>Esta semana</h2>
              <RouterLink to="/seguimiento/:code/entregado" className={styles.s27}>
                <span className={styles.s28}>
                  <img src={img_49809b3d} alt="" className={styles.s29} />
                </span>
                <span className={styles.s30}>
                  <span className={styles.s31}>Encomienda a Bellavista</span>
                  <span className={styles.s32}>Ayer, 4:12 p. m.</span>
                </span>
                <span className={styles.s33}>$10.200</span>
              </RouterLink>
              <RouterLink to="/seguimiento/:code/entregado" className={styles.s27}>
                <span className={styles.s28}>
                  <img src={img_48eacd18} alt="" className={styles.s29} />
                </span>
                <span className={styles.s30}>
                  <span className={styles.s31}>Autorización en la EPS</span>
                  <span className={styles.s32}>Ayer, 9:40 a. m.</span>
                </span>
                <span className={styles.s33}>$7.000</span>
              </RouterLink>
              <RouterLink to="/seguimiento/:code/entregado" className={styles.s27}>
                <span className={styles.s28}>
                  <img src={img_f56f6ab7} alt="" className={styles.s29} />
                </span>
                <span className={styles.s30}>
                  <span className={styles.s31}>12 envíos de tu tienda</span>
                  <span className={styles.s32}>Martes, 3:20 p. m.</span>
                </span>
                <span className={styles.s33}>$54.000</span>
              </RouterLink>
            </section>
          ) : null}
        </main>
        <nav aria-label="Principal" className={styles.s34}>
          <RouterLink to="/" aria-label="Inicio" className={styles.s35}>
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
              className={styles.s36}
            >
              <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>
              <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/logistica" aria-label="Logística" className={styles.s35}>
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
              className={styles.s36}
            >
              <path d="M12 10.189V14"></path>
              <path d="M12 2v3"></path>
              <path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"></path>
              <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76"></path>
              <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/pedidos" aria-current="page" className={styles.s37}>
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
              className={styles.s36}
            >
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"></path>
              <path d="M14 8H8"></path>
              <path d="M16 12H8"></path>
              <path d="M13 16H8"></path>
            </svg>
            Actividad
          </RouterLink>
          <RouterLink to="/cuenta" aria-label="Cuenta" className={styles.s35}>
            <User size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
