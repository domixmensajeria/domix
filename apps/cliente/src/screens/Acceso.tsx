import { Link as RouterLink } from 'react-router';
import { ArrowLeft, Check } from 'lucide-react';
import { img_25ed5b68 } from '@domix/assets';
import styles from './Acceso.module.css';

export function Acceso() {
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <RouterLink to="/bienvenida" aria-label="Volver" className={styles.s3}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </div>
        <div className={styles.s4}>
          <div className={styles.s5}>
            <img src={img_25ed5b68} alt="Mensaje con tu PIN" className={styles.s6} />
          </div>
        </div>
        <div className={styles.s7}>
          <h1 className={styles.s8}>¿A qué número te escribimos?</h1>
          <p className={styles.s9}>Te mandamos un PIN. Nada de contraseñas.</p>
          <label className={styles.s10}>
            <span className={styles.s11}>+57</span>
            <span className={styles.s12}></span>
            <input
              defaultValue="315 555 0149"
              inputMode="tel"
              aria-label="Tu celular"
              className={styles.s13}
            />
            <Check
              size={19}
              strokeWidth={1.7}
              aria-hidden="true"
              style={{ flexShrink: '0', color: '#6E8F52' }}
            />
          </label>
        </div>
        <div className={styles.s14}>
          <RouterLink to="/verificar" className={styles.s15}>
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
              className={styles.s16}
            >
              <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
            </svg>
            <span>Recibir PIN por WhatsApp</span>
          </RouterLink>
          <RouterLink to="/" className={styles.s17}>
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
              className={styles.s16}
            >
              <rect width="20" height="16" x="2" y="4" rx="2"></rect>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
            </svg>
            Continuar con Google
          </RouterLink>
          <RouterLink to="/verificar" className={styles.s18}>
            Prefiero un mensaje de texto
          </RouterLink>
        </div>
      </div>
    </>
  );
}
