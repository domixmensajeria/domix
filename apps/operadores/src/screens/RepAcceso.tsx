import { signInWithGoogleOAuth } from '@domix/api';
import { AccesoDividido } from '@domix/ui';
import { Link as RouterLink, useNavigate } from 'react-router';
import { domix_logo_blanco } from '@domix/assets';
import { useCourierSession } from '../lib/CourierSessionProvider';

const MOTIVOS: Record<string, string> = {
  credenciales: 'Celular o clave incorrectos.',
  bloqueado: 'Tu cuenta está bloqueada temporalmente. Intenta en unos minutos.',
  inactivo: 'Tu cuenta aún no está activa. Escríbenos por WhatsApp.',
  sin_permiso: 'Esta cuenta no es de repartidor o conductor.',
  error_red: 'No pudimos conectar. Revisa tu internet e intenta de nuevo.',
};

export function RepAcceso() {
  const navigate = useNavigate();
  const { login } = useCourierSession();
  return (
    <AccesoDividido
      area="Repartidores y conductores"
      titular="Tu moto, tu carro, tu ingreso"
      imagen="/acceso.webp"
      logo={domix_logo_blanco}
      aviso="Tienes un servicio nuevo"
      onEntrar={async (usuario, clave) => {
        const motivo = await login(usuario, clave);
        if (motivo) return MOTIVOS[motivo] ?? 'No pudimos iniciar sesión.';
        navigate('/home');
        return null;
      }}
      googleActivo
      onGoogle={() => void signInWithGoogleOAuth(`${window.location.origin}/home`)}
      pie={
        <span>
          ¿Aún no tienes cuenta? <RouterLink to="/registro">Regístrate</RouterLink>
        </span>
      }
    />
  );
}
