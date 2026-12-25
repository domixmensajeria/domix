import { copFormatter } from '@domix/core';
import { InstalarPwa, useDomixFeedback } from '@domix/ui';
import { useState, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router';
import { useClientSession } from '../lib/ClientSessionProvider';
import { useBeneficios } from '../lib/useBeneficios';
import { usePedidoDraft } from '../lib/pedidoDraft';
import { img_cec6e5b5 } from '@domix/assets';
import styles from './PagoListo.module.css';
import { VerificarCuenta } from '../lib/VerificarCuenta';

export function PagoListo() {
  const [{ ultimo }] = usePedidoDraft();
  const { wallet } = useClientSession();
  const nombre =
    typeof window === 'undefined'
      ? ''
      : (localStorage.getItem('domix_cliente_nombre') ?? '').split(' ')[0];
  const { toast } = useDomixFeedback();
  const beneficios = useBeneficios();
  const [doc, setDoc] = useState('');
  const [cumple, setCumple] = useState('');
  const [guardando, setGuardando] = useState(false);
  const guardarDatosExtra = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    const motivo = await beneficios.guardar(doc, cumple);
    setGuardando(false);
    toast(motivo ?? 'Guardamos tus datos.', motivo ? 'warn' : 'success');
  };
  const quotedTotal = ultimo ? copFormatter(ultimo.total) : '—';
  return (
    <>
      <div className={styles.s1} data-ancho="1">
        <div className={styles.s2}></div>
        <div className={styles.s3}>
          <span aria-hidden="true" className={styles.s4}></span>
          <span aria-hidden="true" className={styles.s5}></span>
          <span aria-hidden="true" className={styles.s6}></span>
          <span aria-hidden="true" className={styles.s7}></span>
          <span aria-hidden="true" className={styles.s8}></span>
          <span aria-hidden="true" className={styles.s9}></span>
          <div className={styles.s10}>
            <img src={img_cec6e5b5} alt="Pago aprobado" className={styles.s11} />
          </div>
        </div>
        <div className={styles.s12}>
          <h1 className={styles.s13}>{`¡Listo${nombre ? `, ${nombre}` : ''}!`}</h1>
          <p className={styles.s14}>Estamos buscando al domiciliario más cercano.</p>
        </div>
        <div className={styles.cuerpo}>
          <article className={styles.s15}>
            <div className={styles.s16}>
              <div className={styles.s17}>
                {ultimo?.metodo === 'Efectivo' ? 'Total a pagar' : 'Pedido'}
              </div>
              <div className={styles.s18}>{quotedTotal}</div>
            </div>
            <div className={styles.s19}></div>
            <div className={styles.s20}>
              <span className={styles.s21}>Con</span>
              <span className={styles.s22}>{ultimo?.metodo ?? '—'}</span>
            </div>
            {ultimo?.metodo === 'Mi saldo Domix' && wallet ? (
              <div className={styles.s20}>
                <span className={styles.s21}>Te queda</span>
                <span className={styles.s22}>{copFormatter(wallet.saldo)}</span>
              </div>
            ) : null}
            <div className={styles.s20}>
              <span className={styles.s21}>Código</span>
              <span className={styles.s22}>{ultimo?.codigo ?? '—'}</span>
            </div>
            <div className={styles.s20}>
              <span className={styles.s21}>Llega en</span>
              <span className={styles.s22}>{ultimo ? `${ultimo.etaMin} min` : '—'}</span>
            </div>
            <div className={styles.s23}>
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s24}
              >
                <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
              </svg>
              <span className={styles.s25}>
                Con tu código puedes seguir el pedido en cualquier momento
              </span>
            </div>
          </article>
          <VerificarCuenta volver={ultimo ? `/seguimiento/${ultimo.codigo}` : '/pedidos'} />
          {beneficios.completo === false ? (
            <form
              onSubmit={(e) => void guardarDatosExtra(e)}
              style={{
                background: '#fff',
                borderRadius: 18,
                padding: 16,
                border: '1px solid #E6E0D6',
                display: 'grid',
                gap: 10,
                marginTop: 12,
              }}
            >
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0E2238' }}>
                Desbloquea beneficios y regalos de cumpleaños (opcional)
              </div>
              <input
                value={doc}
                onChange={(e) => setDoc(e.target.value)}
                placeholder="Tu cédula / documento"
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1px solid #D7D0C4',
                  font: 'inherit',
                  fontSize: 14,
                }}
              />
              <input
                type="date"
                value={cumple}
                onChange={(e) => setCumple(e.target.value)}
                aria-label="Fecha de cumpleaños"
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1px solid #D7D0C4',
                  font: 'inherit',
                  fontSize: 14,
                }}
              />
              <button
                type="submit"
                disabled={guardando}
                style={{
                  border: 0,
                  borderRadius: 12,
                  padding: '10px 14px',
                  background: '#0E2238',
                  color: '#fff',
                  font: 'inherit',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {guardando ? 'Guardando…' : 'Guardar'}
              </button>
            </form>
          ) : null}
          <InstalarPwa variante="banner" />
        </div>
        <div className={styles.s26}>
          <RouterLink
            to={ultimo ? `/seguimiento/${ultimo.codigo}` : '/pedidos'}
            className={styles.s27}
          >
            <span>Seguir mi pedido</span>
          </RouterLink>
          <RouterLink to="/" className={styles.s28}>
            Volver al inicio
          </RouterLink>
        </div>
      </div>
    </>
  );
}
