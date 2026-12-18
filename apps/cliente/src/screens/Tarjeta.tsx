import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft, ScanLine, ShieldCheck } from 'lucide-react';
import styles from './Tarjeta.module.css';
import { useTarjetaLogic } from './Tarjeta.logic';

export function Tarjeta() {
  const { openModal, toast } = useDomixFeedback();
  const { c, cT, fi, fo, giro, n, nT, nom, nomT, red, setC, setN, setNom, setV, v, vT } =
    useTarjetaLogic();

  const handleScanCard = () => {
    openModal({
      badge: 'Lectura rápida Wompi',
      title: 'Escanear o autocompletar tarjeta',
      subtitle: 'En dispositivos móviles puedes usar la cámara o cargar tu tarjeta guardada.',
      fields: [
        { name: 'titular', label: 'Nombre en tarjeta', defaultValue: 'YULI RIASCOS' },
        { name: 'vencimiento', label: 'Vence', defaultValue: '08/29' },
      ],
      confirmLabel: 'Completar datos',
      onConfirm: (vals) => {
        setNom({ target: { value: vals.titular ?? 'YULI RIASCOS' } });
        setV({ target: { value: vals.vencimiento ?? '08/29' } });
        toast('Tarjeta lista para tokenizar con Wompi.', 'success');
      },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <div className={styles.s3}>
            <RouterLink to="/pedir/pago" aria-label="Volver" className={styles.s4}>
              <ArrowLeft
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
            </RouterLink>
            <h1 className={styles.s5}>Tu tarjeta</h1>
            <button type="button" onClick={handleScanCard} className={styles.s6}>
              <ScanLine
                size={17}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
              Escanear
            </button>
          </div>
          <div className={styles.s7}>
            <div
              style={{
                position: 'relative',
                height: '212px',
                transformStyle: 'preserve-3d',
                transition: 'transform .7s cubic-bezier(.2,.8,.2,1)',
                transform: `${giro}`,
              }}
            >
              <div className={styles.s8}>
                <span aria-hidden="true" className={styles.s9}></span>
                <div className={styles.s10}>
                  <svg aria-hidden="true" width="44" height="33" viewBox="0 0 40 30">
                    <rect
                      x=".5"
                      y=".5"
                      width="39"
                      height="29"
                      rx="6"
                      fill="#DDBF8B"
                      stroke="#C5A569"
                    ></rect>
                    <path
                      d="M14 0V30M26 0V30M0 10H14M0 20H14M26 10H40M26 20H40"
                      stroke="#B08F55"
                      strokeWidth="1"
                    ></path>
                  </svg>
                  <span className={styles.s11}>{red}</span>
                </div>
                <div className={styles.s12}>{nT}</div>
                <div className={styles.s13}>
                  <div>
                    <div className={styles.s14}>Titular</div>
                    <div className={styles.s15}>{nomT}</div>
                  </div>
                  <div className={styles.s16}>
                    <div className={styles.s14}>Vence</div>
                    <div className={styles.s17}>{vT}</div>
                  </div>
                </div>
              </div>
              <div className={styles.s18}>
                <div className={styles.s19}></div>
                <div className={styles.s20}>
                  <span className={styles.s21}></span>
                  <span className={styles.s22}>{cT}</span>
                </div>
                <div className={styles.s23}>Son los 3 números de atrás</div>
              </div>
            </div>
          </div>
          <div className={styles.s24}>
            <label className={styles.s25}>
              <span className={styles.s26}>Número</span>
              <input
                value={n}
                onChange={setN}
                inputMode="numeric"
                autoComplete="cc-number"
                className={styles.s27}
              />
            </label>
            <label className={styles.s25}>
              <span className={styles.s26}>Nombre</span>
              <input value={nom} onChange={setNom} autoComplete="cc-name" className={styles.s27} />
            </label>
            <div className={styles.s28}>
              <label className={styles.s25}>
                <span className={styles.s26}>Vence</span>
                <input
                  value={v}
                  onChange={setV}
                  inputMode="numeric"
                  placeholder="MM/AA"
                  autoComplete="cc-exp"
                  className={styles.s27}
                />
              </label>
              <label className={styles.s25}>
                <span className={styles.s26}>Código</span>
                <input
                  value={c}
                  onChange={setC}
                  onFocus={fi}
                  onBlur={fo}
                  inputMode="numeric"
                  placeholder="123"
                  autoComplete="cc-csc"
                  className={styles.s27}
                />
              </label>
            </div>
          </div>
          <div className={styles.s29}>
            <ShieldCheck
              size={21}
              strokeWidth={1.7}
              aria-hidden="true"
              style={{ flexShrink: '0', color: '#436527' }}
            />
            <span className={styles.s30}>
              La guarda Wompi, no nosotros. La próxima vez pagas con un toque.
            </span>
          </div>
        </div>
        <div className={styles.s31}>
          <RouterLink to="/pedir/listo" className={styles.s32}>
            <span>Guardar y pagar $8.000</span>
          </RouterLink>
        </div>
      </div>
    </>
  );
}
