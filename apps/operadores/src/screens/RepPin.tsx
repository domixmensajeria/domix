import { Fragment } from 'react';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { img_57f7058d } from '@domix/assets';
import styles from './RepPin.module.css';
import { useRepPinLogic } from './RepPin.logic';

export function RepPin() {
  const { cb, cc, ct, d, k } = useRepPinLogic();
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <RouterLink to="/home/entrega" aria-label="Volver" className={styles.s3}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </div>
        <div className={styles.s4}>
          <div className={styles.s5}>
            <img src={img_57f7058d} alt="Candado con PIN" className={styles.s6} />
          </div>
          <h1 className={styles.s7}>Pídele el PIN a Yuli</h1>
          <p className={styles.s8}>Lo tiene en la app, en su aviso y en WhatsApp.</p>
        </div>
        <div aria-live="polite" className={styles.s9}>
          {(d as any[]).map((x: any, _i: number) => (
            <Fragment key={_i}>
              <div
                style={{
                  width: '64px',
                  height: '74px',
                  borderRadius: '20px',
                  background: '#1A2939',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '32px',
                  fontWeight: '600',
                  fontVariantNumeric: 'tabular-nums',
                  boxShadow: `inset 0 0 0 2px ${x.b}`,
                  transition: 'box-shadow .2s',
                }}
              >
                {x.v}
              </div>
            </Fragment>
          ))}
        </div>
        <div className={styles.s10}>
          {(k as any[]).map((t: any, _i: number) => (
            <Fragment key={_i}>
              <button
                type="button"
                onClick={t.p}
                aria-label={t.a}
                style={{
                  border: '0',
                  font: 'inherit',
                  cursor: 'pointer',
                  textDecoration: 'none',
                  boxSizing: 'border-box',
                  height: '60px',
                  borderRadius: '30px',
                  color: '#FFFFFF',
                  fontSize: '24px',
                  fontWeight: '500',
                  fontVariantNumeric: 'tabular-nums',
                  background: `${t.bg}`,
                }}
              >
                {t.l}
              </button>
            </Fragment>
          ))}
        </div>
        <div className={styles.s11}>
          <RouterLink
            to="/ganancias"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '56px',
              borderRadius: '28px',
              fontSize: '16px',
              fontWeight: '600',
              textDecoration: 'none',
              background: `${cb}`,
              color: `${cc}`,
            }}
          >
            {ct}
          </RouterLink>
        </div>
      </div>
    </>
  );
}
