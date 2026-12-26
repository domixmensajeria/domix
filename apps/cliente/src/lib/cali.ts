import { caliConfig, caliSalidasPublicas, escucharVivo } from '@domix/api';
import {
  bloquesDelDia,
  diasDeVenta,
  precioSalida,
  TABLERO_BASE,
  type Equipaje,
  type PrecioSalida,
  type TableroCali,
} from '@domix/core';
import { useEffect, useMemo, useState } from 'react';

export interface SalidaCali {
  id: number;
  origen: string;
  destino: string;
  hora: string;
  precio: number;
  puestos_totales: number;
  ocupados: number[];
  minimo: number | null;
  estado: string;
  placa: string | null;
  conductor: string | null;
  modelo: string | null;
  punto_encuentro: string | null;
}

export interface TicketCali {
  codigo: string;
  estado: string;
  puesto: number;
  pasajero: string;
  precio: number;
  abono_sugerido: number;
  abono_pagado: number | null;
  saldo: number | null;
  origen: string;
  destino: string;
  hora: string;
  placa: string | null;
  punto_encuentro?: string | null;
  modelo?: string | null;
  conductor?: string | null;
  equipaje?: string;
  metodo_pago?: string;
  equipaje_detalle?: Equipaje;
  nota?: string;
  estado_salida?: string;
  /** El conductor lo pide al subir; solo llega cuando el puesto está pago. */
  pin?: string | null;
  conductor_tel?: string | null;
  telefono?: string;
  /** Carro ya asignado; en una solicitud llega cuando un conductor toma el turno. */
  salida_id?: number | null;
  /** En una solicitud: el puesto pedido sigue libre en ese carro. */
  puesto_libre?: boolean;
  /** Código con el que se pidió antes de comprar. */
  solicitud?: string;
}

const KEY_TICKET = 'domix_cali_ticket';

export const guardarTicketCali = (t: TicketCali) =>
  localStorage.setItem(KEY_TICKET, JSON.stringify(t));
export const borrarTicketCali = () => localStorage.removeItem(KEY_TICKET);

export function leerTicketCali(): TicketCali | null {
  try {
    const raw = localStorage.getItem(KEY_TICKET);
    return raw ? (JSON.parse(raw) as TicketCali) : null;
  } catch {
    return null;
  }
}

/** Sigue en pie hasta seis horas después de la salida. */
export function ticketVigente(t: TicketCali | null = leerTicketCali()): boolean {
  return Boolean(
    t &&
    t.estado !== 'cancelada' &&
    t.estado !== 'vencida' &&
    t.estado_salida !== 'completada' &&
    new Date(t.hora).getTime() + 6 * 3600000 > Date.now(),
  );
}

/** Reloj compartido para las cuentas regresivas. */
export function useAhora(cadaMs = 1000): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setAhora(Date.now()), cadaMs);
    return () => window.clearInterval(t);
  }, [cadaMs]);
  return ahora;
}

let tableroGuardado: TableroCali | null = null;
/** Horario y precios que pone Domix desde el panel; `null` mientras la base no los entregue. */
export function useTablero(): TableroCali | null {
  const [t, setT] = useState(tableroGuardado);
  useEffect(() => {
    let vivo = true;
    void caliConfig().then(({ data }) => {
      const c = data as TableroCali | null;
      if (!vivo || !c?.tramos?.length) return;
      tableroGuardado = c;
      setT(c);
    });
    return () => {
      vivo = false;
    };
  }, []);
  return t;
}

export interface Bloque extends PrecioSalida {
  hora: number;
  salida: SalidaCali | null;
  libres: number;
}

/** Horario de hoy y mañana: si hoy ya no sale nada, se muestra mañana. */
export function useDiaDeSalida(ahora: number, elegido: string | null) {
  const tablero = useTablero() ?? TABLERO_BASE;
  const [hoy, manana] = diasDeVenta(ahora);
  const quedanHoy = bloquesDelDia(tablero, hoy).some((h) => h > ahora);
  const dia = elegido === manana || (elegido === null && !quedanHoy) ? manana : hoy;
  return { dia, hoy, manana };
}

