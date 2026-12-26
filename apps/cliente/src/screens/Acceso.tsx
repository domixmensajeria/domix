import { domix_logo_blanco } from '@domix/assets';
import { normTel, telefonoValido } from '@domix/core';
import { CampoCelular, trackDomixEvent } from '@domix/ui';
import { estilosAcceso as s, LogoGoogle, MarcoAcceso } from '@domix/ui/acceso';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useClientSession } from '../lib/ClientSessionProvider';
import { useGoogleDisponible } from '../lib/useGoogleDisponible';
import { useSmsDisponible } from '../lib/useSmsDisponible';
import { Ajustes } from '../lib/Ajustes';
import { useTema } from '../lib/tema';
import { useAutorizo } from '../legal/useAutorizo';

/** Ingreso del cliente: Google o código al celular. */
export function Acceso() {
  const tema = useTema();
  const autorizo = useAutorizo('acceso');
  const navigate = useNavigate();
  const session = useClientSession();
  const hayGoogle = useGoogleDisponible();
  const haySms = useSmsDisponible();
  const [celular, setCelular] = useState(() => localStorage.getItem('domix_cliente_phone') ?? '');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pedirCodigo = async (canal?: 'sms') => {
    if (!telefonoValido(celular)) {
      setError('Revisa el número. Si no es de Colombia, elige tu país.');
      return;
    }
    const falta = autorizo.revisar();
    if (falta) return setError(falta);
    setError(null);
    setEnviando(true);
    const limpio = normTel(celular);
    autorizo.guardar({ telefono: limpio });
    sessionStorage.setItem('domix_cliente_phone', limpio);
    trackDomixEvent({
      eventName: 'CompleteRegistration',
      metadata: { channel: canal === 'sms' ? 'SMS' : 'WhatsApp' },
    });
    const estado = await session.sendOtp(limpio, canal).catch(() => 'error' as const);
    setEnviando(false);
    if (estado === 'error') {
      setError('No pudimos enviar el código. Revisa el número e intenta de nuevo.');
      return;
    }
    if (estado === 'omitido') {
      session.acceptPhoneWithoutOtp(limpio);
      navigate('/permiso');
      return;
    }
    navigate('/verificar', { state: { canal } });
  };

  const conGoogle = () => {
    const falta = autorizo.revisar();
    if (falta) return setError(falta);
    trackDomixEvent({ eventName: 'CompleteRegistration', metadata: { channel: 'Google' } });
    session
      .signInWithGoogle(`${window.location.origin}/permiso`)
      .catch(() => setError('No pudimos abrir Google. Usa tu PIN por WhatsApp.'));
  };

  return (
    <MarcoAcceso
      titular="Tu pedido, siempre a la vista"
      imagen="/intro/entrega-puerta.webp"
      logo={domix_logo_blanco}
      aviso="Tu código de acceso ya salió"
      claro={tema === 'claro'}
      ajustes={<Ajustes />}
    >
      {(claro) => (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void pedirCodigo();
          }}
        >
          <Link to="/" className={s.volver}>
            <ArrowLeft size={18} aria-hidden="true" /> Volver al inicio
          </Link>
          <h1>Entra a Domix</h1>
          <p className={s.sub}>
            {hayGoogle
              ? 'Con Google o con tu PIN por WhatsApp.'
              : 'Te enviamos un PIN por WhatsApp.'}
          </p>
          {hayGoogle ? (
            <>
              <button type="button" className={s.google} onClick={conGoogle}>
                <LogoGoogle />
                Continuar con Google
              </button>
              <div className={s.separador}>o con tu celular (WhatsApp)</div>
            </>
          ) : null}
          <CampoCelular oscuro={!claro} etiqueta="Celular" value={celular} onChange={setCelular} />
          {autorizo.nodo}
          {error ? (
            <p role="alert" className={s.error}>
              {error}
            </p>
          ) : null}
          <button type="submit" className={s.entrar} disabled={enviando}>
            <MessageCircle size={20} aria-hidden="true" />
            {enviando ? 'Enviando…' : 'Recibir PIN por WhatsApp'}
          </button>
          {haySms ? (
            <div className={s.alternos}>
              <button type="button" disabled={enviando} onClick={() => void pedirCodigo('sms')}>
                Última opción: recibir por SMS
              </button>
            </div>
          ) : null}
        </form>
      )}
    </MarcoAcceso>
  );
}
