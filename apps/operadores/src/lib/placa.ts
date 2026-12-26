import { caliConfig, caliMisSalidas } from '@domix/api/rpcs';
import { getSession } from '@domix/api/storage';
import { escucharVivo } from '@domix/api/vivo';
import { precioPuesto, TABLERO_BASE, type TableroCali } from '@domix/core';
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

/** Precio del puesto, el que está puesto en el panel. */
export function usePrecioPuesto(): number {
  const [precio, setPrecio] = useState(precioPuesto(TABLERO_BASE));
  useEffect(() => {
    let vivo = true;
    void caliConfig().then(({ data }) => {
      const t = data as TableroCali | null;
      if (vivo && t?.tramos?.length) setPrecio(precioPuesto(t));
    });
    return () => {
      vivo = false;
    };
  }, []);
  return precio;
}
