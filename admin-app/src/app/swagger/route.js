import { NextResponse } from 'next/server';

/* Documentación interna desactivada en producción para no exponer rutas ni esquemas. */
const gone = () => NextResponse.json({ error: 'Ruta desactivada' }, { status: 410 });

export const GET = gone;
export const OPTIONS = gone;
