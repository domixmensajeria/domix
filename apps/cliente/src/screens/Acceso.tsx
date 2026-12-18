import { signInWithGoogleOAuth, verificarTelefonoEnviar } from '@domix/api';
import { normTel, telefonoValido } from '@domix/core';
import { trackDomixEvent, useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ArrowLeft, Check } from 'lucide-react';
import { img_25ed5b68 } from '@domix/assets';
import styles from './Acceso.module.css';

export function Acceso() {
  const navigate = useNavigate();
  const { toast } = useDomixFeedback();
  const [phone, setPhone] = useState('315 555 0149');
  const valid = telefonoValido(phone);

  const [sending, setSending] = useState(false);

  const sendPin = async (channel: 'WhatsApp' | 'SMS') => {
    if (!valid) {
      toast('Ingresa un celular colombiano válido de 10 dígitos (inicia en 3).', 'warn');
      return;
    }
    setSending(true);
    try {
      const clean = normTel(phone);
      sessionStorage.setItem('domix_cliente_phone', clean);
      trackDomixEvent({ eventName: 'CompleteRegistration', metadata: { channel } });
      await verificarTelefonoEnviar(clean).catch(() => undefined);
      toast(`Código OTP enviado por ${channel} al +57 ${phone}.`, 'success');
      navigate('/verificar');
    } finally {
      setSending(false);
    }
  };

  const handleGoogle = async () => {
    trackDomixEvent({ eventName: 'CompleteRegistration', metadata: { channel: 'Google' } });
    toast('Abriendo Google Auth para clientes Domix…', 'info');
    await signInWithGoogleOAuth(`${window.location.origin}/permiso`).catch(() => undefined);
    navigate('/');
  };

  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <RouterLink to="/bienvenida" aria-label="Volver" className={styles.s3}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </div>
        <div className={styles.s4}>
          <div className={styles.s5}>
            <img src={img_25ed5b68} alt="Mensaje con tu PIN" className={styles.s6} />
          </div>
        </div>
        <div className={styles.s7}>
          <h1 className={styles.s8}>Hola de nuevo</h1>
          <p className={styles.s9}>
            Entra con Google o recibe tu código por WhatsApp / SMS en Buenaventura y Cali.
          </p>
          <label className={styles.s10}>
            <span className={styles.s11}>+57</span>
            <span className={styles.s12}></span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              aria-label="Tu celular"
              className={styles.s13}
            />
            {valid ? (
              <Check
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#6E8F52' }}
              />
            ) : null}
          </label>
        </div>
        <div className={styles.s14}>
          <button
            type="button"
            disabled={sending}
            onClick={() => void sendPin('WhatsApp')}
            className={styles.s15}
            style={{ width: '100%', border: 0, font: 'inherit', cursor: 'pointer' }}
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
              className={styles.s16}
            >
              <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
            </svg>
            <span>Recibir PIN por WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={handleGoogle}
            className={styles.s17}
            style={{ width: '100%', border: 0, font: 'inherit', cursor: 'pointer' }}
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
              className={styles.s16}
            >
              <rect width="20" height="16" x="2" y="4" rx="2"></rect>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
            </svg>
            Continuar con Google
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => void sendPin('SMS')}
            className={styles.s18}
            style={{ border: 0, font: 'inherit', cursor: 'pointer', background: 'transparent' }}
          >
            Recibir código por SMS
          </button>
        </div>
      </div>
    </>
  );
}
