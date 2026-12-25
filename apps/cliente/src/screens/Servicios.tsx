import { Link as RouterLink } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import {
  ico_envios,
  ico_mandados,
  ico_viajes,
  ico_pedidos,
  ico_domicilios,
  ico_distribucion,
} from '@domix/assets';
import { VideoAmbiente } from '@domix/ui';
import styles from './Servicios.module.css';

export function Servicios() {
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
            <h1 className={styles.s5}>¿En qué te ayudamos?</h1>
          </div>
          <div className={styles.ambiente}>
            <VideoAmbiente src="/video/servicios.mp4" foto="/video/servicios.webp" />
          </div>
          <RouterLink to="/pedir?tipo=domicilio" className={styles.s6}>
            <span className={styles.s7}>
              <img src={ico_domicilios} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Domicilios y mensajería</span>
              <span className={styles.s11}>Comida, farmacia, sobres y paquetes urbanos</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$6.000</span>
            </span>
          </RouterLink>
          <RouterLink to="/pedir?tipo=mandado" className={styles.s6}>
            <span className={styles.s7}>
              <img src={ico_mandados} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Mandados y trámites</span>
              <span className={styles.s11}>Compras, filas, EPS y radicaciones (15 min base)</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>base</span>
              <span className={styles.s14}>$5.000</span>
            </span>
          </RouterLink>
          <RouterLink to="/cali" className={styles.s6}>
            <span className={styles.s7}>
              <img src={ico_viajes} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Viajes a Cali</span>
              <span className={styles.s11}>Buenaventura ⇄ Cali con abono 30% y ticket QR</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>puesto</span>
              <span className={styles.s14}>$70.000</span>
            </span>
          </RouterLink>
          <RouterLink to="/masiva" className={styles.s6}>
            <span className={styles.s7}>
              <img src={ico_distribucion} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Distribución Masiva</span>
              <span className={styles.s11}>Tiendas virtuales y comercios (desde 6+ envíos)</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$4.000</span>
            </span>
          </RouterLink>
          <h2 className={styles.s15}>Logística</h2>
          <RouterLink to="/cali/encomienda" className={styles.s6}>
            <span className={styles.s7}>
              <img src={ico_envios} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Envíos a Cali</span>
              <span className={styles.s11}>Encomiendas ambos sentidos con entrega segura</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$26.000</span>
            </span>
          </RouterLink>
          <RouterLink to="/logistica" className={styles.s6}>
            <span className={styles.s7}>
              <img src={ico_pedidos} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Almacenamiento y Distribución</span>
              <span className={styles.s11}>Guarda tu inventario en bodega y vende inmediato</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$1.000/ud</span>
            </span>
          </RouterLink>
        </div>
      </div>
    </>
  );
}
