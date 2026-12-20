import { BUENAVENTURA, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { copFormatter } from '@domix/core';
import { CampoCelular, MapaDomix } from '@domix/ui';
import { useState, type ChangeEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { ArrowLeft, ArrowRight, Package, User, Wallet } from 'lucide-react';
import { img_49809b3d, img_ba504eb2, img_d1b9d809 } from '@domix/assets';
import { useClientSession } from '../lib/ClientSessionProvider';
import { usePedidoLogic } from '../lib/pedidoDraft';
import { useConfirmarPedido, type DatosPedido } from '../lib/useConfirmarPedido';
import styles from './WebPago.module.css';

const SERVICIO: Record<string, string> = {
  domicilio: 'Domicilio',
  mensajeria: 'Mensajería',
  mandado: 'Mandado',
  encomienda: 'Paquete',
};

/** Pago en computador y tablet. Los datos de tarjeta se escriben en la pasarela segura, nunca aquí. */
export function WebPago() {
  const session = useClientSession();
  const { draft, update, cot, baseTxt, extraTxt, turboTxt } = usePedidoLogic();
  const { confirmar, enviando } = useConfirmarPedido(draft, cot);
  const [nombre, setNombre] = useState(() => localStorage.getItem('domix_cliente_nombre') ?? '');
  const [celular, setCelular] = useState(() => localStorage.getItem('domix_cliente_phone') ?? '');

  if (!enviando && (!draft.pickup || !draft.dropoff || !cot.listo)) return <Navigate to="/pedir" replace />;

  const total = copFormatter(cot.total);
  const saldo = session.wallet?.saldo ?? 0;
  const conSaldo = session.verified && saldo >= cot.total;
  const pagar = (metodo: DatosPedido['metodo']) =>
    void confirmar({ nombre, celular, metodo, detalle: draft.notes });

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
      <div className={styles.s2}>
        <section className={styles.s3}>
          <div className={styles.s4}>
            <Link to="/pedir/paquete" className={styles.s5}>
              <ArrowLeft size={18} strokeWidth={1.7} />
              <img src={img_d1b9d809} alt="Domix" className={styles.s6} />
            </Link>
            <div>
              <div className={styles.s7}>
                {SERVICIO[draft.svc]} a {draft.dropoffText.split(',').map((x) => x.trim()).find(Boolean) ?? 'tu destino'}
              </div>
              <div className={styles.s8}>{total}</div>
            </div>
            <div className={styles.s9}>
              <span className={styles.s10}>
                <div className={styles.s11}>
                  <img
                    src={draft.svc === 'encomienda' ? img_49809b3d : img_ba504eb2}
                    alt=""
                    className={styles.s12}
                  />
                </div>
              </span>
              <div className={styles.s13}>
                <div className={styles.s14}>{draft.notes || SERVICIO[draft.svc]}</div>
                <div className={styles.s15}>Llega en {cot.etaMin} min</div>
              </div>
            </div>
            <div className={styles.s16}>
              {(draft.svc === 'mandado'
                ? [['Turbo', turboTxt]]
                : [
                    ['Primeros 2 km', baseTxt],
                    ['Kilómetros adicionales', extraTxt],
                    ['Turbo', turboTxt],
                  ]
              ).map(([a, b]) => (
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
            <h1 className={styles.s33}>Elige cómo pagar</h1>
            {session.verified ? (
              <button
                type="button"
                className={styles.s34}
                disabled={!conSaldo || enviando}
                onClick={() => pagar('wallet')}
              >
                <span className={styles.s35}>
                  <Wallet size={20} strokeWidth={1.7} />
                </span>
                <span className={styles.s13}>
                  <span className={styles.s36}>Pagar con mi saldo</span>
                  <span className={styles.s37}>
                    Tienes {copFormatter(saldo)}
                    {conSaldo ? ', un clic y listo' : ', no alcanza'}
                  </span>
                </span>
                <ArrowRight size={20} strokeWidth={1.7} />
              </button>
            ) : null}
            <fieldset className={styles.grupo}>
              <legend>
                <User size={16} /> Tus datos
              </legend>
              {campo('Tu nombre', nombre, (e) => setNombre(e.target.value), {
                autoComplete: 'name',
                placeholder: 'Nombre y apellido',
              })}
              {session.verified ? null : (
                <CampoCelular etiqueta="Tu celular (WhatsApp)" value={celular} onChange={setCelular} />
              )}
            </fieldset>
            <fieldset className={styles.grupo}>
              <legend>
                <Package size={16} /> Tu envío
              </legend>
              {campo(
                draft.svc === 'mandado' ? '¿Qué necesitas que hagamos?' : '¿Qué llevamos? (opcional)',
                draft.notes,
                (e) => update({ notes: e.target.value }),
                { placeholder: 'Ej. un portátil, documentos, comida' },
              )}
              {campo('Quién recibe (opcional)', draft.receiverName, (e) => update({ receiverName: e.target.value }), {
                placeholder: 'Nombre de quien recibe',
              })}
              <CampoCelular
                etiqueta="Celular de quien recibe"
                value={draft.receiverPhone}
                onChange={(v) => update({ receiverPhone: v })}
              />
            </fieldset>
            <button type="button" className={styles.s63} disabled={enviando} onClick={() => pagar('card')}>
              {enviando ? 'Creando tu pedido…' : `Pagar ${total}`}
            </button>
            <div className={styles.s64}>
              <span className={styles.s65}>Pasarela de pagos segura</span>
              <div className={styles.s66}>Tarjeta</div>
              <div className={styles.s66}>Nequi</div>
              <div className={styles.s66}>PSE</div>
              <div className={styles.s66}>Banco</div>
            </div>
            {draft.svc === 'mandado' ? null : (
              <button type="button" className={styles.efectivo} disabled={enviando} onClick={() => pagar('cash')}>
                Prefiero pagar en efectivo
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
