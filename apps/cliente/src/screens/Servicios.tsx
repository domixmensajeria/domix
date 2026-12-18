import { Link as RouterLink } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import {
  img_36b4c297,
  img_48eacd18,
  img_49809b3d,
  img_99c92027,
  img_ba504eb2,
  img_f2f43f45,
  img_f56f6ab7,
} from '@domix/assets';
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
          <RouterLink to="/pedir" className={styles.s6}>
            <span className={styles.s7}>
              <img src={img_ba504eb2} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Domicilios</span>
              <span className={styles.s11}>Comida, farmacia y tiendas</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$6.000</span>
            </span>
          </RouterLink>
          <RouterLink to="/pedir" className={styles.s6}>
            <span className={styles.s7}>
              <img src={img_36b4c297} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Mensajería</span>
              <span className={styles.s11}>Documentos y sobres</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$6.000</span>
            </span>
          </RouterLink>
          <RouterLink to="/pedir" className={styles.s6}>
            <span className={styles.s7}>
              <img src={img_48eacd18} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Autorizaciones médicas</span>
              <span className={styles.s11}>Trámites en EPS y clínicas</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$7.000</span>
            </span>
          </RouterLink>
          <RouterLink to="/pedir" className={styles.s6}>
            <span className={styles.s7}>
              <img src={img_f2f43f45} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Mandados</span>
              <span className={styles.s11}>Compras, pagos y filas</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$7.000</span>
            </span>
          </RouterLink>
          <RouterLink to="/pedir" className={styles.s6}>
            <span className={styles.s7}>
              <img src={img_49809b3d} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Encomiendas</span>
              <span className={styles.s11}>Paquetes con PIN de entrega</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$8.000</span>
            </span>
          </RouterLink>
          <h2 className={styles.s15}>Logística</h2>
          <RouterLink to="/cali" className={styles.s6}>
            <span className={styles.s7}>
              <img src={img_99c92027} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Viajes a Cali</span>
              <span className={styles.s11}>Tu puesto con abono del 30%</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$70.000</span>
            </span>
          </RouterLink>
          <RouterLink to="/masiva" className={styles.s6}>
            <span className={styles.s7}>
              <img src={img_f56f6ab7} alt="" className={styles.s8} />
            </span>
            <span className={styles.s9}>
              <span className={styles.s10}>Entrega masiva</span>
              <span className={styles.s11}>Para tu tienda o negocio</span>
            </span>
            <span className={styles.s12}>
              <span className={styles.s13}>desde</span>
              <span className={styles.s14}>$4.000</span>
            </span>
          </RouterLink>
        </div>
      </div>
    </>
  );
}
