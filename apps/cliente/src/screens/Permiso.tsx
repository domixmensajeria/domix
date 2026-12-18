import { Link as RouterLink } from 'react-router';
import { KeyRound, Ticket } from 'lucide-react';
import { img_87a3fe6c } from '@domix/assets';
import styles from './Permiso.module.css';
import { usePermisoLogic } from './Permiso.logic';

export function Permiso() {
  const { a, b, c, c_a, c_b, c_c, t_a, t_b, t_c, x_a, x_b, x_c } = usePermisoLogic();
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <div className={styles.s3}>
            <img src={img_87a3fe6c} alt="Campana" className={styles.s4} />
          </div>
        </div>
        <div className={styles.s5}>
          <h1 className={styles.s6}>¿Te avisamos cuando esté cerca?</h1>
          <p className={styles.s7}>Solo lo que importa. Lo cambias cuando quieras.</p>
          <div className={styles.s8}>
            <div className={styles.s9}>
              <span className={styles.s10}>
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
                  className={styles.s11}
                >
                  <circle cx="18.5" cy="17.5" r="3.5"></circle>
                  <circle cx="5.5" cy="17.5" r="3.5"></circle>
                  <circle cx="15" cy="5" r="1"></circle>
                  <path d="M12 17.5V14l-3-3 4-3 2 3h2"></path>
                </svg>
              </span>
              <div className={styles.s12}>
                <div className={styles.s13}>Tu pedido en camino</div>
                <div className={styles.s14}>Minuto a minuto, sin abrir la app</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Tu pedido en camino"
                aria-checked={a}
                onClick={t_a}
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
                  background: `${c_a}`,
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
                    left: `${x_a}`,
                    transition: 'left .2s',
                    boxShadow: '0 2px 5px rgba(14,34,56,.25)',
                  }}
                ></span>
              </button>
            </div>
            <div className={styles.s9}>
              <span className={styles.s10}>
                <KeyRound
                  size={19}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
              </span>
              <div className={styles.s12}>
                <div className={styles.s13}>PIN de entrega</div>
                <div className={styles.s14}>Por aviso y por WhatsApp</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="PIN de entrega"
                aria-checked={b}
                onClick={t_b}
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
                  background: `${c_b}`,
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
                    left: `${x_b}`,
                    transition: 'left .2s',
                    boxShadow: '0 2px 5px rgba(14,34,56,.25)',
                  }}
                ></span>
              </button>
            </div>
            <div className={styles.s9}>
              <span className={styles.s10}>
                <Ticket
                  size={19}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
              </span>
              <div className={styles.s12}>
                <div className={styles.s13}>Viajes a Cali</div>
                <div className={styles.s14}>Una hora antes de salir</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Viajes a Cali"
                aria-checked={c}
                onClick={t_c}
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
                  background: `${c_c}`,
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
                    left: `${x_c}`,
                    transition: 'left .2s',
                    boxShadow: '0 2px 5px rgba(14,34,56,.25)',
                  }}
                ></span>
              </button>
            </div>
          </div>
        </div>
        <div className={styles.s15}>
          <RouterLink to="/" className={styles.s16}>
            <span>Sí, avísame</span>
          </RouterLink>
          <RouterLink to="/" className={styles.s17}>
            Ahora no
          </RouterLink>
        </div>
      </div>
    </>
  );
}
