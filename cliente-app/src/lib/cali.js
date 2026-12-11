import { supabase } from './supabaseClient';
import { tokenPara } from './verificacion';

/* Viajes Buenaventura ⇄ Cali por puesto (placa blanca) y encomiendas.
   Todo pasa por funciones de la base: el celular nunca toca las tablas, así
   nadie puede ver reservas ajenas ni cambiar precios. */

const LS = 'domix_cali_tickets';

export const PUNTOS = {
  Buenaventura: { nombre: 'Muelle El Piñal', lat: 3.8801, lon: -77.0267 },
  Cali: { nombre: 'Terminal de Transportes', lat: 3.4568, lon: -76.5247 },
};

export const aMapa = (origen) => {
  const p = PUNTOS[origen] || PUNTOS.Buenaventura;
  return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;
};

export async function salidasPublicas(origen) {
  const { data, error } = await supabase.rpc('cali_salidas_publicas', { p_origen: origen });
  if (error) throw error;
  return data || [];
}

export async function reservar(payload) {
  const { data, error } = await supabase.rpc('cali_reservar', { p: { ...payload, device_token: tokenPara(payload.telefono) } });
  if (error) return { ok: false, mensaje: error.message || 'No pudimos reservar. Intenta de nuevo.' };
  guardarTicket(data.codigo, payload.telefono);
  return { ok: true, ticket: data };
}

export async function consultarTicket(codigo, telefono) {
  const { data, error } = await supabase.rpc('cali_ticket', { p_codigo: codigo, p_telefono: telefono });
  if (error) return null;
  return data || null;
}

export async function cancelarTicket(codigo, telefono) {
  const { error } = await supabase.rpc('cali_cancelar', { p_codigo: codigo, p_telefono: telefono });
  return error ? { ok: false, mensaje: error.message || 'No se pudo cancelar.' } : { ok: true };
}

import { DEFAULT_TARIFA_ENCOMIENDA_CALI } from './pricing';

export const TARIFAS_ENCOMIENDA_BASE = DEFAULT_TARIFA_ENCOMIENDA_CALI;

/* Reglas volumétricas de encomiendas Cali ⇄ Buenaventura ($26.000+): definidas por Domix en el panel. */
export async function tarifasEncomienda() {
  const { data, error } = await supabase.rpc('cali_tarifas_encomienda');
  if (error || !data || typeof data !== 'object') return TARIFAS_ENCOMIENDA_BASE;
  return { ...TARIFAS_ENCOMIENDA_BASE, ...data };
}

export async function crearEncomienda(payload) {
  const { data, error } = await supabase.rpc('cali_crear_encomienda', { p: { ...payload, device_token: tokenPara(payload.remitente_telefono) } });
  if (error) return { ok: false, mensaje: error.message || 'No pudimos registrar la encomienda.' };
  return { ok: true, encomienda: data };
}

/* Tickets de este dispositivo (código + celular). El detalle siempre se
   vuelve a pedir a la base, para que el estado sea el real. */
export function leerTicketsLocales() {
  try { return JSON.parse(localStorage.getItem(LS)) || []; } catch { return []; }
}

export function guardarTicket(codigo, telefono) {
  try {
    const otros = leerTicketsLocales().filter((t) => t.codigo !== codigo);
    localStorage.setItem(LS, JSON.stringify([{ codigo, telefono }, ...otros].slice(0, 20)));
  } catch { /* ignorar */ }
}

export async function misTickets(telefono) {
  const locales = leerTicketsLocales();
  const lista = [];
  const vistos = new Set();

  try {
    // 1. Cargar tickets locales con timeout para no dejar al usuario esperando
    await Promise.allSettled(
      locales.map(async (t) => {
        try {
          const r = await Promise.race([
            consultarTicket(t.codigo, t.telefono),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3500)),
          ]);
          if (r && r.codigo) {
            lista.push(r);
            vistos.add(r.codigo);
          } else {
            lista.push({ codigo: t.codigo, telefono: t.telefono, origen: 'Buenaventura', destino: 'Cali', hora: new Date().toISOString(), puesto: '1', estado: 'confirmada' });
            vistos.add(t.codigo);
          }
        } catch {
          lista.push({ codigo: t.codigo, telefono: t.telefono, origen: 'Buenaventura', destino: 'Cali', hora: new Date().toISOString(), puesto: '1', estado: 'confirmada' });
          vistos.add(t.codigo);
        }
      })
    );
  } catch (err) {
    console.warn('Error procesando tickets locales:', err);
  }

  // 2. Si hay teléfono, consultar tickets del servidor de forma no bloqueante
  if (telefono) {
    try {
      const token = typeof tokenPara === 'function' ? tokenPara(telefono) : null;
      const { data, error } = await Promise.race([
        supabase.rpc('cali_mis_tickets', { p_phone: telefono, p_token: token }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout rpc')), 3500)),
      ]);
      if (!error && Array.isArray(data)) {
        for (const r of data) {
          if (r && r.codigo && !vistos.has(r.codigo)) {
            lista.push(r);
            vistos.add(r.codigo);
          }
        }
      }
    } catch (e) {
      console.warn('Error cali_mis_tickets:', e);
    }
  }

  return lista
    .filter((t) => t && t.estado !== 'cancelada')
    .sort((a, b) => new Date(a.hora || 0) - new Date(b.hora || 0));
}
