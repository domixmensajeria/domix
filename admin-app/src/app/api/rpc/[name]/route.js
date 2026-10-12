import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/* Cliente con la llave PÚBLICA y el token de sesión de quien llama: la base
   decide por rol (RLS), igual que en las apps. Antes esto usaba la llave
   service_role sin pedir sesión, lo que dejaba leer todo y ejecutar cualquier
   función a cualquiera que conociera la URL. */
function getSupabaseAdmin(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://pwgofasontumxgzahuph.supabase.co';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request?.headers?.get('x-domix-token');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: token ? { headers: { 'x-domix-token': token } } : {},
  });
}

export async function POST(request, { params }) {
  const { name } = await params;
  const startedAt = Date.now();

  try {
    let body = {};
    const text = await request.text();
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        return NextResponse.json({ error: 'Payload JSON inválido' }, { status: 400 });
      }
    }

    const supabase = getSupabaseAdmin(request);
    const { data, error } = await supabase.rpc(name, body);

    const latencyMs = Date.now() - startedAt;

    if (error) {
      return NextResponse.json({
        ok: false,
        rpc: name,
        error: error.message,
        details: error.details || error.hint,
        code: error.code,
        latency_ms: latencyMs,
      }, { status: 400 });
    }

    // Los correos/SMS del servicio ya no salen de aquí: un disparador en la base
    // (migración 19) avisa a la Edge Function notificar-viaje cuando el pedido se entrega.

    return NextResponse.json({
      ok: true,
      rpc: name,
      data,
      latency_ms: latencyMs,
      timestamp: new Date().toISOString(),
    }, {
      status: 200,
      headers: {
        'x-execution-latency': `${latencyMs}ms`,
      },
    });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      rpc: name,
      error: err.message || 'Error interno al ejecutar RPC',
      latency_ms: Date.now() - startedAt,
    }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-domix-token',
    },
  });
}
