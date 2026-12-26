import { BUENAVENTURA, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { copFormatter, normTel, telefonoValido } from '@domix/core';
import { CampoCelular, MapaDomix, useDomixFeedback } from '@domix/ui';
import { useState, type ChangeEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { ArrowLeft, Lock, Package, User } from 'lucide-react';
import { img_d1b9d809 } from '@domix/assets';
import { useClientSession } from '../lib/ClientSessionProvider';
import { usePedidoLogic } from '../lib/pedidoDraft';
import { MAXIMO, PREGUNTA } from '../lib/necesita';
import { NotaUsd, Usd } from '../lib/dolares';
import { MetodosPago } from '../lib/MetodosPago';
import { useMetodosPago } from '../lib/useMetodosPago';
import { FOTO_SERVICIO, NOMBRE_SERVICIO, renglones } from '../lib/resumenPedido';
import { useConfirmarPedido } from '../lib/useConfirmarPedido';
import { Ajustes } from '../lib/Ajustes';
import styles from './WebPago.module.css';
import { useAutorizo } from '../legal/useAutorizo';

/** Pago en computador y tablet. Los datos de tarjeta se escriben en la pasarela segura, nunca aquí. */
export function WebPago() {
  const session = useClientSession();
  const { draft, update, cot } = usePedidoLogic();
  const { confirmar, enviando } = useConfirmarPedido(draft, cot);
  const { toast } = useDomixFeedback();
  const autorizo = useAutorizo('pedido');
  const { metodos, valor, elegir } = useMetodosPago(draft, update, cot.total);
  const [nombre, setNombre] = useState(() => localStorage.getItem('domix_cliente_nombre') ?? '');
  const [celular, setCelular] = useState(() => localStorage.getItem('domix_cliente_phone') ?? '');

  if (!enviando && (!draft.pickup || !draft.dropoff || !cot.listo))
    return <Navigate to="/pedir" replace />;

  const total = copFormatter(cot.total);
  const pagar = () => {
    const falta = autorizo.revisar();
    if (falta) return void toast(falta, 'warn');
    const telefono = normTel(session.phone ?? celular);
    if (telefonoValido(telefono)) autorizo.guardar({ telefono });
    void confirmar({ nombre, celular, metodo: valor, detalle: '' });
  };

  const campo = (
    etiqueta: string,
    value: string,
    onChange: (e: ChangeEvent<HTMLInputElement>) => void,
    extra: { placeholder?: string; inputMode?: 'tel'; autoComplete?: string } = {},
  ) => (
    <label className={styles.s59}>
      <span className={styles.s60}>{etiqueta}</span>
      <input value={value} onChange={onChange} className={styles.s61} {...extra} />
    </label>
  );

  return (
    <div className={styles.s1}>
      <Ajustes esquina />
      <div className={styles.s2}>
        <section className={styles.s3}>
          <div className={styles.s4}>
            <Link to="/pedir/paquete" className={styles.s5}>
              <ArrowLeft size={18} strokeWidth={1.7} />
              <img src={img_d1b9d809} alt="Domix" className={styles.s6} />
            </Link>
            <div>
              <div className={styles.s7}>
                {NOMBRE_SERVICIO[draft.svc]} a{' '}
                {draft.dropoffText
                  .split(',')
                  .map((x) => x.trim())
                  .find(Boolean) ?? 'tu destino'}
              </div>
              <div className={styles.s8}>
                {total} <Usd cop={cot.total} />
              </div>
              <NotaUsd />
            </div>
            <div className={styles.s9}>
              <span className={styles.s10}>
                <div className={styles.s11}>
                  <img src={FOTO_SERVICIO[draft.svc]} alt="" className={styles.s12} />
                </div>
              </span>
              <div className={styles.s13}>
                <div className={styles.s14}>{draft.necesita || NOMBRE_SERVICIO[draft.svc]}</div>
                <div className={styles.s15}>Llega en {cot.etaMin} min</div>
              </div>
            </div>
            <div className={styles.s16}>
              {renglones(draft, cot).map(([a, b]) => (
                <div key={a} className={styles.s17}>
                  <span className={styles.s18}>{a}</span>
                  <span className={styles.s19}>{b}</span>
                </div>
              ))}
              <div className={styles.s20}>
                <span>Total</span>
                <span className={styles.s21}>{total}</span>
              </div>
            </div>
            <div className={styles.s22}>
              <div className={styles.lienzo}>
                <MapaDomix
                  tileUrl={TILE_URL}
                  center={BUENAVENTURA}
                  zoom={13}
                  bounds={COBERTURA_BOUNDS}
                  origen={draft.pickup}
                  destino={draft.dropoff}
                />
              </div>
            </div>
          </div>
        </section>

        <section className={styles.s31}>
          <div className={styles.s32}>
            <h1 className={styles.s33}>
              Confirma tu <b>pedido</b>
            </h1>
            <MetodosPago metodos={metodos} valor={valor} onElegir={elegir} />
            <fieldset className={styles.grupo}>
              <legend>
                <User size={16} /> Tus datos
              </legend>
              {campo('Tu nombre', nombre, (e) => setNombre(e.target.value), {
                autoComplete: 'name',
                placeholder: 'Nombre y apellido',
              })}
              {session.verified ? null : (
                <CampoCelular
                  etiqueta="Tu celular (WhatsApp)"
                  value={celular}
                  onChange={setCelular}
                />
              )}
            </fieldset>
            <fieldset className={styles.grupo}>
              <legend>
                <Package size={16} /> Tu envío
              </legend>
              {campo(
                PREGUNTA[draft.svc].titulo,
                draft.necesita,
                (e) => update({ necesita: e.target.value.slice(0, MAXIMO) }),
                { placeholder: PREGUNTA[draft.svc].ejemplo },
              )}
              {campo(
                'Quién recibe (opcional)',
                draft.receiverName,
                (e) => update({ receiverName: e.target.value }),
                {
                  placeholder: 'Nombre de quien recibe',
                },
              )}
              <CampoCelular
                etiqueta="Celular de quien recibe"
                value={draft.receiverPhone}
                onChange={(v) => update({ receiverPhone: v })}
              />
            </fieldset>
            {autorizo.nodo}
            <button type="button" className={styles.s63} disabled={enviando} onClick={pagar}>
              <Lock size={17} aria-hidden="true" />
              {enviando
                ? 'Creando tu pedido…'
                : valor === 'cash'
                  ? `Confirmar ${total}`
                  : `Pagar ${total}`}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
