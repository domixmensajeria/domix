import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft, Share2 } from 'lucide-react';
import { img_1b611469, img_5899e530, img_77f2e2c3, img_8bb835da } from '@domix/assets';
import styles from './Seguimiento.module.css';

export function Seguimiento() {
  const { openModal, toast } = useDomixFeedback();

  const handleShare = async () => {
    const shareText = 'Sigue mi entrega Domix en vivo: Jhon Mosquera llega en 8 min.';
    if (navigator.share) {
      await navigator
        .share({ title: 'Seguimiento Domix', text: shareText, url: window.location.href })
        .catch(() => undefined);
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href).catch(() => undefined);
    }
    toast('Enlace del recorrido en vivo copiado.', 'success');
  };

  const handleCallDriver = () => {
    openModal({
      badge: 'Repartidor asignado',
      title: 'Llamar a Jhon Mosquera',
      subtitle: 'Moto RTK 42F · Calificación 4,9',
      summaryRows: [
        { label: 'Conductor', value: 'Jhon Mosquera' },
        { label: 'Teléfono directo', value: '312 555 0186' },
      ],
      confirmLabel: 'Marcar por teléfono',
      onConfirm: () => {
        window.location.href = 'tel:+573125550186';
      },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <img src={img_8bb835da} alt="Vista 3D real de Buenaventura" className={styles.s3} />
          <svg
            aria-hidden="true"
            viewBox="0 0 390 560"
            width="398"
            height="571"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={styles.s4}
          >
            <path
              d="M-10.4 1754.5L127.2 1023.2L145.5 875.5L168 725.6L190.5 625.4L197.3 564.7L205.8 500.5L212.3 458.9L218.1 394.7L225.3 302.1L227.9 279.5L232.3 267.4L231.2 265L226.9 255.5L221.1 237L215.6 221.7L209.9 212L206.1 207.4L194.9 195.2L184.6 177L181.5 172.6L174.2 164.8L170.9 158L165.8 151.6L165.8 147.8L169.4 130.1L171.1 126.7L175.7 122.6L179 119.4L181 118.1L183.8 117.3L193.3 116.2L229.1 114.6L242.6 114.1"
              stroke="#FFFFFF"
              strokeWidth="10.784313725490195"
              opacity=".95"
            ></path>
            <path
              d="M233.4 358.3L225.3 302.1L227.9 279.5L232.3 267.4L231.2 265L226.9 255.5L221.1 237L215.6 221.7L209.9 212L206.1 207.4L194.9 195.2L184.6 177L181.5 172.6L174.2 164.8L170.9 158L165.8 151.6L165.8 147.8L169.4 130.1L171.1 126.7L175.7 122.6L179 119.4L181 118.1L183.8 117.3L193.3 116.2L229.1 114.6L242.6 114.1"
              stroke="#9AA7B5"
              strokeWidth="6.862745098039215"
              strokeDasharray="0.9803921568627451 13.039215686274508"
            ></path>
            <path
              d="M-10.4 1754.5L127.2 1023.2L145.5 875.5L168 725.6L190.5 625.4L197.3 564.7L205.8 500.5L212.3 458.9L233.4 358.3"
              stroke="#6E8F52"
              strokeWidth="6.862745098039215"
            ></path>
          </svg>
          <span className={styles.s5}>Zona Pesquera</span>
          <div className={styles.s6}>
            <span className={styles.s7}></span>
            <span className={styles.s8}>
              <img src={img_77f2e2c3} alt="Repartidor" className={styles.s9} />
            </span>
          </div>
          <div className={styles.s10}>
            <div className={styles.s11}>
              <img src={img_1b611469} alt="Tu casa" className={styles.s12} />
            </div>
          </div>
          <span className={styles.s13}>© OpenStreetMap</span>
        </div>
        <div className={styles.s14}>
          <RouterLink to="/" aria-label="Volver" className={styles.s15}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <span className={styles.s16}>
            <span className={styles.s17}></span>En vivo
          </span>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Compartir recorrido"
            className={styles.s18}
          >
            <Share2 size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </button>
        </div>
        <span className={styles.s19}>© OpenStreetMap</span>
        <div className={styles.s20}>
          <span className={styles.s21}></span>
          <div className={styles.s22}>
            <div>
              <h1 className={styles.s23}>Llega en 8 min</h1>
              <div className={styles.s24}>Va cruzando el puente El Piñal</div>
            </div>
            <span className={styles.s25}>12:56</span>
          </div>
          <div role="img" aria-label="Paso 4 de 5" className={styles.s26}>
            <span className={styles.s27}></span>
            <span className={styles.s28}></span>
            <span className={styles.s27}></span>
            <span className={styles.s28}></span>
            <span className={styles.s27}></span>
            <span className={styles.s28}></span>
            <span className={styles.s29}></span>
            <span className={styles.s30}></span>
            <span className={styles.s31}></span>
          </div>
          <div className={styles.s32}>
            <span className={styles.s33}>
              <img src={img_5899e530} alt="" className={styles.s34} />
            </span>
            <div className={styles.s35}>
              <div className={styles.s36}>Jhon Mosquera</div>
              <div className={styles.s37}>
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s38}
                >
                  <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"></path>
                </svg>
                4,9, moto RTK 42F
              </div>
            </div>
            <RouterLink
              to="/seguimiento/:code/chat"
              aria-label="Escribir a Jhon"
              className={styles.s39}
            >
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s40}
              >
                <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
              </svg>
              <span className={styles.s41}></span>
            </RouterLink>
            <button
              type="button"
              onClick={handleCallDriver}
              aria-label="Llamar a Jhon"
              className={styles.s42}
            >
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
                className={styles.s40}
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
              </svg>
            </button>
          </div>
          <RouterLink to="/seguimiento/:code/entregado" className={styles.s43}>
            <div className={styles.s35}>
              <div className={styles.s44}>Tu PIN</div>
              <div className={styles.s45}>También en tu WhatsApp</div>
            </div>
            <div className={styles.s46}>
              <span className={styles.s47}>7</span>
              <span className={styles.s47}>2</span>
              <span className={styles.s47}>9</span>
              <span className={styles.s47}>1</span>
            </div>
          </RouterLink>
        </div>
      </div>
    </>
  );
}
