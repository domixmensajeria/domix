import { caliConfig, caliMisSalidas } from '@domix/api/rpcs';
import { getSession } from '@domix/api/storage';
import { escucharVivo } from '@domix/api/vivo';
import { precioSalida, TABLERO_BASE, type TableroCali } from '@domix/core';
import { copFormatter } from '@domix/core/format';
import { sonar } from '@domix/ui';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface PasajeroCali {
  codigo: string;
  puesto: number;
  nombre: string;
  telefono: string;
  estado: string;
  saldo: number | null;
  equipaje?: string;
  metodo_pago?: string;
  precio?: number;
  /** Lo que le queda al conductor por este puesto. */
  neto?: number;
  abono_pagado?: number;
}

export interface SalidaConductor {
  id: number;
  origen: string;
  destino: string;
  hora: string;
  hora_fin: string | null;
  estado: string;
  placa: string | null;
  puestos_totales: number;
  minimo: number | null;
  precio: number;
  ganancia_por_pasajero: number | null;
  ganancia_total?: number;
  liquidacion_conductor_pagada: boolean | null;
  punto_encuentro: string | null;
  pasajeros: PasajeroCali[];
}

export interface EncomiendaConductor {
  id: number;
  estado: string;
  articulo: string;
  recogida: string;
  entrega: string;
  remitente: string;
  remitente_tel: string;
  destinatario: string;
  destinatario_tel: string;
  pago_conductor: number | null;
}

export interface MisSalidas {
  salidas: SalidaConductor[];
  encomiendas?: EncomiendaConductor[];
  puede_programar_cali?: boolean;
  vehiculo_placa?: string | null;
}

const ACTIVAS = ['programada', 'en_turno', 'esperando_cupo', 'lista_para_salir', 'en_ruta'];

/** Salidas del conductor de placa blanca (refresca cada 15 s). `null` = cargando. */
export function useMisSalidas(): {
  datos: MisSalidas | null;
  actual: SalidaConductor | null;
  recargar: () => Promise<void>;
} {
  const [datos, setDatos] = useState<MisSalidas | null>(null);
  const vendidos = useRef<number | null>(null);
  const recargar = useCallback(async () => {
    const { data } = await caliMisSalidas();
    if (!data || typeof data !== 'object') return;
    const d = data as MisSalidas;
    // Suena cuando alguien compra un puesto.
    const n = d.salidas.reduce((t, x) => t + x.pasajeros.length, 0);
    if (vendidos.current !== null && n > vendidos.current) sonar('oferta');
    vendidos.current = n;
    setDatos(d);
  }, []);
  useEffect(() => {
    const t0 = window.setTimeout(() => void recargar(), 0);
    const t = window.setInterval(() => void recargar(), 8000);
    const callar = escucharVivo(
      ['conductores:cali', `conductor:${getSession()?.profileId ?? '0'}`],
      () => void recargar(),
    );
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(t);
      callar();
    };
  }, [recargar]);
  const actual =
    [...(datos?.salidas ?? [])]
      .filter((s) => ACTIVAS.includes(s.estado))
      .sort((a, b) => new Date(a.hora).getTime() - new Date(b.hora).getTime())[0] ?? null;
  return { datos, actual, recargar };
}

export const horaLarga = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });

/** "Sales en 2 h", "Sales mañana"… para leer de un vistazo. */
export function cuandoSale(iso: string): string {
  const min = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (min < 0) return 'Hora de salir';
  if (min < 60) return `Sales en ${min} min`;
  if (min < 720) return `Sales en ${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
  const dias = Math.round(
    (new Date(iso).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5,
  );
  return dias === 0 ? 'Sales hoy' : dias === 1 ? 'Sales mañana' : `Sales en ${dias} días`;
}

/** Dinero de un viaje, sumando el precio con el que se vendió cada puesto. */
export function cuentas(x: SalidaConductor) {
  const suben = x.pasajeros.filter((p) => p.estado === 'abordado');
  const para = (p: PasajeroCali) => Number(p.neto ?? x.ganancia_por_pasajero ?? 0);
  return {
    ganado: suben.reduce((t, p) => t + para(p), 0),
    // El saldo ya lo cobró al subir: Domix le envía el abono menos la comisión.
    envio: suben.reduce((t, p) => t + Math.max(0, para(p) - Number(p.saldo ?? 0)), 0),
    esperado: x.pasajeros.reduce((t, p) => t + para(p), 0),
  };
}

/** A cómo se está vendiendo el puesto ahora mismo, igual que lo ve el pasajero. */
export function usePrecioVivo(hora: string | undefined): string | null {
  const [tablero, setTablero] = useState<TableroCali>(TABLERO_BASE);
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    let vivo = true;
    void caliConfig().then(({ data }) => {
      const t = data as TableroCali | null;
      if (vivo && t?.tramos?.length) setTablero(t);
    });
    const t = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => {
      vivo = false;
      window.clearInterval(t);
    };
  }, []);
  if (!hora) return null;
  const ms = new Date(hora).getTime();
  if (ms <= ahora) return null;
  const p = precioSalida(tablero, ms, ahora);
  const falta = Math.max(0, Math.round(((p.cambia ?? ms) - ahora) / 1000));
  const reloj = `${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, '0')}`;
  const luego =
    falta > 3600
      ? ''
      : p.sube
        ? `, sube a ${copFormatter(p.sube)} en ${reloj}`
        : `, sales en ${reloj}`;
  return `Se vende a ${copFormatter(p.precio)}${luego}`;
}
