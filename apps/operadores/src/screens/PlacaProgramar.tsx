import { caliProgramarMiSalida } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { Fragment } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { Banknote, BusFront, Minus, Plus } from 'lucide-react';
import { img_bc39efbf } from '@domix/assets';
import styles from './PlacaProgramar.module.css';
import { usePlacaProgramarLogic } from './PlacaProgramar.logic';

export function PlacaProgramar() {
  const { cup, dias, horas, ma, me, neto, sent, sv, ven } = usePlacaProgramarLogic();
  const feedback = useDomixFeedback();
  const navigate = useNavigate();
  return (
    <>
      <div className={styles.s1}>
        <main className={styles.s2}>
          <div className={styles.s3}>
            <h1 className={styles.s4}>
              ¿Cuándo
              <br />
              sales?
            </h1>
            <div role="img" aria-label="Van" className={styles.s5}>
              <img src={img_bc39efbf} alt="" className={styles.s6} />
            </div>
          </div>
          <div className={styles.s7}>
            <span className={styles.s8}>Vas</span>
            <div className={styles.s9}>
              {(sent as any[]).map((d: any, _i: number) => (
                <Fragment key={_i}>
                  <button
                    type="button"
                    onClick={d.p}
                    aria-pressed={d.on}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      flex: '1 1 0',
                      minWidth: '0',
                      height: '50px',
                      borderRadius: '25px',
                      padding: '0',
                      fontSize: '14px',
                      fontWeight: '600',
                      whiteSpace: 'nowrap',
                      background: `${d.bg}`,
                      color: `${d.fg}`,
                      transition: 'background .2s',
                    }}
                  >
                    {d.n}
                  </button>
                </Fragment>
              ))}
            </div>
          </div>
          <div className={styles.s7}>
            <span className={styles.s8}>Día</span>
            <div className={styles.s9}>
              {(dias as any[]).map((d: any, _i: number) => (
                <Fragment key={_i}>
                  <button
                    type="button"
                    onClick={d.p}
                    aria-pressed={d.on}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      flex: '1 1 0',
                      minWidth: '0',
                      height: '50px',
                      borderRadius: '25px',
                      padding: '0',
                      fontSize: '14px',
                      fontWeight: '600',
                      whiteSpace: 'nowrap',
                      background: `${d.bg}`,
                      color: `${d.fg}`,
                      transition: 'background .2s',
                    }}
                  >
                    {d.n}
                  </button>
                </Fragment>
              ))}
            </div>
          </div>
          <div className={styles.s7}>
            <span className={styles.s8}>Hora</span>
            <div className={styles.s9}>
              {(horas as any[]).map((d: any, _i: number) => (
                <Fragment key={_i}>
                  <button
                    type="button"
                    onClick={d.p}
                    aria-pressed={d.on}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      flex: '1 1 0',
                      minWidth: '0',
                      height: '50px',
                      borderRadius: '25px',
                      padding: '0',
                      fontSize: '14px',
                      fontWeight: '600',
                      whiteSpace: 'nowrap',
                      background: `${d.bg}`,
                      color: `${d.fg}`,
                      transition: 'background .2s',
                    }}
                  >
                    {d.n}
                  </button>
                </Fragment>
              ))}
            </div>
          </div>
          <label className={styles.s10}>
            <span className={styles.s11}>
              <span>Cuánto esperas</span>
              <span className={styles.s12}>
                {ven}
                {' min'}
              </span>
            </span>
            <input
              type="range"
              min="15"
              max="60"
              step="15"
              value={ven}
              onChange={sv}
              className={styles.s13}
            />
          </label>
          <div className={styles.s3}>
            <span className={styles.s8}>Puestos</span>
            <div className={styles.s14}>
              <button type="button" aria-label="Menos" onClick={me} className={styles.s15}>
                <Minus size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
              </button>
              <span className={styles.s16}>{cup}</span>
              <button type="button" aria-label="Más" onClick={ma} className={styles.s15}>
                <Plus size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
              </button>
            </div>
          </div>
        </main>
        <div className={styles.s17}>
          <div className={styles.s18}>
            <div>
              <div className={styles.s19}>Si se llena, te quedan</div>
              <div className={styles.s20}>{neto}</div>
            </div>
            <span className={styles.s21}>90% es tuyo</span>
          </div>
          <button
            type="button"
            onClick={async () => {
              const { toast } = feedback;
              await caliProgramarMiSalida({
                cupos: cup,
                espera_min: ven,
              }).catch(() => undefined);
              toast(`Salida publicada (${cup} puestos · neto est. ${neto}).`, 'success');
              navigate('/cali');
            }}
            className={styles.s22}
          >
            Publicar salida
          </button>
        </div>
        <nav aria-label="Principal" className={styles.s23}>
          <RouterLink to="/cali" aria-label="Mi salida" className={styles.s24}>
            <BusFront size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <RouterLink to="/cali/programar" aria-current="page" className={styles.s25}>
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
              className={styles.s26}
            >
              <path d="M8 2v4"></path>
              <path d="M16 2v4"></path>
              <path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8"></path>
              <path d="M3 10h18"></path>
              <path d="M16 19h6"></path>
              <path d="M19 16v6"></path>
            </svg>
            Programar
          </RouterLink>
          <RouterLink to="/cali/encomienda" aria-label="Carga" className={styles.s24}>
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
              className={styles.s26}
            >
              <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
              <path d="M12 22V12"></path>
              <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
              <path d="m7.5 4.27 9 5.15"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cali/liquidacion" aria-label="Pagos" className={styles.s24}>
            <Banknote size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
