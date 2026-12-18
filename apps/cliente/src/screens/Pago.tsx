import { Link as RouterLink } from 'react-router';
import { ArrowLeft, Banknote, Lock, Wallet } from 'lucide-react';
import { img_ba504eb2 } from '@domix/assets';
import styles from './Pago.module.css';
import { usePagoLogic } from './Pago.logic';

export function Pago() {
  const quotedTotal =
    (typeof window !== 'undefined' && sessionStorage.getItem('domix_quoted_total')) || '$8.000';
  const dropoff =
    (typeof window !== 'undefined' && sessionStorage.getItem('domix_dropoff_address')) ||
    'Zona Pesquera';
  const {
    boton,
    m_card,
    m_cash,
    m_nequi,
    m_pse,
    m_wallet,
    mb_card,
    mb_cash,
    mb_nequi,
    mb_pse,
    mb_wallet,
    mp_card,
    mp_cash,
    mp_nequi,
    mp_pse,
    mp_wallet,
    mr_card,
    mr_cash,
    mr_nequi,
    mr_pse,
    mr_wallet,
  } = usePagoLogic();
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <div className={styles.s3}>
            <RouterLink to="/pedir/paquete" aria-label="Volver" className={styles.s4}>
              <ArrowLeft
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
            </RouterLink>
            <h1 className={styles.s5}>Pagar</h1>
            <span className={styles.s6}>
              <Lock size={15} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
              Seguro
            </span>
          </div>
          <div className={styles.s7}>
            <div className={styles.s8}>
              <div className={styles.s9}>Domicilio a {dropoff}</div>
              <div className={styles.s10}>{quotedTotal}</div>
              <div className={styles.s11}>
                <svg
                  aria-hidden="true"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s12}
                >
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                Llega en 19 min
              </div>
            </div>
            <div className={styles.s13}>
              <img src={img_ba504eb2} alt="Bolsa Domix" className={styles.s14} />
            </div>
          </div>
          <h2 className={styles.s15}>Pago previo obligatorio · Saldo o Wompi</h2>
          <div role="group" aria-label="Cómo pagas" className={styles.s16}>
            <button
              type="button"
              onClick={mp_wallet}
              aria-pressed={m_wallet}
              style={{
                border: '0',
                font: 'inherit',
                cursor: 'pointer',
                textDecoration: 'none',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                paddingTop: '12px',
                paddingBottom: '12px',
                paddingLeft: '14px',
                paddingRight: '14px',
                textAlign: 'left',
                color: '#0E2238',
                borderRadius: '18px',
                width: '100%',
                background: 'transparent',
                outline: `2px solid ${mb_wallet}`,
                outlineOffset: '-2px',
              }}
            >
              <span className={styles.s17}>
                <Wallet
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
              </span>
              <span className={styles.s8}>
                <span className={styles.s18}>Mi saldo Domix</span>
                <span className={styles.s19}>Tienes $45.000</span>
              </span>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '11px',
                  boxSizing: 'border-box',
                  flexShrink: '0',
                  background: '#FFFFFF',
                  border: `${mr_wallet}`,
                }}
              ></span>
            </button>
            <button
              type="button"
              onClick={mp_card}
              aria-pressed={m_card}
              style={{
                border: '0',
                font: 'inherit',
                cursor: 'pointer',
                textDecoration: 'none',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                paddingTop: '12px',
                paddingBottom: '12px',
                paddingLeft: '14px',
                paddingRight: '14px',
                textAlign: 'left',
                color: '#0E2238',
                borderRadius: '18px',
                width: '100%',
                background: 'transparent',
                outline: `2px solid ${mb_card}`,
                outlineOffset: '-2px',
              }}
            >
              <div className={styles.s20}>Tarjeta</div>
              <span className={styles.s8}>
                <span className={styles.s18}>Tarjeta terminada en 42</span>
                <span className={styles.s19}>Yuli, vence 08/29</span>
              </span>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '11px',
                  boxSizing: 'border-box',
                  flexShrink: '0',
                  background: '#FFFFFF',
                  border: `${mr_card}`,
                }}
              ></span>
            </button>
            <button
              type="button"
              onClick={mp_nequi}
              aria-pressed={m_nequi}
              style={{
                border: '0',
                font: 'inherit',
                cursor: 'pointer',
                textDecoration: 'none',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                paddingTop: '12px',
                paddingBottom: '12px',
                paddingLeft: '14px',
                paddingRight: '14px',
                textAlign: 'left',
                color: '#0E2238',
                borderRadius: '18px',
                width: '100%',
                background: 'transparent',
                outline: `2px solid ${mb_nequi}`,
                outlineOffset: '-2px',
              }}
            >
              <div className={styles.s20}>Nequi</div>
              <span className={styles.s8}>
                <span className={styles.s18}>Nequi</span>
                <span className={styles.s19}>Apruebas desde tu celular</span>
              </span>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '11px',
                  boxSizing: 'border-box',
                  flexShrink: '0',
                  background: '#FFFFFF',
                  border: `${mr_nequi}`,
                }}
              ></span>
            </button>
            <button
              type="button"
              onClick={mp_pse}
              aria-pressed={m_pse}
              style={{
                border: '0',
                font: 'inherit',
                cursor: 'pointer',
                textDecoration: 'none',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                paddingTop: '12px',
                paddingBottom: '12px',
                paddingLeft: '14px',
                paddingRight: '14px',
                textAlign: 'left',
                color: '#0E2238',
                borderRadius: '18px',
                width: '100%',
                background: 'transparent',
                outline: `2px solid ${mb_pse}`,
                outlineOffset: '-2px',
              }}
            >
              <div className={styles.s20}>PSE</div>
              <span className={styles.s8}>
                <span className={styles.s18}>PSE o Bancolombia</span>
                <span className={styles.s19}>Desde tu banco</span>
              </span>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '11px',
                  boxSizing: 'border-box',
                  flexShrink: '0',
                  background: '#FFFFFF',
                  border: `${mr_pse}`,
                }}
              ></span>
            </button>
            <button
              type="button"
              onClick={mp_cash}
              aria-pressed={m_cash}
              style={{
                border: '0',
                font: 'inherit',
                cursor: 'pointer',
                textDecoration: 'none',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                paddingTop: '12px',
                paddingBottom: '12px',
                paddingLeft: '14px',
                paddingRight: '14px',
                textAlign: 'left',
                color: '#0E2238',
                borderRadius: '18px',
                width: '100%',
                background: 'transparent',
                outline: `2px solid ${mb_cash}`,
                outlineOffset: '-2px',
              }}
            >
              <span className={styles.s21}>
                <Banknote
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
              </span>
              <span className={styles.s8}>
                <span className={styles.s18}>Efectivo</span>
                <span className={styles.s19}>Le pagas a Jhon al recibir</span>
              </span>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '11px',
                  boxSizing: 'border-box',
                  flexShrink: '0',
                  background: '#FFFFFF',
                  border: `${mr_cash}`,
                }}
              ></span>
            </button>
          </div>
        </div>
        <div className={styles.s22}>
          <RouterLink to="/pedir/listo" className={styles.s23}>
            <span>{boton}</span>
          </RouterLink>
          <div className={styles.s24}>Pagos protegidos por Wompi</div>
        </div>
      </div>
    </>
  );
}
