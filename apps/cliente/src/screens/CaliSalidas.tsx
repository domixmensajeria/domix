import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft, ArrowUpDown, Ticket, User } from 'lucide-react';
import { img_1c130f49 } from '@domix/assets';
import styles from './CaliSalidas.module.css';
import { useCaliSalidasLogic } from './CaliSalidas.logic';

const DATES = [
  { id: '17', day: 'Hoy', num: '17' },
  { id: '18', day: 'Vie', num: '18' },
  { id: '19', day: 'Sáb', num: '19' },
  { id: '20', day: 'Dom', num: '20' },
  { id: '21', day: 'Lun', num: '21' },
];

export function CaliSalidas() {
  const { a, de, inv } = useCaliSalidasLogic();
  const [selectedDay, setSelectedDay] = useState('17');
  const { toast } = useDomixFeedback();
  return (
    <>
      <div className={styles.s1}>
        <div style={{ position: 'relative', minHeight: '760px', flex: '1 0 auto' }}>
          <img src={img_1c130f49} alt="Van blanca en la vía a Cali" className={styles.s2} />
          <div className={styles.s3}>
            <RouterLink to="/logistica" aria-label="Volver" className={styles.s4}>
              <ArrowLeft
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
            </RouterLink>
            <RouterLink to="/cali/ticket" className={styles.s5}>
              <Ticket size={17} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
              Mis tickets
            </RouterLink>
          </div>
          <div className={styles.s6}>
            <div className={styles.s7}>
              <div className={styles.s8}>
                <div>
                  <div className={styles.s9}>Sales de</div>
                  <div className={styles.s10}>{de}</div>
                </div>
                <div>
                  <div className={styles.s9}>Llegas a</div>
                  <div className={styles.s10}>{a}</div>
                </div>
              </div>
              <div className={styles.s11}>
                <svg
                  role="img"
                  aria-label="Carretera real de Buenaventura a Cali"
                  width="150"
                  height="118"
                  viewBox="0 0 150 118"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path
                    d="M23.5 15.4L23.0 14.8L25.9 14.9L28.1 16.3L29.5 15.9L31.7 17.2L32.6 16.4L33.6 16.8L36.4 15.6L38.0 14.0L39.0 15.0L41.4 15.8L43.8 15.2L48.0 15.9L49.6 15.4L50.7 16.0L53.7 16.5L55.1 18.3L57.3 16.7L58.8 16.6L58.1 18.3L59.4 20.0L62.8 18.7L64.5 18.2L68.5 18.8L71.6 22.7L71.8 24.3L74.1 27.5L74.9 30.2L75.7 33.2L77.8 34.4L78.9 36.4L84.0 37.5L87.0 35.5L88.7 36.5L91.7 37.4L96.9 38.5L98.2 39.8L98.8 41.5L97.8 46.2L96.7 49.4L94.7 51.9L94.0 56.9L92.8 58.5L93.7 60.6L93.0 64.0L95.0 65.9L95.1 69.4L95.1 72.7L97.0 73.0L98.3 76.0L99.4 78.7L102.4 78.9L105.5 81.5L108.9 81.5L109.8 83.0L108.7 85.3L107.4 86.7L107.6 89.1L106.9 90.5L108.9 94.2L109.4 97.0L111.0 95.7L111.1 98.0L113.6 99.2L115.2 102.6L117.8 103.9L120.1 104.0L122.3 103.1L124.2 103.9L127.0 102.6"
                    stroke="rgba(255,255,255,.16)"
                    strokeWidth="9"
                  ></path>
                  <path
                    d="M23.5 15.4L23.0 14.8L25.9 14.9L28.1 16.3L29.5 15.9L31.7 17.2L32.6 16.4L33.6 16.8L36.4 15.6L38.0 14.0L39.0 15.0L41.4 15.8L43.8 15.2L48.0 15.9L49.6 15.4L50.7 16.0L53.7 16.5L55.1 18.3L57.3 16.7L58.8 16.6L58.1 18.3L59.4 20.0L62.8 18.7L64.5 18.2L68.5 18.8L71.6 22.7L71.8 24.3L74.1 27.5L74.9 30.2L75.7 33.2L77.8 34.4L78.9 36.4L84.0 37.5L87.0 35.5L88.7 36.5L91.7 37.4L96.9 38.5L98.2 39.8L98.8 41.5L97.8 46.2L96.7 49.4L94.7 51.9L94.0 56.9L92.8 58.5L93.7 60.6L93.0 64.0L95.0 65.9L95.1 69.4L95.1 72.7L97.0 73.0L98.3 76.0L99.4 78.7L102.4 78.9L105.5 81.5L108.9 81.5L109.8 83.0L108.7 85.3L107.4 86.7L107.6 89.1L106.9 90.5L108.9 94.2L109.4 97.0L111.0 95.7L111.1 98.0L113.6 99.2L115.2 102.6L117.8 103.9L120.1 104.0L122.3 103.1L124.2 103.9L127.0 102.6"
                    stroke="#EBD9BC"
                    strokeWidth="2.6"
                  ></path>
                  <circle
                    cx="23.5"
                    cy="15.4"
                    r="6"
                    fill="#0D1D2F"
                    stroke="#EBD9BC"
                    strokeWidth="3"
                  ></circle>
                  <circle cx="127.0" cy="102.6" r="7" fill="#EBD9BC"></circle>
                </svg>
              </div>
              <button
                type="button"
                onClick={inv}
                aria-label="Invertir sentido"
                className={styles.s12}
              >
                <ArrowUpDown
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
              </button>
            </div>
            <div className={styles.s13}>
              <span>117 km por carretera</span>
              <span>Cerca de 2 h</span>
            </div>
            <div role="group" aria-label="Fecha" className={styles.s14}>
              {DATES.map((d) => {
                const active = selectedDay === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedDay(d.id);
                      toast(`Mostrando salidas del ${d.day} ${d.num}.`, 'info');
                    }}
                    className={active ? styles.s15 : styles.s18}
                  >
                    <span className={styles.s16}>{d.day}</span>
                    <span className={styles.s17}>{d.num}</span>
                  </button>
                );
              })}
            </div>
            <div className={styles.s19}>
              <RouterLink to="/cali/puesto" className={styles.s20}>
                <div className={styles.s21}>
                  <div className={styles.s22}>2:00 p. m.</div>
                  <div aria-hidden="true" className={styles.s23}>
                    <span className={styles.s24}></span>
                    <span className={styles.s24}></span>
                    <span className={styles.s24}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                  </div>
                  <div className={styles.s26}>8 puestos libres</div>
                </div>
                <div className={styles.s27}>
                  <div className={styles.s28}>WXK 482</div>
                  <div className={styles.s29}>BUENAVENTURA</div>
                </div>
              </RouterLink>
              <RouterLink to="/cali/puesto" className={styles.s30}>
                <div className={styles.s21}>
                  <div className={styles.s22}>4:30 p. m.</div>
                  <div aria-hidden="true" className={styles.s23}>
                    <span className={styles.s24}></span>
                    <span className={styles.s24}></span>
                    <span className={styles.s24}></span>
                    <span className={styles.s24}></span>
                    <span className={styles.s24}></span>
                    <span className={styles.s24}></span>
                    <span className={styles.s24}></span>
                    <span className={styles.s24}></span>
                    <span className={styles.s24}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                  </div>
                  <div className={styles.s26}>2 puestos libres</div>
                </div>
                <div className={styles.s27}>
                  <div className={styles.s28}>SRT 190</div>
                  <div className={styles.s29}>BUENAVENTURA</div>
                </div>
              </RouterLink>
              <RouterLink to="/cali/puesto" className={styles.s30}>
                <div className={styles.s21}>
                  <div className={styles.s22}>6:00 p. m.</div>
                  <div aria-hidden="true" className={styles.s23}>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                    <span className={styles.s25}></span>
                  </div>
                  <div className={styles.s26}>Toda libre</div>
                </div>
                <div className={styles.s27}>
                  <div className={styles.s28}>VMQ 735</div>
                  <div className={styles.s29}>BUENAVENTURA</div>
                </div>
              </RouterLink>
            </div>
          </div>
        </div>
        <nav aria-label="Principal" className={styles.s31}>
          <RouterLink to="/" aria-label="Inicio" className={styles.s32}>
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
              className={styles.s33}
            >
              <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>
              <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/logistica" aria-current="page" className={styles.s34}>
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
              className={styles.s33}
            >
              <path d="M12 10.189V14"></path>
              <path d="M12 2v3"></path>
              <path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"></path>
              <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76"></path>
              <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path>
            </svg>
            Logística
          </RouterLink>
          <RouterLink to="/pedidos" aria-label="Actividad" className={styles.s32}>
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
              className={styles.s33}
            >
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"></path>
              <path d="M14 8H8"></path>
              <path d="M16 12H8"></path>
              <path d="M13 16H8"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cuenta" aria-label="Cuenta" className={styles.s32}>
            <User size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
