import { chatEnviar } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { Volume2 } from 'lucide-react';
import { img_6e599576, img_77f2e2c3 } from '@domix/assets';
import styles from './RepEntrega.module.css';

export function RepEntrega() {
  const { openModal, toast } = useDomixFeedback();

  const handleVoiceGuide = () => {
    const text = 'En 180 metros gira a la derecha hacia Zona Pesquera. Entrega a Yuli Riascos.';
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'es-CO';
      window.speechSynthesis.speak(utter);
    }
    toast('Guía por voz: en 180 m, derecha hacia Zona Pesquera.', 'info');
  };

  const handleWriteClient = () => {
    openModal({
      badge: 'Chat rápido con cliente',
      title: 'Mensaje para Yuli Riascos',
      subtitle: 'Servicio en curso hacia Zona Pesquera.',
      fields: [
        {
          name: 'message',
          label: 'Mensaje',
          type: 'textarea',
          defaultValue: 'Hola Yuli, estoy a 3 minutos de llegar a la casa azul.',
          required: true,
        },
      ],
      confirmLabel: 'Enviar',
      onConfirm: async (v) => {
        await chatEnviar({ codigo: 'DMX-4821', mensaje: v.message ?? '' }).catch(() => undefined);
        toast('Mensaje enviado a Yuli Riascos.', 'success');
      },
    });
  };

  const handleCallClient = () => {
    openModal({
      badge: 'Llamada directa',
      title: 'Llamar a Yuli Riascos',
      subtitle: 'Usa tu celular para avisar en portería o timbre.',
      summaryRows: [
        { label: 'Cliente', value: 'Yuli Riascos' },
        { label: 'Teléfono', value: '315 792 4906' },
      ],
      confirmLabel: 'Marcar ahora',
      onConfirm: () => {
        window.location.href = 'tel:+573157924906';
      },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <img src={img_6e599576} alt="Vista 3D real de Buenaventura" className={styles.s3} />
          <svg
            aria-hidden="true"
            viewBox="0 0 390 480"
            width="468"
            height="576"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={styles.s4}
          >
            <path
              d="M-42.7 1238.9L41.2 951.7L86.2 804.1L135.9 616.7L189 409.4L201 367.5L211.4 346.4L210.6 342L207.6 325.4L205.7 294.3L203.1 269.9L198.7 254.7L195.2 247.6L184.7 229.2L177.7 203.2L175.3 197L169 186.2L167.2 177.2L163.2 168.8L164.5 163.9L174.4 142.4L177.5 138.4L184 133.7L188.8 130.1L191.6 128.7L195 127.8L206.4 127L248.6 126.8L264.6 126.8"
              stroke="#0D1D2F"
              strokeWidth="10"
              opacity=".95"
            ></path>
            <path
              d="M195.2 247.6L184.7 229.2L177.7 203.2L175.3 197L169 186.2L167.2 177.2L163.2 168.8L164.5 163.9L174.4 142.4L177.5 138.4L184 133.7L188.8 130.1L191.6 128.7L195 127.8L206.4 127L248.6 126.8L264.6 126.8"
              stroke="#5C7188"
              strokeWidth="6.666666666666667"
              strokeDasharray="0.8333333333333334 12.666666666666666"
            ></path>
            <path
              d="M-42.7 1238.9L41.2 951.7L86.2 804.1L135.9 616.7L189 409.4L201 367.5L211.4 346.4L210.6 342L207.6 325.4L205.7 294.3L203.1 269.9L198.7 254.7L195.2 247.6"
              stroke="#B5CE9E"
              strokeWidth="6.666666666666667"
            ></path>
          </svg>
          <div className={styles.s5}>
            <span className={styles.s6}></span>
            <span className={styles.s7}>
              <img src={img_77f2e2c3} alt="Tu moto" className={styles.s8} />
            </span>
          </div>
          <div className={styles.s9}>
            <span className={styles.s10}>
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
                className={styles.s11}
              >
                <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>
                <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              </svg>
            </span>
          </div>
          <span className={styles.s12}>© OpenStreetMap</span>
        </div>
        <div className={styles.s13}>
          <span className={styles.s14}>
            <svg
              aria-hidden="true"
              width="25"
              height="25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.s11}
            >
              <polyline points="15 14 20 9 15 4"></polyline>
              <path d="M4 20v-7a4 4 0 0 1 4-4h12"></path>
            </svg>
          </span>
          <div className={styles.s15}>
            <div className={styles.s16}>En 180 m, derecha</div>
            <div className={styles.s17}>hacia Zona Pesquera</div>
          </div>
          <button
            type="button"
            onClick={handleVoiceGuide}
            aria-label="Voz de la guía"
            className={styles.s18}
          >
            <Volume2 size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </button>
        </div>
        <span className={styles.s19}>© OpenStreetMap</span>
        <div className={styles.s20}>
          <div className={styles.s21}>
            <div>
              <div className={styles.s22}>En camino</div>
              <h1 className={styles.s23}>Zona Pesquera</h1>
              <div className={styles.s24}>Casa azul, al lado de la bodega</div>
            </div>
            <div className={styles.s25}>
              <div className={styles.s26}>0,9 km</div>
              <div className={styles.s17}>4 min</div>
            </div>
          </div>
          <div className={styles.s27}>
            <span className={styles.s28}>YR</span>
            <div className={styles.s15}>
              <div className={styles.s29}>Yuli Riascos</div>
              <div className={styles.s30}>El timbre no sirve, llámala</div>
            </div>
            <button
              type="button"
              onClick={handleWriteClient}
              aria-label="Escribir"
              className={styles.s31}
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
                className={styles.s11}
              >
                <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
              </svg>
            </button>
            <button
              type="button"
              onClick={handleCallClient}
              aria-label="Llamar"
              className={styles.s31}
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
                className={styles.s11}
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
              </svg>
            </button>
          </div>
          <div className={styles.s32}>
            <RouterLink to="/home/pin" className={styles.s33}>
              <span>Llegué, pedir el PIN</span>
            </RouterLink>
            <a
              href="https://www.google.com/maps/dir/?api=1&destination=Buenaventura+Zona+Pesquera"
              target="_blank"
              rel="noreferrer"
              className={styles.s34}
            >
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s11}
              >
                <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
              </svg>
              Abrir en otro navegador
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
