import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft, User } from 'lucide-react';
import { img_2016ced8, img_57f7058d, img_c26a806b, img_c43c287c } from '@domix/assets';
import styles from './Avisos.module.css';
import { useAvisosLogic } from './Avisos.logic';

export function Avisos() {
  const { c_m, c_p, c_w, m, p, t_m, t_p, t_w, w, x_m, x_p, x_w } = useAvisosLogic();
  const [readAll, setReadAll] = useState(false);
  const { toast } = useDomixFeedback();
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <div className={styles.s3}>
            <RouterLink to="/" aria-label="Volver" className={styles.s4}>
              <ArrowLeft
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
            </RouterLink>
            <h1 className={styles.s5}>Avisos</h1>
            <button
              type="button"
              onClick={() => {
                setReadAll(true);
                toast('Todos los avisos marcados como leídos.', 'success');
              }}
              className={styles.s6}
            >
              {readAll ? 'Al día ✓' : 'Marcar leídos'}
            </button>
          </div>
          <section>
            <h2 className={styles.s7}>Hoy</h2>
            <div className={styles.s8}>
              <span className={styles.s9}>
                <div role="img" aria-label="Moto" className={styles.s10}>
                  <img src={img_c43c287c} alt="" className={styles.s11} />
                </div>
                {readAll ? null : <span className={styles.s12}></span>}
              </span>
              <div className={styles.s13}>
                <div className={styles.s14}>
                  <span className={styles.s15}>Jhon llega en 8 min</span>
                  <span className={styles.s16}>ahora</span>
                </div>
                <div className={styles.s17}>Va cruzando el puente El Piñal</div>
              </div>
            </div>
            <div className={styles.s8}>
              <span className={styles.s9}>
                <img src={img_57f7058d} alt="" className={styles.s18} />
                {readAll ? null : <span className={styles.s12}></span>}
              </span>
              <div className={styles.s13}>
                <div className={styles.s14}>
                  <span className={styles.s15}>Tu PIN es 7291</span>
                  <span className={styles.s16}>12:46</span>
                </div>
                <div className={styles.s17}>También te lo mandamos por WhatsApp</div>
              </div>
            </div>
            <div className={styles.s8}>
              <span className={styles.s9}>
                <img src={img_c26a806b} alt="" className={styles.s19} />
              </span>
              <div className={styles.s13}>
                <div className={styles.s14}>
                  <span className={styles.s15}>Pago recibido</span>
                  <span className={styles.s16}>12:29</span>
                </div>
                <div className={styles.s17}>$8.000 desde tu saldo</div>
              </div>
            </div>
            <div className={styles.s8}>
              <span className={styles.s9}>
                <img src={img_2016ced8} alt="" className={styles.s19} />
              </span>
              <div className={styles.s13}>
                <div className={styles.s14}>
                  <span className={styles.s15}>Tienes $5.000 de regalo</span>
                  <span className={styles.s16}>9:10</span>
                </div>
                <div className={styles.s17}>Por tu pedido número 10</div>
              </div>
            </div>
          </section>
          <section>
            <h2 className={styles.s20}>¿Por dónde te avisamos?</h2>
            <div className={styles.s21}>
              <div className={styles.s22}>
                <span className={styles.s23}>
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
                    className={styles.s24}
                  >
                    <rect width="14" height="20" x="5" y="2" rx="2" ry="2"></rect>
                    <path d="M12 18h.01"></path>
                  </svg>
                </span>
                <div className={styles.s13}>
                  <div className={styles.s25}>En este celular</div>
                  <div className={styles.s26}>Pedido, PIN y pagos</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-label="En este celular"
                  aria-checked={p}
                  onClick={t_p}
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
                    background: `${c_p}`,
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
                      left: `${x_p}`,
                      transition: 'left .2s',
                      boxShadow: '0 2px 5px rgba(14,34,56,.25)',
                    }}
                  ></span>
                </button>
              </div>
              <div className={styles.s22}>
                <span className={styles.s23}>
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
                    className={styles.s24}
                  >
                    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
                  </svg>
                </span>
                <div className={styles.s13}>
                  <div className={styles.s25}>WhatsApp</div>
                  <div className={styles.s26}>PIN y recibos</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-label="WhatsApp"
                  aria-checked={w}
                  onClick={t_w}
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
                    background: `${c_w}`,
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
                      left: `${x_w}`,
                      transition: 'left .2s',
                      boxShadow: '0 2px 5px rgba(14,34,56,.25)',
                    }}
                  ></span>
                </button>
              </div>
              <div className={styles.s22}>
                <span className={styles.s23}>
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
                    className={styles.s24}
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2"></rect>
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
                  </svg>
                </span>
                <div className={styles.s13}>
                  <div className={styles.s25}>Correo de Google</div>
                  <div className={styles.s26}>Resumen del mes</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-label="Correo de Google"
                  aria-checked={m}
                  onClick={t_m}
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
                    background: `${c_m}`,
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
                      left: `${x_m}`,
                      transition: 'left .2s',
                      boxShadow: '0 2px 5px rgba(14,34,56,.25)',
                    }}
                  ></span>
                </button>
              </div>
            </div>
          </section>
        </div>
        <nav aria-label="Principal" className={styles.s27}>
          <RouterLink to="/" aria-current="page" className={styles.s28}>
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
              className={styles.s24}
            >
              <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>
              <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            </svg>
            Inicio
          </RouterLink>
          <RouterLink to="/logistica" aria-label="Logística" className={styles.s29}>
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
              className={styles.s24}
            >
              <path d="M12 10.189V14"></path>
              <path d="M12 2v3"></path>
              <path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"></path>
              <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76"></path>
              <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/pedidos" aria-label="Actividad" className={styles.s29}>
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
              className={styles.s24}
            >
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"></path>
              <path d="M14 8H8"></path>
              <path d="M16 12H8"></path>
              <path d="M13 16H8"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cuenta" aria-label="Cuenta" className={styles.s29}>
            <User size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
