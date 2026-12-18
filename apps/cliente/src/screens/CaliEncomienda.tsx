import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import styles from './CaliEncomienda.module.css';
import { useCaliEncomiendaLogic } from './CaliEncomienda.logic';

export function CaliEncomienda() {
  const { openModal, toast } = useDomixFeedback();
  const {
    a,
    cin2,
    cinta,
    dec,
    der,
    dl,
    eti,
    izq,
    kg,
    kgT,
    l,
    n,
    seg,
    set_a,
    set_dec,
    set_kg,
    set_l,
    set_n,
    som,
    top,
    total,
    vol,
  } = useCaliEncomiendaLogic();

  const fireInput = (setter: (e: any) => void, val: string) => setter({ target: { value: val } });

  const openPresetMeasure = () => {
    openModal({
      badge: 'Guía rápida de medidas',
      title: 'Tamaño de caja estimado',
      subtitle: 'Elige una referencia estándar o mide con tu celular para ajustar medidas.',
      fields: [
        {
          name: 'preset',
          label: 'Referencia de tamaño',
          type: 'select',
          defaultValue: 'mediana',
          options: [
            { value: 'sobre', label: 'Sobre / pequeña (25 × 20 × 10 cm · 2 kg)' },
            { value: 'mediana', label: 'Caja mediana (40 × 30 × 25 cm · 8 kg)' },
            { value: 'grande', label: 'Caja grande (60 × 45 × 40 cm · 18 kg)' },
          ],
        },
      ],
      confirmLabel: 'Aplicar medidas',
      onConfirm: (v) => {
        if (v.preset === 'sobre') {
          fireInput(set_l, '25');
          fireInput(set_a, '20');
          fireInput(set_n, '10');
          fireInput(set_kg, '2');
        } else if (v.preset === 'grande') {
          fireInput(set_l, '60');
          fireInput(set_a, '45');
          fireInput(set_n, '40');
          fireInput(set_kg, '18');
        } else {
          fireInput(set_l, '40');
          fireInput(set_a, '30');
          fireInput(set_n, '25');
          fireInput(set_kg, '8');
        }
        toast('Medidas y tarifa a Cali recalculadas al instante.', 'success');
      },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <RouterLink to="/logistica" aria-label="Volver" className={styles.s3}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <h1 className={styles.s4}>Tu paquete a Cali</h1>
          <button type="button" onClick={openPresetMeasure} className={styles.s5}>
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.s6}
            >
              <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path>
              <circle cx="12" cy="13" r="3"></circle>
            </svg>
            Medir
          </button>
        </div>
        <div className={styles.s7}>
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
          <span className={styles.s8}>
            {dl}
            {' cm'}
          </span>
          <span className={styles.s9}>{kgT}</span>
        </div>
        <div className={styles.s10}>
          <div className={styles.s11}>
            <label className={styles.s12}>
              <span className={styles.s13}>Largo</span>
              <span className={styles.s14}>
                <input type="number" min="0.1" value={l} onChange={set_l} className={styles.s15} />
                <span className={styles.s13}>cm</span>
              </span>
            </label>
            <label className={styles.s12}>
              <span className={styles.s13}>Alto</span>
              <span className={styles.s14}>
                <input type="number" min="0.1" value={a} onChange={set_a} className={styles.s15} />
                <span className={styles.s13}>cm</span>
              </span>
            </label>
            <label className={styles.s12}>
              <span className={styles.s13}>Ancho</span>
              <span className={styles.s14}>
                <input type="number" min="0.1" value={n} onChange={set_n} className={styles.s15} />
                <span className={styles.s13}>cm</span>
              </span>
            </label>
          </div>
          <div className={styles.s11}>
            <label className={styles.s16}>
              <span className={styles.s13}>Peso</span>
              <span className={styles.s14}>
                <input
                  type="number"
                  min="0.1"
                  value={kg}
                  onChange={set_kg}
                  className={styles.s15}
                />
                <span className={styles.s13}>kg</span>
              </span>
            </label>
            <label className={styles.s12}>
              <span className={styles.s13}>¿Cuánto vale?</span>
              <span className={styles.s14}>
                <input
                  type="number"
                  min="0.1"
                  value={dec}
                  onChange={set_dec}
                  step="10000"
                  className={styles.s15}
                />
                <span className={styles.s13}>COP</span>
              </span>
            </label>
          </div>
        </div>
        <div className={styles.s17}>
          <div className={styles.s18}>
            <span className={styles.s19}>Salida a Cali</span>
            <span className={styles.s20}>$26.000</span>
          </div>
          <div className={styles.s18}>
            <span className={styles.s19}>Espacio que ocupa</span>
            <span className={styles.s20}>{vol}</span>
          </div>
          <div className={styles.s18}>
            <span className={styles.s19}>Seguro</span>
            <span className={styles.s20}>{seg}</span>
          </div>
          <div className={styles.s21}>
            <span className={styles.s22}>Total</span>
            <span className={styles.s23}>{total}</span>
          </div>
          <RouterLink to="/pedir/pago" className={styles.s24}>
            <span>Seguir</span>
          </RouterLink>
        </div>
      </div>
    </>
  );
}
