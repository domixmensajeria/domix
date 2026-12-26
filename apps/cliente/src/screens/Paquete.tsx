import { copFormatter, telefonoValido } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { Fragment, useRef } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ArrowLeft, Minus, NotebookPen, Plus, User } from 'lucide-react';
import { img_49809b3d } from '@domix/assets';
import { BarraFlotante } from '../lib/BarraFlotante';
import { AVISO_NECESIDAD, faltaNecesidad, MAXIMO, PREGUNTA } from '../lib/necesita';
import { FOTO_SERVICIO } from '../lib/resumenPedido';
import styles from './Paquete.module.css';
import { Ajustes } from '../lib/Ajustes';
import { usePaqueteLogic } from './Paquete.logic';

export function Paquete() {
  const { mas, menos, ofertaTxt, ques, tams, total, draft, update, cot } = usePaqueteLogic();
  const { toast } = useDomixFeedback();
  const navigate = useNavigate();
  const { receiverName: receiver, receiverPhone, notes } = draft;
  const setReceiver = (v: string) => update({ receiverName: v });
  const setReceiverPhone = (v: string) => update({ receiverPhone: v });
  const setNotes = (v: string) => update({ notes: v });
  const mandado = draft.svc === 'mandado';
  const pregunta = PREGUNTA[draft.svc];
  const caja = useRef<HTMLTextAreaElement | null>(null);

  const continuar = () => {
    if (!cot.listo) {
      toast('Primero elige dónde recogemos y dónde entregamos.', 'warn');
      navigate('/pedir');
      return;
    }
    if (faltaNecesidad(draft)) {
      toast(AVISO_NECESIDAD, 'warn');
      caja.current?.focus();
      return;
    }
    if (receiver.trim().length < 2) {
      toast('Escribe el nombre de quien recibe.', 'warn');
      return;
    }
    if (!telefonoValido(receiverPhone)) {
      toast('Revisa el celular de quien recibe.', 'warn');
      return;
    }
    navigate('/pedir/pago');
  };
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
            <h1 className={styles.s5}>{pregunta.titulo}</h1>
            <Ajustes movil />
          </div>
          <section className={styles.necesita}>
            <img src={FOTO_SERVICIO[draft.svc]} alt="" />
            <textarea
              ref={caja}
              rows={4}
              maxLength={MAXIMO}
              aria-label={pregunta.titulo}
              aria-required="true"
              placeholder={pregunta.ejemplo}
              value={draft.necesita}
              onChange={(e) => update({ necesita: e.target.value })}
            />
          </section>
          <div className={styles.atajos}>
            {pregunta.atajos.map((x) => (
              <button
                key={x}
                type="button"
                onClick={() => {
                  const antes = draft.necesita.trim();
                  if (!antes.includes(x))
                    update({ necesita: `${antes ? `${antes}, ` : ''}${x}: `.slice(0, MAXIMO) });
                  caja.current?.focus();
                }}
              >
                {x}
              </button>
            ))}
          </div>
          {mandado ? (
            <label className={styles.compra}>
              <span>
                <b>¿Hay que comprar algo?</b>
                <small>Valor aproximado. Va aparte del servicio.</small>
              </span>
              <input
                inputMode="numeric"
                aria-label="Valor aproximado de la compra"
                placeholder="$0"
                value={draft.compra ? copFormatter(draft.compra) : ''}
                onChange={(e) =>
                  update({
                    compra: Math.min(2_000_000, Number(e.target.value.replace(/\D/g, '')) || 0),
                  })
                }
              />
            </label>
          ) : (
            <>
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
                        height: '36px',
                        paddingLeft: '14px',
                        paddingRight: '14px',
                        borderRadius: '18px',
                        fontSize: '13.5px',
                        fontWeight: '600',
                        background: `${q.bg}`,
                        color: `${q.fg}`,
                        boxShadow: '0 0 0 1px rgba(11,11,12,.06)',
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
                        background: 'var(--dx-sup)',
                        borderRadius: '22px',
                        boxShadow:
                          '0 0 0 1px rgba(11,11,12,.05),0 1px 2px rgba(11,11,12,.04),0 10px 24px -12px rgba(11,11,12,.14)',
                        padding: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        color: 'var(--dx-tinta)',
                        textAlign: 'center',
                        height: '124px',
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
            </>
          )}
          <div className={styles.s11}>
            <label className={styles.s12}>
              <User
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: 'var(--dx-suave)' }}
              />
              <input
                value={receiver}
                onChange={(e) => setReceiver(e.target.value)}
                aria-label="Quién recibe"
                placeholder="¿Quién recibe?"
                className={styles.s13}
              />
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
                placeholder="Su celular"
                inputMode="tel"
                className={styles.s15}
              />
            </label>
            <label className={styles.s16}>
              <NotebookPen
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: 'var(--dx-suave)', marginTop: '2px' }}
              />
              <textarea
                rows={2}
                aria-label="Indicaciones"
                placeholder="Apartamento, color de la casa…"
                className={styles.s17}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
          </div>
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
        <BarraFlotante
          accion={{ texto: 'Ir a pagar', onClick: continuar }}
          resumen={{ titulo: String(total), texto: cot.listo ? `Llega en ${cot.etaMin} min` : '' }}
        />
      </div>
    </>
  );
}
