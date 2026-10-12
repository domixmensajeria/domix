import { NextResponse } from 'next/server';

/* Ruta desactivada.
   Enviaba correos con destinatario y contenido elegidos por quien llamara, sin
   pedir sesión (un relé de correo abierto). Los correos de Domix ahora salen de
   las Edge Functions de Supabase (notificar-viaje, registro-conductor), que
   validan quién las llama. */
const gone = () => NextResponse.json({ error: 'Ruta desactivada' }, { status: 410 });

export const GET = gone;
export const POST = gone;
export const OPTIONS = gone;
