import { Hono } from 'hono';
import { dbRpc } from './supabaseRest';

/**
 * Sala de una llamada: dos personas y nada más. Reenvía la voz de una a la otra sin guardarla y
 * sin que ninguna conozca el número ni la dirección de la otra.
 */
export class SalaVoz {
  constructor(private readonly estado: DurableObjectState) {}

  fetch(req: Request): Response {
    const lado = new URL(req.url).searchParams.get('lado') === 'de' ? 'de' : 'para';
    // Si vuelve a entrar (cambió de red), reemplaza su conexión anterior.
    for (const viejo of this.estado.getWebSockets(lado)) viejo.close(4000, 'otra_conexion');
    const { 0: cliente, 1: servidor } = new WebSocketPair();
    this.estado.acceptWebSocket(servidor, [lado]);
    const otros = this.otros(lado);
    for (const o of otros) this.decir(o, 'entro');
    if (otros.length) this.decir(servidor, 'entro');
    return new Response(null, {
      status: 101,
      webSocket: cliente,
      headers: { 'Sec-WebSocket-Protocol': 'domix' },
    });
  }

  webSocketMessage(ws: WebSocket, m: ArrayBuffer | string) {
    const lado = this.estado.getTags(ws)[0] ?? '';
    if (typeof m === 'string') {
      if (m === 'colgar' || m === 'mudo' || m === 'suena')
        for (const o of this.otros(lado)) this.decir(o, m);
      return;
    }
    if (m.byteLength > 4096) return;
    for (const o of this.otros(lado)) {
      try {
        o.send(m);
      } catch {
        /* se está yendo */
      }
    }
  }

  webSocketClose(ws: WebSocket, codigo: number) {
    if (codigo === 4000) return;
    for (const o of this.otros(this.estado.getTags(ws)[0] ?? '')) this.decir(o, 'salio');
  }

  private otros(lado: string) {
    return this.estado.getWebSockets(lado === 'de' ? 'para' : 'de');
  }
  private decir(ws: WebSocket, t: string) {
    try {
      ws.send(t);
    } catch {
      /* ya cerró */
    }
  }
}

export const llamadaRoutes = new Hono<{ Bindings: Env }>();
/** La clave viaja como subprotocolo para que no quede en ninguna dirección ni registro. */
llamadaRoutes.get('/llamada/:id', async (c) => {
  if (c.req.header('upgrade')?.toLowerCase() !== 'websocket')
    return c.json({ ok: false, error: 'solo_voz' }, 426);
  const id = c.req.param('id');
  const origen = c.req.header('origin') ?? '';
  const [protocolo, clave] = (c.req.header('sec-websocket-protocol') ?? '')
    .split(',')
    .map((x) => x.trim());
  if (
    !(c.env.ALLOWED_ORIGINS ?? '').split(',').includes(origen) ||
    protocolo !== 'domix' ||
    !/^[a-f0-9]{64}$/.test(clave ?? '') ||
    !/^[0-9a-f-]{36}$/.test(id)
  )
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  const { ok, data } = await dbRpc<string | null>(c.env, 'llamada_lado', {
    p_id: id,
    p_clave: clave,
  });
  if (!ok || (data !== 'de' && data !== 'para'))
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  const sala = c.env.SALA_VOZ.get(c.env.SALA_VOZ.idFromName(id));
  return sala.fetch(`https://sala/?lado=${data}`, { headers: { upgrade: 'websocket' } });
});
