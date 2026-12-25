import { googleHabilitado, signInWithGoogleOAuth } from '@domix/api';
import { domix_logo_blanco } from '@domix/assets';
import { AccesoDividido } from '@domix/ui/acceso';
import { usePanelAuth } from './PanelAuthProvider';

const MOTIVOS: Record<string, string> = {
  usuario_no_existe: 'No encontramos ese usuario.',
  clave_incorrecta: 'La clave no es correcta.',
  inactivo: 'Tu usuario está desactivado. Habla con un administrador.',
  sin_clave: 'Tu usuario aún no tiene clave asignada.',
  bloqueado: 'Demasiados intentos. Espera 15 minutos e intenta de nuevo.',
  sin_permiso_panel: 'Esta cuenta no tiene acceso al panel de operaciones.',
  error_red: 'No pudimos conectar. Revisa tu internet e intenta de nuevo.',
};

/** Pantalla de entrada al panel: nada del panel se renderiza sin una sesión de personal. */
export function PanelLogin() {
  const { login, avisoGoogle } = usePanelAuth();
  return (
    <AccesoDividido
      area="Panel de operaciones"
      titular="Toda la operación, en una pantalla"
      imagen="/acceso.webp"
      logo={domix_logo_blanco}
      aviso="Nuevo pedido en Buenaventura"
      aviso2={avisoGoogle}
      consultarGoogle={googleHabilitado}
      onGoogle={() => void signInWithGoogleOAuth(`${window.location.origin}/`)}
      onEntrar={async (usuario, clave) => {
        const motivo = await login(usuario, clave);
        return motivo ? (MOTIVOS[motivo] ?? 'No pudimos iniciar sesión.') : null;
      }}
    />
  );
}
