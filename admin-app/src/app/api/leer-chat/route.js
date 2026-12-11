import { createClient } from '@supabase/supabase-js';
import { extraerBorradorConIA } from '../../../lib/iaWhatsapp';

/* Lee una conversación de WhatsApp y arma el borrador del pedido.
   Corre en el servidor: la clave nunca llega al navegador. */

export async function POST(request) {
  const sesionToken = request.headers.get('x-domix-token');
  if (!sesionToken) {
    return Response.json({ error: 'No autorizado. Se requiere sesión.' }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return Response.json({ error: 'Servicio no configurado en el servidor.' }, { status: 503 });
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data: sesionData, error: sesionError } = await supabase.rpc('validar_sesion', { p_token: sesionToken });
  if (sesionError || !sesionData?.length || !['admin', 'coordinador', 'despachador'].includes(sesionData[0]?.rol)) {
    return Response.json({ error: 'Sesión inválida o permisos insuficientes.' }, { status: 403 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: 'Falta configurar ANTHROPIC_API_KEY en el servidor.' },
      { status: 503 },
    );
  }

  let mensajes;
  try {
    ({ mensajes } = await request.json());
  } catch {
    return Response.json({ error: 'Petición inválida.' }, { status: 400 });
  }

  if (!Array.isArray(mensajes) || mensajes.length === 0) {
    return Response.json({ error: 'La conversación está vacía.' }, { status: 400 });
  }

  try {
    const borrador = await extraerBorradorConIA(mensajes);
    if (!borrador) {
      return Response.json({ error: 'No se pudo interpretar la conversación.' }, { status: 502 });
    }
    return Response.json({ borrador });
  } catch (e) {
    // Se registra en el servidor; al panel solo va un mensaje corto.
    console.error('[leer-chat]', e);
    const status = e?.status === 429 ? 429 : 502;
    return Response.json(
      { error: status === 429 ? 'La IA está saturada, intenta en un momento.' : 'La IA no respondió.' },
      { status },
    );
  }
}
