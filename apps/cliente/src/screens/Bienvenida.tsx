import { Link as RouterLink } from 'react-router';
import { img_5899e530, img_c43c287c } from '@domix/assets';
import { VideoAmbiente } from '@domix/ui';
import { esNavidad } from '../lib/navidad';
import { Ajustes } from '../lib/Ajustes';
import styles from './Bienvenida.module.css';

export function Bienvenida() {
  return (
    <>
      <div className={styles.s1}>
        <Ajustes movil esquina />
        {esNavidad() ? (
          <VideoAmbiente
            src="/video/navidad.mp4"
            foto="/video/navidad.webp"
            className={styles.s2}
          />
        ) : (
          <img src={img_5899e530} alt="Repartidor de Domix con una caja" className={styles.s2} />
        )}
        <div aria-hidden="true" className={styles.s3}>
          <span className={styles.s4}></span>
          <span className={styles.s5}></span>
          <span className={styles.s5}></span>
        </div>
        <div className={styles.s6}>
          <div role="img" aria-label="Moto Domix en camino" className={styles.s7}>
            <img src={img_c43c287c} alt="" className={styles.s8} />
          </div>
          <div className={styles.s9}>
            <div className={styles.s10}>Tu domiciliario va en camino</div>
            <div className={styles.s11}>Llega en 12 min a tu puerta</div>
          </div>
          <span className={styles.s12}>En vivo</span>
        </div>
        <div className={styles.s13}></div>
        <div className={styles.s14}>
          <h1 className={styles.s15}>
            Tú lo necesitas,
            <br />
            nosotros lo llevamos
          </h1>
          <p className={styles.s16}>
            Domicilios, mandados, viajes y envíos en Buenaventura y Cali. Todo desde un mismo lugar.
          </p>
          <RouterLink to="/acceso" className={styles.s17}>
            <span>Empezar</span>
          </RouterLink>
          <RouterLink to="/" className={styles.s18}>
            Mirar primero
          </RouterLink>
        </div>
      </div>
    </>
  );
}
