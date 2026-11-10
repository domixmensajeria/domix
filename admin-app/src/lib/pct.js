'use client';

import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

/* Qué parte del precio es del conductor, según lo configurado en Pagos → Porcentajes y saldo
   (taxi y placa blanca pueden ir distinto del resto). Una sola consulta compartida. */
let PORCENTAJES = { '*': 70 };
let pidiendo = null;

export function usePct() {
  const [, nuevo] = useState(0);
  useEffect(() => {
    if (!pidiendo) {
      pidiendo = supabase.rpc('porcentajes_conductor')
        .then(({ data }) => { if (data && typeof data === 'object') PORCENTAJES = data; })
        .catch(() => {});
    }
    pidiendo.then(() => nuevo((n) => n + 1));
  }, []);
  /** % del conductor para un tipo de servicio (0-100) */
  return (tipo) => Number(PORCENTAJES[tipo] ?? PORCENTAJES['*'] ?? 70);
}
