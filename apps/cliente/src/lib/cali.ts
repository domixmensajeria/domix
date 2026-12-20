import { caliSalidasPublicas } from '@domix/api';
import type { Equipaje } from '@domix/core';
import { useEffect, useState } from 'react';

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
    const t = window.setInterval(cargar, 30000);
    return () => {
      vivo = false;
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
