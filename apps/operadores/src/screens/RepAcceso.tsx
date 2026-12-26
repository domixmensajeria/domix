import { googleHabilitado, signInWithGoogleOAuth } from '@domix/api';
import { AccesoDividido } from '@domix/ui';
import { Link as RouterLink, useNavigate } from 'react-router';
import { domix_logo_blanco } from '@domix/assets';
import { useCourierSession } from '../lib/CourierSessionProvider';

const MOTIVOS: Record<string, string> = {
  usuario_no_existe: 'No encontramos ese usuario. ¿Ya te registraste?',
  clave_incorrecta: 'La clave no es correcta.',
  sin_clave: 'Aún no tienes clave. Toca «Olvidé mi clave» para crearla.',
  bloqueado: 'Tu cuenta está bloqueada temporalmente. Intenta en unos minutos.',
  inactivo: 'Tu cuenta aún no está activa. Escríbenos por WhatsApp.',
  sin_permiso: 'Esta cuenta es de clientes. Entra en domixmensajeria.com.',
  error_red: 'No pudimos conectar. Revisa tu internet e intenta de nuevo.',
};

export function RepAcceso() {
  const navigate = useNavigate();
  const { login, avisoGoogle } = useCourierSession();
  return (
    <AccesoDividido
      area="Repartidores, conductores y empresas"
      titular="Tu moto, tu carro, tu ingreso"
      imagen="/video/conductor.webp"
      video="/video/conductor.mp4"
      logo={domix_logo_blanco}
      aviso="Tienes un servicio nuevo"
      onEntrar={async (usuario, clave) => {
        const motivo = await login(usuario, clave);
        if (motivo) return MOTIVOS[motivo] ?? 'No pudimos iniciar sesión.';
        navigate('/home');
        return null;
      }}
      aviso2={avisoGoogle}
      consultarGoogle={googleHabilitado}
      onGoogle={() => void signInWithGoogleOAuth(`${window.location.origin}/`)}
      pie={
        <span>
          ¿Aún no tienes cuenta? <RouterLink to="/registro">Regístrate</RouterLink>
        </span>
      }
    />
  );
}
