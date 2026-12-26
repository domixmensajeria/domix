import { afterEach, describe, expect, it, vi } from 'vitest';
import app from './index';

const ENV = {
  SUPABASE_URL: 'https://db.test',
  WEBHOOK_SECRET: 'hook',
  WHATSAPP_ACCESS_TOKEN: 't',
  WHATSAPP_PHONE_NUMBER_ID: '1',
  ALLOWED_ORIGINS: '',
} as unknown as Env;
const CTX = {
  waitUntil() {},
  passThroughOnException() {},
  props: {},
} as unknown as ExecutionContext;
const pedir = (b: object, s = 'hook') =>
  app.fetch(
    new Request('https://api.domixmensajeria.com/functions/v1/aviso-receptor', {
      method: 'POST',
      headers: { 'x-domix-secret': s, 'content-type': 'application/json' },
      body: JSON.stringify(b),
    }),
    ENV,
    CTX,
  );
const B = {
  telefono: '3009990000',
  de: 'Carlos',
  codigo: 'aabbccdd',
  hilo: 'R:aabbccdd',
  clave: 'a'.repeat(64),
};
afterEach(() => vi.unstubAllGlobals());

describe('enlace para quien recibe', () => {
  it('manda el enlace completo por WhatsApp', async () => {
    const enviados: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (u: string, i?: RequestInit) => {
        if (String(u).includes('graph.facebook')) enviados.push(String(i?.body));
        return Response.json({ messages: [{ id: 'x' }] });
      }),
    );
    expect((await pedir(B)).status).toBe(200);
    expect(enviados[0]).toContain(`https://domixmensajeria.com/chat/R:aabbccdd#k=${B.clave}`);
  });
  it('rechaza sin secreto o con datos raros', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json([])),
    );
    expect((await pedir(B, 'otro')).status).toBe(401);
    expect((await pedir({ ...B, hilo: 'R:x/../y' })).status).toBe(400);
  });
});
