import { normTel } from '@domix/core/format';

export type PanelRole = 'admin' | 'coordinador' | 'despachador';
export type UserRole = 'client' | 'courier' | 'empresa' | PanelRole;

export interface DomixSession {
  token: string;
  profileId?: string;
  role?: UserRole;
  firstName?: string;
  lastName?: string;
  phone?: string;
  expiresAt?: string;
}

export interface DomixDeviceToken {
  token: string;
  phone: string;
  desde: string;
}

const KEY_SESION = 'domix_sesion';
const KEY_DISPOSITIVO = 'domix_dispositivo';

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    if (value === null || value === undefined) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function getSession(): DomixSession | null {
  return readJson<DomixSession>(KEY_SESION);
}

export function setSession(session: DomixSession | null): void {
  writeJson(KEY_SESION, session);
}

export function getDeviceToken(): DomixDeviceToken | null {
  return readJson<DomixDeviceToken>(KEY_DISPOSITIVO);
}

export function setDeviceToken(device: DomixDeviceToken | null): void {
  writeJson(KEY_DISPOSITIVO, device);
}

/** Devuelve el `device_token` guardado si coincide con el celular normalizado (contrato `verificacion.js`). */
export function tokenPara(phone: string): string | null {
  const saved = getDeviceToken();
  if (!saved?.token || !saved.phone) return null;
  const p = normTel(phone);
  return p && normTel(saved.phone) === p ? saved.token : null;
}
