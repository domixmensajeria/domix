import { trackServiceRequest } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ScanLine, User } from 'lucide-react';
import { img_529ef9e5, img_59a1254a, img_bc39efbf, img_f56f6ab7 } from '@domix/assets';
import styles from './Logistica.module.css';

export function Logistica() {
  const [trackingCode, setTrackingCode] = useState('');
  const navigate = useNavigate();
  const { openModal, toast } = useDomixFeedback();

  const handleTrack = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      toast('Escribe tu código de guía o ticket (ej. DMX-4821 o CAL-7K2M9Q).', 'warn');
      return;
    }
    await trackServiceRequest(code).catch(() => undefined);
    if (code.startsWith('CAL')) {
      toast(`Ticket ${code} localizado. Mostrando detalles de abordaje.`, 'success');
      navigate('/cali/ticket');
    } else {
      toast(`Guía ${code} localizada: en ruta por Buenaventura.`, 'success');
      navigate(`/seguimiento/${encodeURIComponent(code)}`);
    }
  };

  const openScanModal = () => {
    openModal({
      badge: 'Rastreo rápido Domix',
      title: 'Ingresar o escanear guía',
      subtitle: 'Consulta entregas urbanas, encomiendas ENC o tickets Cali CAL.',
      fields: [
        {
          name: 'code',
          label: 'Código de guía / ticket',
          defaultValue: 'DMX-4821',
          required: true,
        },
      ],
      confirmLabel: 'Rastrear ahora',
      onConfirm: (v) => handleTrack(v.code ?? 'DMX-4821'),
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <img src={img_529ef9e5} alt="Buque de contenedores desde el aire" className={styles.s2} />
        <div className={styles.s3}></div>
        <div className={styles.s4}>
          <h1 className={styles.s5}>
            Logística
            <br />
            &amp; Carga
          </h1>
          <p className={styles.s6}>Del puerto a Cali y de tu tienda a toda la ciudad.</p>
        </div>
        <div className={styles.s7}>
          <label className={styles.s8}>
            <input
              aria-label="Rastrear"
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleTrack(trackingCode || 'DMX-4821');
                }
              }}
              placeholder="Rastrea tu guía o ticket"
              className={styles.s9}
            />
            <button
              type="button"
              onClick={() => (trackingCode.trim() ? handleTrack(trackingCode) : openScanModal())}
              aria-label="Escanear código"
              className={styles.s10}
            >
              <ScanLine
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
            </button>
          </label>
          <RouterLink to="/cali" className={styles.s11}>
            <div role="img" aria-label="Van rodando" className={styles.s12}>
              <img src={img_bc39efbf} alt="" className={styles.s13} />
            </div>
            <div className={styles.s14}>
              <div className={styles.s15}>Viaja a Cali</div>
              <div className={styles.s16}>Elige tu puesto</div>
            </div>
            <div className={styles.s17}>
              <div className={styles.s18}>por puesto</div>
              <div className={styles.s19}>$70.000</div>
            </div>
          </RouterLink>
          <RouterLink to="/cali/encomienda" className={styles.s11}>
            <div role="img" aria-label="Caja que se abre" className={styles.s20}>
              <img src={img_59a1254a} alt="" className={styles.s21} />
            </div>
            <div className={styles.s14}>
              <div className={styles.s15}>Envía a Cali</div>
              <div className={styles.s16}>Por medidas y peso</div>
            </div>
            <div className={styles.s17}>
              <div className={styles.s18}>desde</div>
              <div className={styles.s19}>$26.000</div>
            </div>
          </RouterLink>
          <RouterLink to="/masiva" className={styles.s11}>
            <img src={img_f56f6ab7} alt="" className={styles.s22} />
            <div className={styles.s14}>
              <div className={styles.s15}>Entrega masiva</div>
              <div className={styles.s16}>Para tu negocio</div>
            </div>
            <div className={styles.s17}>
              <div className={styles.s18}>por unidad</div>
              <div className={styles.s19}>$4.000</div>
            </div>
          </RouterLink>
        </div>
        <nav aria-label="Principal" className={styles.s23}>
          <RouterLink to="/" aria-label="Inicio" className={styles.s24}>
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
              className={styles.s25}
            >
              <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>
              <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/logistica" aria-current="page" className={styles.s26}>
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
              className={styles.s25}
            >
              <path d="M12 10.189V14"></path>
              <path d="M12 2v3"></path>
              <path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"></path>
              <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76"></path>
              <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path>
            </svg>
            Logística
          </RouterLink>
          <RouterLink to="/pedidos" aria-label="Actividad" className={styles.s24}>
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
              className={styles.s25}
            >
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"></path>
              <path d="M14 8H8"></path>
              <path d="M16 12H8"></path>
              <path d="M13 16H8"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cuenta" aria-label="Cuenta" className={styles.s24}>
            <User size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
