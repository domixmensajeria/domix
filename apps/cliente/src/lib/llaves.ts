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

const RECIBE = 'domix_recibe';
const recibidos = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(RECIBE) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
};
/** Guarda la clave del enlace de quien recibe y la quita de la barra de direcciones. */
export function tomarClaveRecibe(hilo: string) {
  const k = /^#k=([a-f0-9]{64})$/.exec(window.location.hash)?.[1];
  if (!k || !hilo.startsWith('R:')) return;
  // Solo se conservan los últimos: un enlace viejo ya no abre nada.
  const lista = [...Object.entries(recibidos()).filter(([h]) => h !== hilo), [hilo, k]].slice(-5);
  localStorage.setItem(RECIBE, JSON.stringify(Object.fromEntries(lista)));
  window.history.replaceState(window.history.state, '', window.location.pathname);
}
export const clavesRecibe = () => Object.values(recibidos());

export function llaveDe(hilo: string): Llave {
  if (hilo.startsWith('R:')) return { telefono: null, token: recibidos()[hilo] ?? null };
  const d = getDeviceToken();
  const propia = hilo.startsWith('S:') ? claves()[hilo.slice(2)] : undefined;
  return {
    telefono: d?.phone ?? localStorage.getItem('domix_cliente_phone'),
    token: propia ?? d?.token ?? null,
  };
}
