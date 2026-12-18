import { Link as RouterLink } from 'react-router';
import { img_cec6e5b5 } from '@domix/assets';
import styles from './PagoListo.module.css';

export function PagoListo() {
  const quotedTotal =
    (typeof window !== 'undefined' && sessionStorage.getItem('domix_quoted_total')) || '$8.000';
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}></div>
        <div className={styles.s3}>
          <span aria-hidden="true" className={styles.s4}></span>
          <span aria-hidden="true" className={styles.s5}></span>
          <span aria-hidden="true" className={styles.s6}></span>
          <span aria-hidden="true" className={styles.s7}></span>
          <span aria-hidden="true" className={styles.s8}></span>
          <span aria-hidden="true" className={styles.s9}></span>
          <div className={styles.s10}>
            <img src={img_cec6e5b5} alt="Pago aprobado" className={styles.s11} />
          </div>
        </div>
        <div className={styles.s12}>
          <h1 className={styles.s13}>¡Listo, Yuli!</h1>
          <p className={styles.s14}>Jhon ya va por tu pedido.</p>
        </div>
        <article className={styles.s15}>
          <div className={styles.s16}>
            <div className={styles.s17}>Pagaste</div>
            <div className={styles.s18}>{quotedTotal}</div>
          </div>
          <div className={styles.s19}></div>
          <div className={styles.s20}>
            <span className={styles.s21}>Con</span>
            <span className={styles.s22}>Mi saldo Domix</span>
          </div>
          <div className={styles.s20}>
            <span className={styles.s21}>Te queda</span>
            <span className={styles.s22}>$37.000</span>
          </div>
          <div className={styles.s20}>
            <span className={styles.s21}>Recibo</span>
            <span className={styles.s22}>DXS-7F2A91C4</span>
          </div>
          <div className={styles.s20}>
            <span className={styles.s21}>Llega en</span>
            <span className={styles.s22}>19 min</span>
          </div>
          <div className={styles.s23}>
            <svg
              aria-hidden="true"
              width="18"
              height="18"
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
            <span className={styles.s25}>El recibo y tu PIN van a tu WhatsApp</span>
          </div>
        </article>
        <div className={styles.s26}>
          <RouterLink to="/seguimiento/:code" className={styles.s27}>
            <span>Seguir mi pedido</span>
          </RouterLink>
          <RouterLink to="/" className={styles.s28}>
            Volver al inicio
          </RouterLink>
        </div>
      </div>
    </>
  );
}
