import { callRpc } from './client';
import { API_BASE_URL } from './functions';

export type RolHilo = 'cliente' | 'conductor' | 'equipo' | 'nota' | 'sistema';
export interface MensajeHilo {
  id: number;
  rol: RolHilo;
  nombre: string | null;
  texto: string | null;
  mime: string | null;
  archivo: string | null;
  seg: number | null;
  peso: number | null;
  creado_at: string;
}
export interface Hilo {
  ok: boolean;
  error?: string;
  rol: RolHilo;
  abierto: boolean;
  titulo: string;
  con: { nombre: string | null; telefono: string | null };
  leido_hasta: number | null;
  mensajes: MensajeHilo[];
}
export interface ArchivoHilo {
  mime: string;
  nombre: string;
  b64: string;
  seg?: number;
}
/** Con qué se identifica quien abre el chat. El conductor y el equipo usan su sesión. */
export interface Llave {
  telefono?: string | null;
  token?: string | null;
}

/** `P:<pedido>`, `C:<tiquete a Cali>` o `S:<caso de soporte>`. */
export const hiloListar = (hilo: string, k: Llave = {}, desde = 0) =>
  callRpc<Hilo>('hilo_listar', {
    p_hilo: hilo,
    p_phone: k.telefono ?? null,
    p_token: k.token ?? null,
    p_desde: desde,
  });
export const hiloEnviar = (
  hilo: string,
  k: Llave,
  m: { texto?: string; archivo?: ArchivoHilo; nota?: boolean },
) =>
  callRpc<{ ok: boolean; id?: number; error?: string; bloqueado?: string }>('hilo_enviar', {
    p_hilo: hilo,
    p_phone: k.telefono ?? null,
    p_token: k.token ?? null,
    p_texto: m.texto ?? null,
    p_archivo: m.archivo ?? null,
    p_nota: m.nota ?? false,
  });
export const hiloArchivo = (hilo: string, id: number, k: Llave = {}) =>
  callRpc<ArchivoHilo | null>('hilo_archivo', {
    p_hilo: hilo,
    p_id: id,
    p_phone: k.telefono ?? null,
    p_token: k.token ?? null,
  });

// ───────────── Llamadas dentro de la app ─────────────
type Llamada = {
  ok: boolean;
  id?: string;
  clave?: string;
  hilo?: string;
  con?: string | null;
  error?: string;
};
const oFallo = async <T extends { ok: boolean }>(r: PromiseLike<{ data: T | null }>) =>
  (await r).data ?? ({ ok: false } as T);
/** Puerto de llamadas para `LlamadaProvider`. `llave` dice quién llama según el chat. */
export const puertoLlamadas = (
  llave: (hilo?: string) => Llave,
  escuchar: (f: () => void) => () => void,
) => ({
  iniciar: (hilo: string) => {
    const k = llave(hilo);
    return oFallo(
      callRpc<Llamada>('llamada_iniciar', {
        p_hilo: hilo,
        p_phone: k.telefono ?? null,
        p_token: k.token ?? null,
      }),
    );
  },
  mia: () => {
    const k = llave();
    return oFallo(
      callRpc<Llamada>('llamada_mia', { p_phone: k.telefono ?? null, p_token: k.token ?? null }),
    );
  },
  cambiar: (id: string, clave: string, estado: string) =>
    oFallo(
      callRpc<{ ok: boolean; estado?: string }>('llamada_cambiar', {
        p_id: id,
        p_clave: clave,
        p_estado: estado,
      }),
    ),
  escuchar,
  sala: (id: string) => `${API_BASE_URL.replace(/^http/, 'ws')}/api/llamada/${id}`,
});
/** Canal en vivo de un cliente: sale de su celular, pero no lo revela. */
export async function refCliente(telefono: string): Promise<string> {
  const b = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`domix:${telefono.replace(/\D/g, '').slice(-10)}`),
  );
  return `cliente:${[...new Uint8Array(b)]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 24)}`;
}

export type EstadoCaso = 'nuevo' | 'en_proceso' | 'esperando' | 'resuelto';
export interface CasoMio {
  codigo: string;
  asunto: string;
  categoria: string;
  estado: EstadoCaso;
  actualizado_at: string;
  nuevos: number;
}
export interface CasoTablero extends CasoMio {
  prioridad: 'normal' | 'alta';
  orden: number;
  nombre: string;
  telefono: string | null;
  autor: 'cliente' | 'repartidor' | 'conductor' | 'empresa';
  referencia: string | null;
  responsable: string | null;
  creado_at: string;
  ultimo: string | null;
}
export const soporteCrear = (p: Record<string, unknown>) =>
  callRpc<{ ok: boolean; codigo?: string; clave?: string; error?: string }>('soporte_crear', {
    // Un adjunto vacío no viaja: la base lo tomaría como un archivo sin tipo.
    p: Object.fromEntries(Object.entries(p).filter(([, v]) => v !== null)),
  });
export const soporteMios = (k: Llave = {}) =>
  callRpc<CasoMio[]>('soporte_mios', { p_phone: k.telefono ?? null, p_token: k.token ?? null });
export const soporteTablero = () => callRpc<CasoTablero[]>('soporte_tablero');
export const soporteMover = (
  codigo: string,
  c: { estado?: EstadoCaso; orden?: number; prioridad?: 'normal' | 'alta'; tomar?: boolean },
) =>
  callRpc<{ ok: boolean }>('soporte_mover', {
    p_codigo: codigo,
    p_estado: c.estado ?? null,
    p_orden: c.orden ?? null,
    p_prioridad: c.prioridad ?? null,
    p_tomar: c.tomar ?? false,
  });
