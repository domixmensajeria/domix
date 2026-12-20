import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MessageCircle, ShieldCheck } from 'lucide-react';
import { useClientSession } from './ClientSessionProvider';
import { useGoogleDisponible } from './useGoogleDisponible';
import styles from './VerificarCuenta.module.css';

/**
 * Invitación a verificar la cuenta DESPUÉS de pedir. Al confirmar el celular, el servidor
 * activa los pedidos en espera y el historial queda unido a ese número.
 */
export function VerificarCuenta({ volver }: { volver: string }) {
  const session = useClientSession();
  const navigate = useNavigate();
  const { toast } = useDomixFeedback();
  const [enviando, setEnviando] = useState(false);
  const hayGoogle = useGoogleDisponible();
  const telefono = localStorage.getItem('domix_cliente_phone') ?? '';

  if (session.verified || !telefono) return null;

  const porWhatsApp = async () => {
    setEnviando(true);
    const estado = await session.sendOtp(telefono);
    setEnviando(false);
    if (estado === 'error') {
      toast('No pudimos enviar el código. Intenta de nuevo en un momento.', 'warn');
      return;
    }
    if (estado === 'omitido') {
      session.acceptPhoneWithoutOtp(telefono);
      toast('Listo, tu historial quedó con este número.', 'success');
      return;
    }
    sessionStorage.setItem('domix_cliente_phone', telefono);
    sessionStorage.setItem('domix_volver', volver);
    navigate('/verificar');
  };

  return (
    <section className={styles.tarjeta}>
      <ShieldCheck size={26} />
      <h2>Verifica tu cuenta</h2>
      <p>
        Confirma el +57 {telefono} para guardar este pedido en tu historial. Si tu pedido dice «Por
        verificar», sale apenas lo confirmes (tienes 30 minutos).
      </p>
      <button type="button" disabled={enviando} onClick={() => void porWhatsApp()}>
        <MessageCircle size={18} />
        {enviando ? 'Enviando…' : 'Recibir código en mi celular'}
      </button>
      {hayGoogle ? (
        <button
          type="button"
          className={styles.google}
          onClick={() =>
            void session
              .signInWithGoogle(`${window.location.origin}${volver}`)
              .catch(() => toast('No pudimos abrir Google. Usa el código por WhatsApp.', 'warn'))
          }
        >
          Continuar con Google
        </button>
      ) : null}
    </section>
  );
}
