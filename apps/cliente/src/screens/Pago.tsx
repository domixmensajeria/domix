import { copFormatter } from '@domix/core';
import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft, Banknote, CreditCard, Lock, Wallet } from 'lucide-react';
import { img_ba504eb2 } from '@domix/assets';
import { useClientSession } from '../lib/ClientSessionProvider';
import { useConfirmarPedido } from '../lib/useConfirmarPedido';
import styles from './Pago.module.css';
import { usePagoLogic } from './Pago.logic';

const NOMBRE_KEY = 'domix_cliente_nombre';

export function Pago() {
  const session = useClientSession();
  const { boton, m_card, m_cash, m_wallet, mb_card, mb_cash, mb_wallet, mp_card, mp_cash, mp_wallet, mr_card, mr_cash, mr_wallet, ques, tams, draft, update, cot } = usePagoLogic();
  const { confirmar: pedir, enviando } = useConfirmarPedido(draft, cot);
  const [nombre, setNombre] = useState(() =>
    typeof window === 'undefined' ? '' : (localStorage.getItem(NOMBRE_KEY) ?? ''),
  );
  const [celular, setCelular] = useState(() => localStorage.getItem('domix_cliente_phone') ?? '');
  const esMandado = draft.svc === 'mandado';
  const saldo = session.wallet?.saldo ?? 0;
  const saldoAlcanza = saldo >= cot.total;
  const quotedTotal = cot.listo ? copFormatter(cot.total) : '—';
  const dropoff = draft.dropoffText || 'tu destino';

  useEffect(() => {
    void session.refreshWallet();
    // Solo al abrir la pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Si el saldo no sirve (sin sesión o insuficiente), el pago por defecto pasa a Wompi.
  const walletListo = !session.verified || session.wallet !== null;
  useEffect(() => {
    if (walletListo && !saldoAlcanza && draft.pago === 'wallet') update({ pago: 'card' });
  }, [walletListo, saldoAlcanza, draft.pago, update]);

  // El mandado exige pago previo: no se ofrece efectivo.
  useEffect(() => {
    if (esMandado && draft.pago === 'cash') update({ pago: 'wallet' });
  }, [esMandado, draft.pago, update]);

  const categoria = (ques as Array<{ n: string; on: boolean }>).find((q) => q.on)?.n ?? 'Paquete';
  const tamano = (tams as Array<{ n: string; on: boolean }>).find((x) => x.on)?.n ?? '';
  const confirmar = () =>
    pedir({ nombre, celular, metodo: draft.pago as 'wallet' | 'cash' | 'card', detalle: [categoria, tamano].filter(Boolean).join(' · ') });
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <div className={styles.s3}>
            <RouterLink to="/pedir/paquete" aria-label="Volver" className={styles.s4}>
              <ArrowLeft
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
            </RouterLink>
            <h1 className={styles.s5}>Pagar</h1>
            <span className={styles.s6}>
              <Lock size={15} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
              Seguro
            </span>
          </div>
          <div className={styles.s7}>
            <div className={styles.s8}>
              <div className={styles.s9}>{draft.svc === 'mandado' ? 'Mandado' : 'Pedido'} a {dropoff}</div>
              <div className={styles.s10}>{quotedTotal}</div>
              <div className={styles.s11}>
                <svg
                  aria-hidden="true"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s12}
                >
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                Llega en {cot.listo ? `${cot.etaMin} min` : '—'}
              </div>
            </div>
            <div className={styles.s13}>
              <img src={img_ba504eb2} alt="Bolsa Domix" className={styles.s14} />
            </div>
          </div>
          <h2 className={styles.s15}>
            {esMandado ? 'Pago previo obligatorio · Saldo o pasarela' : 'Elige cómo pagas'}
          </h2>
          <label style={{ display: 'block', margin: '0 0 12px', fontSize: 12, color: '#616E80' }}>
            Tu nombre
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Como te conoce el domiciliario"
              autoComplete="name"
              style={{
                display: 'block',
                width: '100%',
                boxSizing: 'border-box',
                marginTop: 4,
                padding: '12px 14px',
                borderRadius: 14,
                border: '1px solid #D7D0C4',
                font: 'inherit',
                fontSize: 15,
                color: '#0E2238',
              }}
            />
          </label>
          {session.verified ? null : (
            <label style={{ display: 'block', margin: '0 0 12px', fontSize: 12, color: '#616E80' }}>
              Tu celular (WhatsApp)
              <input
                value={celular}
                onChange={(e) => setCelular(e.target.value)}
                placeholder="300 123 4567"
                inputMode="tel"
                autoComplete="tel"
                style={{
                  display: 'block',
                  width: '100%',
                  boxSizing: 'border-box',
                  marginTop: 4,
                  padding: '12px 14px',
                  borderRadius: 14,
                  border: '1px solid #D7D0C4',
                  font: 'inherit',
                  fontSize: 15,
                  color: '#0E2238',
                }}
              />
            </label>
          )}
          <div role="group" aria-label="Cómo pagas" className={styles.s16}>
            <button
              type="button"
              onClick={mp_wallet}
              aria-pressed={m_wallet}
              disabled={!session.verified || !saldoAlcanza}
              style={{
                border: '0',
                font: 'inherit',
                cursor: !session.verified || !saldoAlcanza ? 'not-allowed' : 'pointer',
                opacity: !session.verified || !saldoAlcanza ? 0.5 : 1,
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                textAlign: 'left',
                color: '#0E2238',
                borderRadius: '18px',
                width: '100%',
                background: 'transparent',
                outline: `2px solid ${mb_wallet}`,
                outlineOffset: '-2px',
              }}
            >
              <span className={styles.s17}><Wallet size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} /></span>
              <span className={styles.s8}>
                <span className={styles.s18}>Mi saldo Domix</span>
                <span className={styles.s19}>{session.verified ? (saldoAlcanza ? `Tienes ${copFormatter(saldo)}` : `Tienes ${copFormatter(saldo)} · no alcanza`) : 'Verifica tu celular para usarlo'}</span>
              </span>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '11px',
                  boxSizing: 'border-box',
                  flexShrink: '0',
                  background: '#FFFFFF',
                  border: `${mr_wallet}`,
                }}
              ></span>
            </button>
            <button
              type="button"
              onClick={mp_card}
              aria-pressed={m_card}
              style={{
                border: '0',
                font: 'inherit',
                cursor: 'pointer',
                opacity: 1,
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                textAlign: 'left',
                color: '#0E2238',
                borderRadius: '18px',
                width: '100%',
                background: 'transparent',
                outline: `2px solid ${mb_card}`,
                outlineOffset: '-2px',
              }}
            >
              <span className={styles.s17}><CreditCard size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} /></span>
              <span className={styles.s8}>
                <span className={styles.s18}>Pasarela de pagos</span>
                <span className={styles.s19}>Tarjeta, Nequi, PSE o Bancolombia</span>
              </span>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '11px',
                  boxSizing: 'border-box',
                  flexShrink: '0',
                  background: '#FFFFFF',
                  border: `${mr_card}`,
                }}
              ></span>
            </button>
            {!esMandado
              ? (
            <button
              type="button"
              onClick={mp_cash}
              aria-pressed={m_cash}
              style={{
                border: '0',
                font: 'inherit',
                cursor: 'pointer',
                opacity: 1,
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                textAlign: 'left',
                color: '#0E2238',
                borderRadius: '18px',
                width: '100%',
                background: 'transparent',
                outline: `2px solid ${mb_cash}`,
                outlineOffset: '-2px',
              }}
            >
              <span className={styles.s17}><Banknote size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} /></span>
              <span className={styles.s8}>
                <span className={styles.s18}>Efectivo</span>
                <span className={styles.s19}>Pagas al domiciliario al recibir</span>
              </span>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '11px',
                  boxSizing: 'border-box',
                  flexShrink: '0',
                  background: '#FFFFFF',
                  border: `${mr_cash}`,
                }}
              ></span>
            </button>
              )
              : null}
          </div>
          <RouterLink
            to="/cuenta"
            style={{ display: 'block', marginTop: 12, fontSize: 13, fontWeight: 600, color: '#436527' }}
          >
            Recargar mi saldo Domix
          </RouterLink>
        </div>
        <div className={styles.s22}>
          <button
            type="button"
            onClick={() => void confirmar()}
            disabled={enviando || !cot.listo}
            className={styles.s23}
            style={{ border: 0, font: 'inherit', cursor: 'pointer', width: '100%', opacity: enviando || !cot.listo ? 0.6 : 1 }}
          >
            <span>{enviando ? 'Creando tu pedido…' : boton}</span>
          </button>
          <div className={styles.s24}>Pagos cifrados y protegidos en línea</div>
        </div>
      </div>
    </>
  );
}
