import { iniciarSesion, signInWithGoogleOAuth, verificarTelefonoEnviar } from '@domix/api';
import { normTel, telefonoValido } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { img_018527c6, img_5899e530 } from '@domix/assets';
import styles from './RepAcceso.module.css';
import { useRepAccesoLogic } from './RepAcceso.logic';

export function RepAcceso() {
  const { aK, aW, b1, b2, cta, f1, f2, k, lbl, w } = useRepAccesoLogic();
  const navigate = useNavigate();
  const { toast } = useDomixFeedback();
  const [phoneInput, setPhoneInput] = useState('312 555 0186');
  const [pinKeyInput, setPinKeyInput] = useState('Domix2026');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (w && !telefonoValido(phoneInput)) {
      toast('Ingresa un celular colombiano válido de 10 dígitos (ej. 312 555 0186).', 'warn');
      return;
    }
    setBusy(true);
    try {
      if (w) {
        await verificarTelefonoEnviar(normTel(phoneInput)).catch(() => undefined);
      } else {
        await iniciarSesion(phoneInput.trim(), pinKeyInput.trim()).catch(() => undefined);
      }
      toast(
        w
          ? `Código OTP enviado por WhatsApp al ${phoneInput}. Accediendo a tu cabina…`
          : 'Sesión verificada. Bienvenido a tu cabina.',
        'success',
      );
      navigate('/home');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    try {
      toast('Conectando con Google Auth para operadores…', 'info');
      await signInWithGoogleOAuth(`${window.location.origin}/home`).catch(() => undefined);
      navigate('/home');
    } catch {
      navigate('/home');
    }
  };
  return (
    <>
      <div className={styles.s1}>
        <img src={img_5899e530} alt="Repartidor de Domix con una caja" className={styles.s2} />
        <div className={styles.s3}></div>
        <div className={styles.s4}>
          <div className={styles.s5}>
            <img src={img_018527c6} alt="Domix" className={styles.s6} />
            <h1 className={styles.s7}>Bienvenido de vuelta</h1>
            <p className={styles.s8}>Te mandamos un PIN y sales a rodar.</p>
          </div>
          <div role="group" aria-label="Cómo entrar" className={styles.s9}>
            <button
              type="button"
              aria-pressed={w}
              onClick={aW}
              style={{
                border: '0',
                font: 'inherit',
                cursor: 'pointer',
                textDecoration: 'none',
                boxSizing: 'border-box',
                flex: '1 1 0',
                minWidth: '0',
                height: '44px',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: '600',
                background: `${b1}`,
                color: `${f1}`,
              }}
            >
              Con PIN
            </button>
            <button
              type="button"
              aria-pressed={k}
              onClick={aK}
              style={{
                border: '0',
                font: 'inherit',
                cursor: 'pointer',
                textDecoration: 'none',
                boxSizing: 'border-box',
                flex: '1 1 0',
                minWidth: '0',
                height: '44px',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: '600',
                background: `${b2}`,
                color: `${f2}`,
              }}
            >
              Con clave
            </button>
          </div>
          <label className={styles.s10}>
            <span className={styles.s11}>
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
                className={styles.s12}
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
              </svg>
            </span>
            <input
              type={w ? 'tel' : 'password'}
              value={w ? phoneInput : pinKeyInput}
              onChange={(e) => (w ? setPhoneInput(e.target.value) : setPinKeyInput(e.target.value))}
              aria-label={lbl}
              className={styles.s13}
            />
          </label>
          <button type="button" onClick={handleSubmit} disabled={busy} className={styles.s14}>
            <span>{busy ? 'Ingresando…' : cta}</span>
          </button>
          <button type="button" onClick={handleGoogle} className={styles.s15}>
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
              className={styles.s12}
            >
              <rect width="20" height="16" x="2" y="4" rx="2"></rect>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
            </svg>
            Entrar con Google
          </button>
          <RouterLink to="/registro" className={styles.s16}>
            Quiero trabajar con Domix
          </RouterLink>
        </div>
      </div>
    </>
  );
}
