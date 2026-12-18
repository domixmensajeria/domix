import { Link as RouterLink } from 'react-router';
import { Ticket } from 'lucide-react';
import { img_bc39efbf, img_c43c287c } from '@domix/assets';
import styles from './RepRegistro.module.css';

export function RepRegistro() {
  return (
    <>
      <div className={styles.s1}>
        <main className={styles.s2}>
          <h1 className={styles.s3}>
            ¿Con qué vas
            <br />a trabajar?
          </h1>
          <p className={styles.s4}>Creas tu cuenta hoy y subes los papeles a tu ritmo.</p>
          <RouterLink to="/" className={styles.s5}>
            <span className={styles.s6}>Moto</span>
            <span className={styles.s7}>Domicilios, mandados y trámites</span>
            <span className={styles.s8}>
              <span className={styles.s9}>70%</span>
              <span className={styles.s10}>de cada servicio</span>
            </span>
            <span className={styles.s11}>
              <div role="img" aria-label="Moto Domix" className={styles.s12}>
                <img src={img_c43c287c} alt="" className={styles.s13} />
              </div>
            </span>
          </RouterLink>
          <RouterLink to="/" className={styles.s14}>
            <span className={styles.s6}>Placa blanca</span>
            <span className={styles.s7}>Viajes y carga entre Buenaventura y Cali</span>
            <span className={styles.s8}>
              <span className={styles.s9}>$63.000</span>
              <span className={styles.s10}>por pasajero</span>
            </span>
            <span className={styles.s11}>
              <div role="img" aria-label="Van placa blanca" className={styles.s15}>
                <img src={img_bc39efbf} alt="" className={styles.s16} />
              </div>
            </span>
          </RouterLink>
          <RouterLink to="/" className={styles.s17}>
            <Ticket size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            Ya tengo un ticket INS
          </RouterLink>
          <p className={styles.s18}>Al inscribirte aceptas los Términos y la Privacidad.</p>
        </main>
      </div>
    </>
  );
}
