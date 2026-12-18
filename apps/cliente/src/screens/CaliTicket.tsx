import { caliCancelar } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ArrowLeft, ArrowRight, MapPin, Share2 } from 'lucide-react';
import { img_bc39efbf, img_c0dc9810 } from '@domix/assets';
import styles from './CaliTicket.module.css';

export function CaliTicket() {
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const [reminded, setReminded] = useState(false);

  const handleShare = async () => {
    const shareText =
      'Ticket Domix Cali CAL-7K2M9Q · Salida 2:00 p. m. Placa WXK 482 Muelle El Piñal.';
    if (navigator.share) {
      await navigator
        .share({ title: 'Mi pasaje Domix Cali', text: shareText })
        .catch(() => undefined);
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareText).catch(() => undefined);
    }
    toast('Ticket CAL-7K2M9Q listo para compartir.', 'success');
  };

  const handleCancel = () => {
    openModal({
      badge: 'Reserva CAL-7K2M9Q',
      title: '¿Cancelar reserva de puesto?',
      subtitle: 'Tu abono de $21.000 pasa a saldo Domix sin penalidad si cancelas hasta 1 h antes.',
      danger: true,
      confirmLabel: 'Sí, cancelar reserva',
      onConfirm: async () => {
        await caliCancelar('CAL-7K2M9Q', '3157924906').catch(() => undefined);
        toast('Reserva cancelada. $21.000 abonados a tu saldo Domix.', 'info');
        navigate('/cali');
      },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <RouterLink to="/cali" aria-label="Volver" className={styles.s3}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <button type="button" onClick={handleShare} className={styles.s4}>
            <Share2 size={17} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            Compartir
          </button>
        </div>
        <div className={styles.s5}>
          <h1 className={styles.s6}>
            Nos vemos
            <br />
            en el muelle
          </h1>
          <div role="img" aria-label="Van a Cali" className={styles.s7}>
            <img src={img_bc39efbf} alt="" className={styles.s8} />
          </div>
        </div>
        <article className={styles.s9}>
          <div className={styles.s10}>
            <div>
              <div className={styles.s11}>Hoy sale a las</div>
              <div className={styles.s12}>2:00 p. m.</div>
            </div>
            <div className={styles.s13}>
              <div className={styles.s14}>WXK 482</div>
              <div className={styles.s15}>BUENAVENTURA</div>
            </div>
          </div>
          <div className={styles.s16}>
            <div>
              <div className={styles.s17}>Buenaventura</div>
              <div className={styles.s18}>Muelle El Piñal</div>
            </div>
            <span className={styles.s19}>
              <ArrowRight
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
            </span>
            <div className={styles.s20}>
              <div className={styles.s17}>Cali</div>
              <div className={styles.s18}>Terminal</div>
            </div>
          </div>
          <div aria-hidden="true" className={styles.s21}>
            <div className={styles.s22}></div>
            <span className={styles.s23}></span>
            <span className={styles.s24}></span>
          </div>
          <div className={styles.s25}>
            <img src={img_c0dc9810} alt="Código QR del ticket" className={styles.s26} />
            <div className={styles.s27}>CAL-7K2M9Q</div>
          </div>
          <div className={styles.s28}>
            <div>
              <div className={styles.s29}>Puesto</div>
              <div className={styles.s30}>6</div>
            </div>
            <div>
              <div className={styles.s29}>Abonado</div>
              <div className={styles.s30}>$21.000</div>
            </div>
            <div>
              <div className={styles.s29}>Al subir</div>
              <div className={styles.s30}>$49.000</div>
            </div>
          </div>
        </article>
        <div className={styles.s31}>
          <button
            type="button"
            onClick={() => {
              setReminded(true);
              toast('Recordatorio activado: te avisaremos 30 min antes de salir.', 'success');
            }}
            className={styles.s32}
          >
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
              className={styles.s33}
            >
              <path d="M8 2v4"></path>
              <path d="M16 2v4"></path>
              <path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8"></path>
              <path d="M3 10h18"></path>
              <path d="M16 19h6"></path>
              <path d="M19 16v6"></path>
            </svg>
            {reminded ? 'Recordatorio activo ✓' : 'Recordarme'}
          </button>
          <RouterLink to="/cali" className={styles.s34}>
            <MapPin size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            Cómo llegar
          </RouterLink>
        </div>
        <button type="button" onClick={handleCancel} className={styles.s35}>
          Cancelar reserva
        </button>
      </div>
    </>
  );
}
