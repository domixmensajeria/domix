import { afterEach, describe, expect, it, vi } from 'vitest';
import app from './index';
import { SalaVoz } from './llamada';

const CLAVE = 'a'.repeat(64);
const ID = '0b1c2d3e-0000-4000-8000-000000000001';
const sala = { fetch: vi.fn(async () => new Response('sala')) };
const ENV = {
  SUPABASE_URL: 'https://db.test',
  SUPABASE_SERVICE_ROLE_KEY: 'srv',
  ALLOWED_ORIGINS: 'https://domixmensajeria.com',
  SALA_VOZ: { idFromName: (x: string) => x, get: () => sala },
} as unknown as Env;
const CTX = {
  waitUntil() {},
  passThroughOnException() {},
  props: {},
} as unknown as ExecutionContext;
const entrar = (h: Record<string, string>) =>
  app.fetch(
    new Request(`https://api.domixmensajeria.com/api/llamada/${ID}`, { headers: h }),
    ENV,
    CTX,
  );
const BUENO = {
  upgrade: 'websocket',
  origin: 'https://domixmensajeria.com',
  'sec-websocket-protocol': `domix, ${CLAVE}`,
};
afterEach(() => vi.unstubAllGlobals());

describe('sala de voz', () => {
  it('rechaza sin clave, desde otro sitio o si no es de la llamada', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(null)),
    );
    expect((await entrar({ origin: BUENO.origin })).status).toBe(426);
    expect((await entrar({ ...BUENO, origin: 'https://otro.com' })).status).toBe(401);
    expect((await entrar({ ...BUENO, 'sec-websocket-protocol': 'domix' })).status).toBe(401);
    expect((await entrar(BUENO)).status).toBe(401);
    expect(sala.fetch).not.toHaveBeenCalled();
  });
  it('deja entrar a quien es de la llamada', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json('para')),
    );
    expect((await entrar(BUENO)).status).toBe(200);
    expect(sala.fetch).toHaveBeenCalledWith('https://sala/?lado=para', expect.anything());
  });
});

describe('dentro de la sala', () => {
  const persona = (lado: string) => ({
    lado,
    recibe: [] as unknown[],
    send(m: unknown) {
      this.recibe.push(m);
    },
  });
  it('la voz va solo a la otra persona, sin guardar nada', () => {
    const de = persona('de');
    const para = persona('para');
    const sala = new SalaVoz({
      getTags: (w: { lado: string }) => [w.lado],
      getWebSockets: (l: string) => [de, para].filter((x) => x.lado === l),
    } as unknown as DurableObjectState);
    const ws = de as unknown as WebSocket;
    sala.webSocketMessage(ws, new ArrayBuffer(640));
    sala.webSocketMessage(ws, new ArrayBuffer(9000)); // no es voz: se descarta
    sala.webSocketMessage(ws, 'colgar');
    sala.webSocketMessage(ws, 'cualquier cosa');
    sala.webSocketClose(ws, 1006);
    expect(para.recibe).toEqual([new ArrayBuffer(640), 'colgar', 'salio']);
    expect(de.recibe).toEqual([]);
  });
});
