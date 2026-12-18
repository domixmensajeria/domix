import { Fragment } from 'react';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import styles from './CaliPuesto.module.css';
import { useCaliPuestoLogic } from './CaliPuesto.logic';

export function CaliPuesto() {
  const { abono, filas, saldo, total, txt } = useCaliPuestoLogic();
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <RouterLink to="/cali" aria-label="Volver" className={styles.s3}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <div className={styles.s4}>
            <h1 className={styles.s5}>Elige tu puesto</h1>
            <div className={styles.s6}>Hoy, 2:00 p. m.</div>
          </div>
          <div className={styles.s7}>
            <div className={styles.s8}>WXK 482</div>
            <div className={styles.s9}>BUENAVENTURA</div>
          </div>
        </div>
        <div className={styles.s10}>
          <div aria-hidden="true" className={styles.s11}></div>
          {(filas as any[]).map((f: any, _i: number) => (
            <Fragment key={_i}>
              <div className={styles.s12}>
                {(f.p as any[]).map((p: any, _i: number) => (
                  <Fragment key={_i}>
                    <button
                      type="button"
                      disabled={p.off}
                      onClick={p.pick}
                      aria-label={p.al}
                      aria-pressed={p.on}
                      style={{
                        border: '0',
                        font: 'inherit',
                        cursor: 'pointer',
                        textDecoration: 'none',
                        boxSizing: 'border-box',
                        height: '66px',
                        fontSize: '17px',
                        fontWeight: '600',
                        padding: '0',
                        fontVariantNumeric: 'tabular-nums',
                        borderRadius: '20px 20px 10px 10px',
                        background: `${p.bg}`,
                        color: `${p.fg}`,
                        boxShadow: `${p.sh}`,
                        transition: 'background .2s',
                      }}
                    >
                      {p.t}
                    </button>
                  </Fragment>
                ))}
              </div>
            </Fragment>
          ))}
        </div>
        <div className={styles.s13}>
          <span className={styles.s14}>
            <span className={styles.s15}></span>Libre
          </span>
          <span className={styles.s14}>
            <span className={styles.s16}></span>Tuyo
          </span>
          <span className={styles.s14}>
            <span className={styles.s17}></span>Ocupado
          </span>
        </div>
        <div className={styles.s18}>
          <div className={styles.s19}>
            <span className={styles.s20}>{txt}</span>
            <span className={styles.s21}>{total}</span>
          </div>
          <div aria-hidden="true" className={styles.s22}>
            <span className={styles.s23}></span>
            <span className={styles.s24}></span>
          </div>
          <div className={styles.s25}>
            <span>
              {'Hoy '}
              <b className={styles.s26}>{abono}</b>
            </span>
            <span>
              {'Al subir '}
              <b className={styles.s26}>{saldo}</b>
            </span>
          </div>
          <RouterLink to="/cali/ticket" className={styles.s27}>
            <span>
              {'Apartar con '}
              {abono}
            </span>
          </RouterLink>
        </div>
      </div>
    </>
  );
}
