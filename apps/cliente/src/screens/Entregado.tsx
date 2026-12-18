import { Fragment } from 'react';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { img_ba504eb2, img_d1bd57e2 } from '@domix/assets';
import styles from './Entregado.module.css';
import { useEntregadoLogic } from './Entregado.logic';

export function Entregado() {
  const { cta, st, tp, txt } = useEntregadoLogic();
  return (
    <>
      <div className={styles.s1}>
        <RouterLink
          to="/"
          aria-label="Volver al inicio"
          style={{
            position: 'absolute',
            top: 18,
            left: 18,
            zIndex: 10,
            height: 42,
            padding: '0 14px',
            borderRadius: 999,
            background: 'rgba(255, 255, 255, 0.92)',
            backdropFilter: 'blur(12px)',
            color: '#0E2238',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            fontWeight: 700,
            textDecoration: 'none',
            boxShadow: '0 8px 20px rgba(14, 34, 56, 0.16)',
          }}
        >
          <ArrowLeft size={16} strokeWidth={2} />
          <span>Inicio</span>
        </RouterLink>
        <img src={img_d1bd57e2} alt="Puerta abierta con un jardín al fondo" className={styles.s2} />
        <div className={styles.s3}>
          <div className={styles.s4}>
            <img src={img_ba504eb2} alt="Tu bolsa Domix" className={styles.s5} />
          </div>
        </div>
        <div className={styles.s6}>
          <div className={styles.s7}>
            <h1 className={styles.s8}>¡Llegó!</h1>
            <p className={styles.s9}>Entregado a las 12:56 con tu PIN.</p>
          </div>
          <div role="group" aria-label="Califica a Jhon" className={styles.s10}>
            {(st as any[]).map((s: any, _i: number) => (
              <Fragment key={_i}>
                <button
                  type="button"
                  onClick={s.p}
                  aria-label={s.a}
                  style={{
                    border: '0',
                    font: 'inherit',
                    cursor: 'pointer',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                    width: '48px',
                    height: '48px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0',
                    background: 'none',
                    color: `${s.c}`,
                  }}
                >
                  <svg
                    aria-hidden="true"
                    width="34"
                    height="34"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 2.5c.5 0 .9.3 1.1.7l2.4 4.9 5.4.8c1 .1 1.4 1.4.7 2.1l-3.9 3.8.9 5.4c.2 1-.9 1.8-1.8 1.3L12 19l-4.8 2.5c-.9.5-2-.3-1.8-1.3l.9-5.4L2.4 11c-.7-.7-.3-2 .7-2.1l5.4-.8 2.4-4.9c.2-.4.6-.7 1.1-.7Z"></path>
                  </svg>
                </button>
              </Fragment>
            ))}
          </div>
          <div className={styles.s11}>{txt}</div>
          <div role="group" aria-label="Propina" className={styles.s12}>
            {(tp as any[]).map((t: any, _i: number) => (
              <Fragment key={_i}>
                <button
                  type="button"
                  onClick={t.p}
                  aria-pressed={t.on}
                  style={{
                    border: '0',
                    font: 'inherit',
                    cursor: 'pointer',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                    flex: '1 1 0',
                    minWidth: '0',
                    height: '48px',
                    borderRadius: '16px',
                    fontSize: '14px',
                    fontWeight: '600',
                    fontVariantNumeric: 'tabular-nums',
                    background: `${t.bg}`,
                    color: `${t.fg}`,
                  }}
                >
                  {t.n}
                </button>
              </Fragment>
            ))}
          </div>
          <div className={styles.s13}>
            <RouterLink to="/" className={styles.s14}>
              <span>{cta}</span>
            </RouterLink>
          </div>
        </div>
      </div>
    </>
  );
}
