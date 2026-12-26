import type { Llave } from '@domix/api/hilos';
import { getDeviceToken } from '@domix/api/storage';

const CLAVE = 'domix_soporte';
const claves = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
};
/** Quien abre un caso sin cuenta lo vuelve a ver con la clave que quedó en su celular. */
export const guardarClaveCaso = (codigo: string, clave: string) =>
  localStorage.setItem(CLAVE, JSON.stringify({ ...claves(), [codigo]: clave }));
export const casosGuardados = () => Object.keys(claves());

export function llaveDe(hilo: string): Llave {
  const d = getDeviceToken();
  const propia = hilo.startsWith('S:') ? claves()[hilo.slice(2)] : undefined;
  return {
    telefono: d?.phone ?? localStorage.getItem('domix_cliente_phone'),
    token: propia ?? d?.token ?? null,
  };
}
