import { iniciarRecargaClienteWompi } from '@domix/api';
import { copFormatter, PUNTOS_DOMIX_MIN_CANJE, valorarPuntosDomixWallet } from '@domix/core';
import { trackDomixEvent, useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ArrowUpRight, ChevronRight, MapPin, Nfc, Plus, User } from 'lucide-react';
import { img_018527c6, img_2016ced8 } from '@domix/assets';
import { appUrl } from '@domix/core/links';
import styles from './Cuenta.module.css';
import { useCuentaLogic } from './Cuenta.logic';

export function Cuenta() {
  const { bono, ok } = useCuentaLogic();
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const [balance, setBalance] = useState(45000);
  const [puntos, setPuntos] = useState(140);

  const openCanjeModal = () => {
    const min = PUNTOS_DOMIX_MIN_CANJE;
    const canCanjear = puntos >= min;
    const bonoCop = valorarPuntosDomixWallet(puntos);
    openModal({
      badge: 'Puntos Domix · Alcanzables',
      title: canCanjear ? 'Canjear puntos a tu Wallet' : `Te faltan ${min - puntos} puntos`,
      subtitle:
        'Acumula puntos con cada domicilio, mandado o viaje a Cali (vence cada 60 días) y conviértelos directo en Saldo Domix.',
      summaryRows: [
        { label: 'Puntos disponibles', value: `${puntos} pts` },
        { label: 'Equivalente en Saldo Domix', value: copFormatter(bonoCop) },
        { label: 'Mínimo para redimir', value: `${min} pts ($5.000)` },
      ],
      confirmLabel: canCanjear
        ? `Abonar ${copFormatter(bonoCop)} a mi Wallet`
        : 'Seguir acumulando',
      onConfirm: () => {
        if (!canCanjear) return;
        setBalance((b) => b + bonoCop);
        setPuntos(0);
        toast(`¡Listo! Se abonaron ${copFormatter(bonoCop)} a tu Saldo Domix.`, 'success');
      },
    });
  };

  const openRecargarModal = () => {
    openModal({
      badge: 'Recarga instantánea Wompi',
      title: 'Recargar saldo Domix',
      subtitle: 'Úsalo con un toque en domicilios, mandados o reservas a Cali.',
      summaryRows: [{ label: 'Saldo actual', value: copFormatter(balance) }],
      fields: [
        {
          name: 'monto',
          label: 'Monto a recargar (COP)',
          type: 'number',
          defaultValue: '20000',
          required: true,
        },
        {
          name: 'metodo',
          label: 'Medio de pago',
          type: 'select',
          defaultValue: 'Nequi / PSE',
          options: [
            { value: 'Nequi / PSE', label: 'Wompi · Nequi o Bancolombia' },
            { value: 'Tarjeta', label: 'Tarjeta débito o crédito' },
          ],
        },
      ],
      confirmLabel: 'Continuar con Wompi',
      onConfirm: async (v) => {
        const monto = Math.max(10000, Number(v.monto) || 20000);
        trackDomixEvent({
          eventName: 'InitiateCheckout',
          value: monto,
          currency: 'COP',
          metadata: { wompi_flow: 'cliente_wallet', metodo: v.metodo || 'Nequi / PSE' },
        });
        const checkout = await iniciarRecargaClienteWompi(
          '3157924906',
          'Yuli Riascos',
          monto,
        ).catch(() => null);
        if (checkout?.data?.url) {
          toast(`Redirigiendo a Wompi por ${copFormatter(monto)}…`, 'success');
          window.open(checkout.data.url, '_blank', 'noopener');
          return;
        }
        setBalance((b) => b + monto);
        toast(`Recarga de ${copFormatter(monto)} acreditada en tu tarjeta Domix.`, 'success');
      },
    });
  };

  const openRecibosModal = () => {
    openModal({
      badge: 'Historial de movimientos',
      title: 'Tus recibos recientes',
      summaryRows: [
        { label: 'Hoy · Encomienda Bellavista', value: '-$10.200' },
        { label: 'Ayer · Mandado / Trámite EPS', value: '-$7.000' },
        { label: 'Bono Domix pedido #10', value: '+$5.000' },
        { label: 'Saldo disponible', value: copFormatter(balance) },
      ],
      confirmLabel: 'Cerrar',
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <main className={styles.s2}>
          <div className={styles.s3}>
            <span className={styles.s4}>YR</span>
            <div className={styles.s5}>
              <h1 className={styles.s6}>Yuli Riascos</h1>
              <div className={styles.s7}>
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
                  className={styles.s8}
                >
                  <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"></path>
                  <path d="m9 12 2 2 4-4"></path>
                </svg>
                WhatsApp y Google verificados
              </div>
            </div>
          </div>
          <div className={styles.s9}>
            <span aria-hidden="true" className={styles.s10}></span>
            <svg
              aria-hidden="true"
              viewBox="0 0 200 200"
              fill="none"
              stroke="#B5CE9E"
              strokeWidth="26"
              strokeLinecap="round"
              className={styles.s11}
            >
              <path d="M40 40L160 160M160 40L40 160"></path>
            </svg>
            <div className={styles.s12}>
              <div>
                <div className={styles.s13}>Saldo Domix</div>
                <div className={styles.s14}>{copFormatter(balance)}</div>
              </div>
              <img src={img_018527c6} alt="Domix" className={styles.s15} />
            </div>
            <div className={styles.s16}>
              <svg aria-hidden="true" width="40" height="30" viewBox="0 0 40 30">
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
              <Nfc
                size={20}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', opacity: '.8' }}
              />
            </div>
            <div className={styles.s17}>
              <div>
                <div className={styles.s18}>•••• •••• •••• 0149</div>
                <div className={styles.s19}>YULI RIASCOS</div>
              </div>
              <div className={styles.s20}>08/29</div>
            </div>
          </div>
          <div className={styles.s21}>
            <button type="button" onClick={openRecargarModal} className={styles.s22}>
              <Plus size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
              Recargar
            </button>
            <button
              type="button"
              onClick={() => {
                toast('Elige el servicio que deseas pagar con tu saldo.', 'info');
                navigate('/pedir');
              }}
              className={styles.s23}
            >
              <ArrowUpRight
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
              Pagar
            </button>
            <button type="button" onClick={openRecibosModal} className={styles.s23}>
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
                className={styles.s8}
              >
                <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"></path>
                <path d="M14 8H8"></path>
                <path d="M16 12H8"></path>
                <path d="M13 16H8"></path>
              </svg>
              Recibos
            </button>
          </div>
          <div
            role="region"
            aria-label="Puntos Domix"
            style={{
              background: 'linear-gradient(135deg, #0E2238 0%, #1F4766 100%)',
              color: '#FFFFFF',
              borderRadius: 22,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              marginBottom: 4,
            }}
          >
            <div>
              <div
                style={{ fontSize: 11, fontWeight: 700, color: '#B5CE9E', letterSpacing: '.04em' }}
              >
                PUNTOS DOMIX · VENCE EN 54 DÍAS
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>
                {puntos} pts · {copFormatter(valorarPuntosDomixWallet(puntos))}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,.82)', marginTop: 2 }}>
                Meta accesible desde {PUNTOS_DOMIX_MIN_CANJE} pts · Canje directo a Wallet
              </div>
            </div>
            <button
              type="button"
              onClick={openCanjeModal}
              style={{
                border: 0,
                borderRadius: 999,
                padding: '9px 14px',
                background: '#B5CE9E',
                color: '#0E2238',
                fontWeight: 800,
                fontSize: 12,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              Canjear
            </button>
          </div>
          {bono ? (
            <>
              <div role="status" className={styles.s24}>
                <div className={styles.s25}>
                  <img src={img_2016ced8} alt="Regalo" className={styles.s26} />
                </div>
                <div className={styles.s5}>
                  <div className={styles.s27}>$5.000 de regalo</div>
                  <div className={styles.s28}>Por tu pedido número 10</div>
                </div>
                <button type="button" onClick={ok} className={styles.s29}>
                  Gracias
                </button>
              </div>
            </>
          ) : null}
          <section className={styles.s30}>
            <RouterLink to="/avisos" className={styles.s31}>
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
                className={styles.s32}
              >
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
              </svg>
              <span className={styles.s33}>Avisos</span>
              <span className={styles.s34}></span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#9AA3AE' }}
              />
            </RouterLink>
            <RouterLink to="/pedir/tarjeta" className={styles.s31}>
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
                className={styles.s32}
              >
                <rect width="20" height="14" x="2" y="5" rx="2"></rect>
                <line x1="2" x2="22" y1="10" y2="10"></line>
              </svg>
              <span className={styles.s33}>Tarjetas</span>
              <span className={styles.s34}>1</span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#9AA3AE' }}
              />
            </RouterLink>
            <RouterLink to="/cuenta" className={styles.s31}>
              <MapPin
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#46556A' }}
              />
              <span className={styles.s33}>Mis direcciones</span>
              <span className={styles.s34}>3</span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#9AA3AE' }}
              />
            </RouterLink>
            <RouterLink to="/cuenta" className={styles.s31}>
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
                className={styles.s32}
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
              </svg>
              <span className={styles.s33}>Apariencia e idioma</span>
              <span className={styles.s34}></span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#9AA3AE' }}
              />
            </RouterLink>
            <a href={appUrl('operadores', '/registro')} className={styles.s35}>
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
                className={styles.s32}
              >
                <circle cx="18.5" cy="17.5" r="3.5"></circle>
                <circle cx="5.5" cy="17.5" r="3.5"></circle>
                <circle cx="15" cy="5" r="1"></circle>
                <path d="M12 17.5V14l-3-3 4-3 2 3h2"></path>
              </svg>
              <span className={styles.s33}>Trabaja con Domix</span>
              <span className={styles.s34}></span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#9AA3AE' }}
              />
            </a>
          </section>
        </main>
        <nav aria-label="Principal" className={styles.s36}>
          <RouterLink to="/" aria-label="Inicio" className={styles.s37}>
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
              className={styles.s8}
            >
              <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>
              <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/logistica" aria-label="Logística" className={styles.s37}>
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
              className={styles.s8}
            >
              <path d="M12 10.189V14"></path>
              <path d="M12 2v3"></path>
              <path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"></path>
              <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76"></path>
              <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/pedidos" aria-label="Actividad" className={styles.s37}>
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
              className={styles.s8}
            >
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"></path>
              <path d="M14 8H8"></path>
              <path d="M16 12H8"></path>
              <path d="M13 16H8"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cuenta" aria-current="page" className={styles.s38}>
            <User size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            Cuenta
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