/** Salidas de un día: cada turno del tablero, con su carro si ya hay uno publicado. */
export function useBloques(origen: string, dia: string, ahora: number) {
  const oficial = useTablero();
  const tablero = oficial ?? TABLERO_BASE;
  const { salidas, error } = useSalidasCali(origen);
  // Cada segundo: el precio sube justo cuando el reloj llega a cero.
  const segundo = Math.floor(ahora / 1000);
  const bloques = useMemo(() => {
    const m = new Map<string, Bloque>();
    const t0 = segundo * 1000;
    const poner = (hora: number, salida: SalidaCali | null) =>
      m.set(salida ? `s${salida.id}` : `h${hora}`, {
        hora,
        salida,
        libres: salida ? Math.max(0, salida.puestos_totales - salida.ocupados.length) : 0,
        // Sin tablero oficial manda el precio que trae la salida: nunca se muestra uno distinto al cobrado.
        ...(salida && !oficial
          ? { precio: Number(salida.precio), tramo: 0, sube: null, cambia: null }
          : precioSalida(tablero, hora, t0)),
      });
    const conCarro = new Set<number>();
    for (const s of salidas ?? []) {
      const h = new Date(s.hora).getTime();
      if (diaDe(h) !== dia) continue;
      conCarro.add(h);
      poner(h, s);
    }
    // Un conductor no puede tomar un turno que sale en menos de 10 minutos.
    for (const h of bloquesDelDia(tablero, dia))
      if (h > t0 + 600000 && !conCarro.has(h)) poner(h, null);
    return [...m.values()].sort((a, b) => a.hora - b.hora);
  }, [tablero, oficial, salidas, dia, segundo]);
  return { bloques, tablero, cargando: salidas === null && !error, error };
}
const diaDe = (ms: number) => new Date(ms - 5 * 3600000).toISOString().slice(0, 10);

/** «2:05», «1 h 20» o «mañana» según lo que falte. */
export function faltan(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 3600) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const h = Math.floor(s / 3600);
  return `${h} h ${Math.floor((s % 3600) / 60)}`;
}

/** Salidas públicas reales, refrescadas cada 30 s. `null` = cargando. */
export function useSalidasCali(origen: string): { salidas: SalidaCali[] | null; error: boolean } {
  const [estado, setEstado] = useState<{
    origen: string;
    salidas: SalidaCali[] | null;
    error: boolean;
  }>({ origen, salidas: null, error: false });

  useEffect(() => {
    let vivo = true;
    const cargar = () =>
      void caliSalidasPublicas(origen).then(({ data, error }) => {
        if (!vivo) return;
        setEstado({
          origen,
          salidas: Array.isArray(data) ? (data as SalidaCali[]) : error ? null : [],
          error: Boolean(error),
        });
      });
    cargar();
    const t = window.setInterval(cargar, 15000);
    const callar = escucharVivo(['cali'], cargar);
    return () => {
      vivo = false;
      callar();
      window.clearInterval(t);
    };
  }, [origen]);

  // Al cambiar de sentido, hasta que llegue la respuesta nueva se muestra "cargando".
  return estado.origen === origen
    ? { salidas: estado.salidas, error: estado.error }
    : { salidas: null, error: false };
}

export const horaCorta = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });

export const claveDia = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

export function etiquetaDia(iso: string): { dia: string; num: string } {
  const d = new Date(iso);
  const hoy = new Date();
  const manana = new Date();
  manana.setDate(hoy.getDate() + 1);
  const mismo = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const dia = mismo(d, hoy)
    ? 'Hoy'
    : mismo(d, manana)
      ? 'Mañana'
      : d.toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', '');
  return { dia: dia.charAt(0).toUpperCase() + dia.slice(1), num: String(d.getDate()) };
}
