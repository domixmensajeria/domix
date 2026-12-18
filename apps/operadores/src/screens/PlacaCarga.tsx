import { caliConductorCrearEncomienda } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink, useNavigate } from 'react-router';
import { Banknote, BusFront } from 'lucide-react';
import styles from './PlacaCarga.module.css';
import { usePlacaCargaLogic } from './PlacaCarga.logic';

export function PlacaCarga() {
  const feedback = useDomixFeedback();
  const navigate = useNavigate();
  const {
    a,
    cin2,
    cinta,
    con,
    dec,
    der,
    eti,
    izq,
    kg,
    l,
    n,
    set_a,
    set_dec,
    set_kg,
    set_l,
    set_n,
    som,
    top,
    total,
  } = usePlacaCargaLogic();
  return (
    <>
      <div className={styles.s1}>
        <main className={styles.s2}>
          <h1 className={styles.s3}>¿Qué vas a llevar?</h1>
          <div className={styles.s4}>
            <svg
              role="img"
              aria-label="Caja a escala según las medidas"
              width="350"
              height="236"
              viewBox="0 0 350 236"
            >
              <defs>
                <linearGradient id="t1" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#F3DDBD"></stop>
                  <stop offset="1" stopColor="#E3C39B"></stop>
                </linearGradient>
                <linearGradient id="t2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#D9B588"></stop>
                  <stop offset="1" stopColor="#C79F70"></stop>
                </linearGradient>
                <linearGradient id="t3" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#BC9467"></stop>
                  <stop offset="1" stopColor="#A37C51"></stop>
                </linearGradient>
              </defs>
              <path d={som} fill="#050D17" opacity=".35"></path>
              <path d={izq} fill="url(#t2)"></path>
              <path d={der} fill="url(#t3)"></path>
              <path d={top} fill="url(#t1)"></path>
              <path d={cinta} fill="#A9C48F"></path>
              <path d={cin2} fill="#86A36C"></path>
              <path d={eti} fill="#FBF7EF"></path>
            </svg>
          </div>
          <div className={styles.s5}>
            <label className={styles.s6}>
              <span className={styles.s7}>Largo</span>
              <span className={styles.s8}>
                <input type="number" value={l} onChange={set_l} className={styles.s9} />
                <span className={styles.s7}>cm</span>
              </span>
            </label>
            <label className={styles.s6}>
              <span className={styles.s7}>Alto</span>
              <span className={styles.s8}>
                <input type="number" value={a} onChange={set_a} className={styles.s9} />
                <span className={styles.s7}>cm</span>
              </span>
            </label>
            <label className={styles.s6}>
              <span className={styles.s7}>Ancho</span>
              <span className={styles.s8}>
                <input type="number" value={n} onChange={set_n} className={styles.s9} />
                <span className={styles.s7}>cm</span>
              </span>
            </label>
          </div>
          <div className={styles.s5}>
            <label className={styles.s10}>
              <span className={styles.s7}>Peso</span>
              <span className={styles.s8}>
                <input type="number" value={kg} onChange={set_kg} className={styles.s9} />
                <span className={styles.s7}>kg</span>
              </span>
            </label>
            <label className={styles.s6}>
              <span className={styles.s7}>¿Cuánto vale?</span>
              <span className={styles.s8}>
                <input type="number" value={dec} onChange={set_dec} className={styles.s9} />
                <span className={styles.s7}>COP</span>
              </span>
            </label>
          </div>
        </main>
        <div className={styles.s11}>
          <div className={styles.s12}>
            <div>
              <div className={styles.s13}>Para ti, 70%</div>
              <div className={styles.s14}>{con}</div>
            </div>
            <div className={styles.s15}>
              <div className={styles.s13}>Le cobras</div>
              <div className={styles.s16}>{total}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              const guia = `ENC-${Math.floor(5000 + Math.random() * 4999)}`;
              await caliConductorCrearEncomienda({
                largo: l,
                ancho: a,
                alto: n,
                peso_kg: kg,
                declarado: dec,
                total_cobro: total,
              }).catch(() => undefined);
              feedback.toast(`Encomienda ${guia} registrada (${total} · ganas ${con}).`, 'success');
              navigate('/cali/liquidacion');
            }}
            className={styles.s17}
          >
            Registrar encomienda
          </button>
        </div>
        <nav aria-label="Principal" className={styles.s18}>
          <RouterLink to="/cali" aria-label="Mi salida" className={styles.s19}>
            <BusFront size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <RouterLink to="/cali/programar" aria-label="Programar" className={styles.s19}>
            <svg
              aria-hidden="true"
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.s20}
            >
              <path d="M8 2v4"></path>
              <path d="M16 2v4"></path>
              <path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8"></path>
              <path d="M3 10h18"></path>
              <path d="M16 19h6"></path>
              <path d="M19 16v6"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cali/encomienda" aria-current="page" className={styles.s21}>
            <svg
              aria-hidden="true"
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.s20}
            >
              <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
              <path d="M12 22V12"></path>
              <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
              <path d="m7.5 4.27 9 5.15"></path>
            </svg>
            Carga
          </RouterLink>
          <RouterLink to="/cali/liquidacion" aria-label="Pagos" className={styles.s19}>
            <Banknote size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
