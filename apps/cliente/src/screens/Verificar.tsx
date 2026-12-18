import { useDomixFeedback } from '@domix/ui';
import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ArrowLeft, Check, CheckCheck } from 'lucide-react';
import { img_25ed5b68 } from '@domix/assets';
import styles from './Verificar.module.css';
import { useVerificarLogic } from './Verificar.logic';

const OTP_CLASSES = (s: Record<string, string>) => [s.s18, s.s19, s.s20, s.s22, s.s23, s.s24];

export function Verificar() {
  const { aG, aW, bG, bW, g, sub, tit, w } = useVerificarLogic();
  const navigate = useNavigate();
  const { toast } = useDomixFeedback();
  const [digits, setDigits] = useState(['4', '8', '2', '9', '1', '3']);
  const [secondsLeft, setSecondsLeft] = useState(24);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const boxClasses = OTP_CLASSES(styles);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const handleDigitChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (clean.length > 1) {
      const next = [...digits];
      clean
        .slice(0, 6)
        .split('')
        .forEach((ch, offset) => {
          if (idx + offset < 6) next[idx + offset] = ch;
        });
      setDigits(next);
      const focusIdx = Math.min(5, idx + clean.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }
    const next = [...digits];
    next[idx] = clean.slice(-1);
    setDigits(next);
    if (clean && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleEnter = () => {
    if (w && digits.some((d) => !d)) {
      toast('Completa los 6 dígitos del PIN enviado a tu WhatsApp.', 'warn');
      return;
    }
    toast('Acceso verificado correctamente. Bienvenida, Yuli.', 'success');
    navigate('/permiso');
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <RouterLink to="/acceso" aria-label="Volver" className={styles.s3}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </div>
        <div className={styles.s4}>
          <div>
            <h1 className={styles.s5}>{tit}</h1>
            <p className={styles.s6}>{sub}</p>
          </div>
          <div role="group" aria-label="Cómo verificar" className={styles.s7}>
            <button
              type="button"
              onClick={aW}
              aria-pressed={w}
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
                color: '#0E2238',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                background: `${bW}`,
              }}
            >
              <svg
                aria-hidden="true"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s8}
              >
                <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
              </svg>
              WhatsApp
            </button>
            <button
              type="button"
              onClick={aG}
              aria-pressed={g}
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
                color: '#0E2238',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                background: `${bG}`,
              }}
            >
              <svg
                aria-hidden="true"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s8}
              >
                <rect width="20" height="16" x="2" y="4" rx="2"></rect>
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
              </svg>
              Google
            </button>
          </div>
          {w ? (
            <>
              <div className={styles.s9}>
                <div className={styles.s10}>
                  <div className={styles.s11}>
                    <img src={img_25ed5b68} alt="" className={styles.s12} />
                  </div>
                  <div className={styles.s13}>
                    <div className={styles.s14}>
                      {'Hola, Yuli. Tu PIN de Domix es '}
                      <b className={styles.s15}>482&nbsp;913</b>. Te sirve por 10 minutos.
                    </div>
                    <div className={styles.s16}>
                      {'12:48 '}
                      <CheckCheck
                        size={15}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0', color: '#6E8F52' }}
                      />
                    </div>
                  </div>
                </div>
                <div className={styles.s17}>
                  {[0, 1, 2].map((idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      aria-label={`Dígito ${idx + 1}`}
                      inputMode="numeric"
                      maxLength={1}
                      value={digits[idx]}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
                          inputRefs.current[idx - 1]?.focus();
                        }
                      }}
                      className={boxClasses[idx]}
                    />
                  ))}
                  <span className={styles.s21}></span>
                  {[3, 4, 5].map((idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      aria-label={`Dígito ${idx + 1}`}
                      inputMode="numeric"
                      maxLength={1}
                      value={digits[idx]}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
                          inputRefs.current[idx - 1]?.focus();
                        }
                      }}
                      className={boxClasses[idx]}
                    />
                  ))}
                </div>
                <div className={styles.s25}>
                  <span className={styles.s26}>
                    <Check
                      size={17}
                      strokeWidth={1.7}
                      aria-hidden="true"
                      style={{ flexShrink: '0' }}
                    />
                    {digits.every(Boolean) ? 'PIN listo' : 'Ingresa los 6 dígitos'}
                  </span>
                  <button
                    type="button"
                    disabled={secondsLeft > 0}
                    onClick={() => {
                      setSecondsLeft(30);
                      toast('Nuevo PIN enviado por WhatsApp.', 'success');
                    }}
                    className={styles.s27}
                  >
                    {secondsLeft > 0
                      ? `Reenviar en 0:${String(secondsLeft).padStart(2, '0')}`
                      : 'Reenviar PIN'}
                  </button>
                </div>
              </div>
            </>
          ) : null}
          {g ? (
            <>
              <div className={styles.s28}>
                <div className={styles.s29}>
                  <span className={styles.s30}>YR</span>
                  <div className={styles.s31}>
                    <div className={styles.s32}>Yuli Riascos</div>
                    <div className={styles.s33}>yuli.riascos@gmail.com</div>
                  </div>
                  <svg
                    aria-hidden="true"
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={styles.s34}
                  >
                    <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"></path>
                    <path d="m9 12 2 2 4-4"></path>
                  </svg>
                </div>
                <div className={styles.s35}>
                  Usamos tu nombre y correo para los recibos. Nunca publicamos nada.
                </div>
              </div>
            </>
          ) : null}
        </div>
        <div className={styles.s36}>
          <button
            type="button"
            onClick={handleEnter}
            className={styles.s37}
            style={{ width: '100%', border: 0, font: 'inherit', cursor: 'pointer' }}
          >
            <span>Entrar</span>
          </button>
        </div>
      </div>
    </>
  );
}
