import { domix_logo_blanco } from '@domix/assets';
import { trackDomixEvent } from '@domix/ui';
import { estilosAcceso as s, MarcoAcceso } from '@domix/ui/acceso';
import { ArrowLeft, MessageCircle, MessageSquareText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useClientSession } from '../lib/ClientSessionProvider';
import { useSmsDisponible } from '../lib/useSmsDisponible';
import { Ajustes } from '../lib/Ajustes';
import { useTema } from '../lib/tema';

/** Código de seis dígitos: se confirma solo al completarlo. */
export function Verificar() {
  const tema = useTema();
  const navigate = useNavigate();
  const session = useClientSession();
  const haySms = useSmsDisponible();
  const estado = useLocation().state as { canal?: 'sms' } | null;
  const [canal, setCanal] = useState(estado?.canal);
  const [codigo, setCodigo] = useState('');
  const [faltan, setFaltan] = useState(45);
  const [verificando, setVerificando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [telefono] = useState(() => sessionStorage.getItem('domix_cliente_phone') ?? '');

  useEffect(() => {
    const t = window.setInterval(() => setFaltan((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(t);
  }, []);

  if (!telefono) return <Navigate to="/acceso" replace />;

  const confirmar = async (c: string) => {
    if (verificando) return;
    if (c.length < 6) {
      setError('Escribe los 6 dígitos.');
      return;
    }
    setVerificando(true);
    setError(null);
    const ok = await session.confirmOtp(telefono, c).catch(() => false);
    setVerificando(false);
    if (!ok) {
      setCodigo('');
      setError('El código no es correcto o ya venció. Intenta de nuevo o pide otro.');
      return;
    }
    trackDomixEvent({
      eventName: 'CompleteRegistration',
      // Aquí también entra quien ya tenía cuenta: para Google es un ingreso, no un registro.
      ga4: 'login',
      metadata: { tipo: 'cliente', method: canal === 'sms' ? 'SMS' : 'WhatsApp' },
    });
    const volver = sessionStorage.getItem('domix_volver');
    sessionStorage.removeItem('domix_volver');
    navigate(volver ?? '/permiso', { replace: true });
  };

  const reenviar = async (por?: 'sms') => {
    setCodigo('');
    setError(null);
    setFaltan(45);
    const r = await session.sendOtp(telefono, por).catch(() => 'error' as const);
    if (r === 'error') {
      setFaltan(0);
      setError('No pudimos enviar el código. Intenta de nuevo.');
    } else setCanal(por);
  };

  const local =
    telefono.length > 10
      ? `+${telefono.replace('+', '')}`
      : `+57 ${telefono.slice(0, 3)} ${telefono.slice(3, 6)} ${telefono.slice(6)}`;

  return (
    <MarcoAcceso
      titular="Tu pedido, siempre a la vista"
      imagen="/intro/entrega-puerta.webp"
      logo={domix_logo_blanco}
      aviso="Tu código de acceso ya salió"
      claro={tema === 'claro'}
      ajustes={<Ajustes />}
    >
      {() => (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void confirmar(codigo);
          }}
        >
          <Link to="/acceso" className={s.volver}>
            <ArrowLeft size={18} aria-hidden="true" /> Cambiar número
          </Link>
          <span className={s.sello}>
            {canal === 'sms' ? (
              <MessageSquareText size={26} aria-hidden="true" />
            ) : (
              <MessageCircle size={26} aria-hidden="true" />
            )}
          </span>
          <h1>{canal === 'sms' ? 'Revisa tus mensajes' : 'Revisa tu WhatsApp'}</h1>
          <p className={s.sub}>
            Enviamos un código de 6 dígitos a <b>{local}</b>
          </p>
          <div className={s.codigo}>
            <input
              aria-label="Código de 6 dígitos"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              value={codigo}
              onChange={(e) => {
                const c = e.target.value.replace(/\D/g, '').slice(0, 6);
                setCodigo(c);
                setError(null);
                if (c.length === 6) void confirmar(c);
              }}
            />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                aria-hidden="true"
                data-lleno={i < codigo.length}
                data-aqui={i === Math.min(codigo.length, 5)}
              >
                {codigo[i] ?? ''}
              </span>
            ))}
          </div>
          {error ? (
            <p role="alert" className={s.error}>
              {error}
            </p>
          ) : null}
          <div className={s.reenvio}>
            {faltan > 0 ? `Reenviar en 0:${String(faltan).padStart(2, '0')}` : '¿No llegó?'}
            <button type="button" disabled={faltan > 0} onClick={() => void reenviar(canal)}>
              Reenviar
            </button>
          </div>
          <button type="submit" className={s.entrar} disabled={verificando}>
            {verificando ? 'Verificando…' : 'Entrar'}
          </button>
          {haySms && canal !== 'sms' ? (
            <div className={s.alternos}>
              <button type="button" onClick={() => void reenviar('sms')}>
                Recibirlo por SMS
              </button>
            </div>
          ) : null}
        </form>
      )}
    </MarcoAcceso>
  );
}
