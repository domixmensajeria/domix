import { Link as RouterLink } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import {
  img_058b6ed3,
  img_57f7058d,
  img_a59af661,
  img_bc39efbf,
  img_c43c287c,
} from '@domix/assets';
import styles from './Push.module.css';

export function Push() {
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <img src={img_a59af661} alt="Vista 3D real de Buenaventura" className={styles.s3} />
          <span className={styles.s4}>© OpenStreetMap</span>
        </div>
        <div className={styles.s5}></div>
        <div className={styles.s6}>
          <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 8 }}>
            <RouterLink
              to="/avisos"
              aria-label="Volver a avisos"
              style={{
                height: 38,
                padding: '0 14px',
                borderRadius: 999,
                background: 'rgba(255, 255, 255, 0.92)',
                color: '#0E2238',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={15} strokeWidth={2} />
              <span>Volver</span>
            </RouterLink>
          </div>
          <div className={styles.s7}>
            <div className={styles.s8}>Jueves, 17 de diciembre</div>
            <div className={styles.s9}>12:48</div>
          </div>
          <article className={styles.s10}>
            <div className={styles.s11}>
              <div role="img" aria-label="Moto en camino" className={styles.s12}>
                <img src={img_c43c287c} alt="" className={styles.s13} />
              </div>
              <div className={styles.s14}>
                <div className={styles.s15}>
                  <span className={styles.s16}>Jhon llega en 8 min</span>
                  <span className={styles.s17}>ahora</span>
                </div>
                <div className={styles.s18}>Va cruzando el puente El Piñal</div>
              </div>
            </div>
            <div className={styles.s19}>
              <div className={styles.s20}></div>
              <div className={styles.s21}></div>
              <span className={styles.s22}></span>
              <span className={styles.s23}>
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s24}
                >
                  <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>
                  <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                </svg>
              </span>
            </div>
            <div className={styles.s25}>
              <RouterLink to="/seguimiento/:code" className={styles.s26}>
                Ver en el mapa
              </RouterLink>
              <RouterLink to="/seguimiento/:code/chat" className={styles.s27}>
                Escribirle
              </RouterLink>
            </div>
          </article>
          <article className={styles.s28}>
            <div className={styles.s11}>
              <div className={styles.s29}>
                <img src={img_57f7058d} alt="" className={styles.s30} />
              </div>
              <div className={styles.s14}>
                <div className={styles.s15}>
                  <span className={styles.s16}>Tu PIN es 7291</span>
                  <span className={styles.s17}>12:46</span>
                </div>
                <div className={styles.s18}>Díctaselo a Jhon solo cuando tengas el pedido</div>
              </div>
            </div>
          </article>
          <article className={styles.s31}>
            <div className={styles.s11}>
              <span className={styles.s32}>
                <img src={img_058b6ed3} alt="" className={styles.s33} />
              </span>
              <div className={styles.s14}>
                <div className={styles.s15}>
                  <span className={styles.s16}>Pago recibido</span>
                  <span className={styles.s17}>12:29</span>
                </div>
                <div className={styles.s18}>$8.000 desde tu saldo. Te quedan $37.000</div>
              </div>
            </div>
          </article>
          <article className={styles.s34}>
            <div className={styles.s11}>
              <div role="img" aria-label="Van a Cali" className={styles.s35}>
                <img src={img_bc39efbf} alt="" className={styles.s36} />
              </div>
              <div className={styles.s14}>
                <div className={styles.s15}>
                  <span className={styles.s16}>Tu van sale en una hora</span>
                  <span className={styles.s17}>13:00</span>
                </div>
                <div className={styles.s18}>Placa WXK 482, puesto 6, muelle El Piñal</div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
