import { useDomixFeedback } from '@domix/ui';
import { Fragment, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft, Minus, NotebookPen, Plus, User } from 'lucide-react';
import { img_49809b3d } from '@domix/assets';
import styles from './Paquete.module.css';
import { usePaqueteLogic } from './Paquete.logic';

export function Paquete() {
  const { mas, menos, ofertaTxt, ques, tams, total } = usePaqueteLogic();
  const { toast } = useDomixFeedback();
  const photoRef = useRef<HTMLInputElement | null>(null);
  const [receiver, setReceiver] = useState('Paola Riascos');
  const [receiverPhone, setReceiverPhone] = useState('318 555 0164');
  const [notes, setNotes] = useState(
    'Casa azul, al lado de la bodega. Timbre dañado, por favor llamar.',
  );
  const [photoName, setPhotoName] = useState<string | null>(null);
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <div className={styles.s3}>
            <RouterLink to="/pedir" aria-label="Volver" className={styles.s4}>
              <ArrowLeft
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
            </RouterLink>
            <h1 className={styles.s5}>Cuéntanos qué es</h1>
            <span className={styles.s6}>2 de 3</span>
          </div>
          <div role="group" aria-label="Qué envías" className={styles.s7}>
            {(ques as any[]).map((q: any, _i: number) => (
              <Fragment key={_i}>
                <button
                  type="button"
                  onClick={q.p}
                  aria-pressed={q.on}
                  style={{
                    border: '0',
                    font: 'inherit',
                    cursor: 'pointer',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                    height: '44px',
                    paddingLeft: '16px',
                    paddingRight: '16px',
                    borderRadius: '22px',
                    fontSize: '14px',
                    fontWeight: '600',
                    background: `${q.bg}`,
                    color: `${q.fg}`,
                    boxShadow: '0 0 0 1px rgba(14,34,56,.06)',
                  }}
                >
                  {q.n}
                </button>
              </Fragment>
            ))}
          </div>
          <div role="group" aria-label="Tamaño" className={styles.s8}>
            {(tams as any[]).map((t: any, _i: number) => (
              <Fragment key={_i}>
                <button
                  type="button"
                  onClick={t.p}
                  aria-pressed={t.on}
                  style={{
                    border: '0',
                    font: 'inherit',
                    cursor: 'pointer',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                    background: '#FFFFFF',
                    borderRadius: '22px',
                    boxShadow:
                      '0 0 0 1px rgba(14,34,56,.05),0 1px 2px rgba(14,34,56,.04),0 10px 24px -12px rgba(14,34,56,.14)',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    color: '#0E2238',
                    textAlign: 'center',
                    height: '142px',
                    outline: `2px solid ${t.b}`,
                    outlineOffset: '-2px',
                  }}
                >
                  <img
                    src={img_49809b3d}
                    alt=""
                    style={{
                      height: `${t.h}`,
                      width: 'auto',
                      display: 'block',
                      marginBottom: '8px',
                    }}
                  />
                  <span className={styles.s9}>{t.n}</span>
                  <span className={styles.s10}>{t.d}</span>
                </button>
              </Fragment>
            ))}
          </div>
          <div className={styles.s11}>
            <label className={styles.s12}>
              <User
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#616E80' }}
              />
              <input
                value={receiver}
                onChange={(e) => setReceiver(e.target.value)}
                aria-label="Quién recibe"
                className={styles.s13}
              />
              <span className={styles.s6}>Recibe</span>
            </label>
            <label className={styles.s12}>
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
                className={styles.s14}
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
              </svg>
              <input
                value={receiverPhone}
                onChange={(e) => setReceiverPhone(e.target.value)}
                aria-label="Celular de quien recibe"
                className={styles.s15}
              />
            </label>
            <label className={styles.s16}>
              <NotebookPen
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#616E80', marginTop: '2px' }}
              />
              <textarea
                rows={2}
                aria-label="Indicaciones"
                className={styles.s17}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
          </div>
          <input
            ref={photoRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setPhotoName(file.name);
                toast(`Foto "${file.name}" adjuntada al pedido.`, 'success');
              }
            }}
          />
          <button type="button" onClick={() => photoRef.current?.click()} className={styles.s18}>
            <span className={styles.s19}>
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
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path>
                <circle cx="12" cy="13" r="3"></circle>
              </svg>
            </span>
            <span className={styles.s21}>
              <span className={styles.s22}>
                {photoName ? `Foto lista: ${photoName}` : 'Agrega una foto'}
              </span>
              <span className={styles.s23}>Así Jhon sabe qué buscar</span>
            </span>
            <Plus size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </button>
          <div className={styles.s24}>
            <div className={styles.s21}>
              <div className={styles.s25}>Pon tu precio</div>
              <div className={styles.s26}>{ofertaTxt}</div>
            </div>
            <button type="button" aria-label="Bajar 500" onClick={menos} className={styles.s27}>
              <Minus size={17} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            </button>
            <span className={styles.s28}>{total}</span>
            <button type="button" aria-label="Subir 500" onClick={mas} className={styles.s27}>
              <Plus size={17} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            </button>
          </div>
        </div>
        <div className={styles.s29}>
          <RouterLink to="/pedir/pago" className={styles.s30}>
            <span>Ir a pagar</span>
          </RouterLink>
        </div>
      </div>
    </>
  );
}
