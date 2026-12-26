import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from './index';

const env = {
  SUPABASE_URL: 'https://db.test',
  SUPABASE_SERVICE_ROLE_KEY: 'servicio',
  SUPABASE_ANON_KEY: 'anon',
} as unknown as Env;
const LLAVE = `dmx_${'a'.repeat(64)}`;
const pedir = (ruta: string, init: RequestInit = {}) =>
  worker.fetch(new Request(`https://api.test${ruta}`, init) as never, env);
afterEach(() => vi.unstubAllGlobals());

describe('API de empresas', () => {
  it('sin llave no llega a la base', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    expect((await pedir('/empresas/v1/productos')).status).toBe(401);
    expect(
      (await pedir('/empresas/v1/productos', { headers: { Authorization: 'Bearer x' } })).status,
    ).toBe(401);
    expect(f).not.toHaveBeenCalled();
  });
  it('crea un envío y traduce los errores de la base', async () => {
    const respuestas = [
      { ok: true, codigo: 'ENV-1' },
      { ok: true, codigo: 'ENV-1', repetido: true },
      { ok: false, error: 'No hay unidades suficientes de Camisa.' },
      { ok: false, error: 'llave_invalida' },
    ];
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json(respuestas.shift()))),
    );
    const crear = () =>
      pedir('/empresas/v1/envios', {
        method: 'POST',
        headers: { Authorization: `Bearer ${LLAVE}` },
        body: '{}',
      });
    expect((await crear()).status).toBe(201);
    expect((await crear()).status).toBe(200);
    expect((await crear()).status).toBe(422);
    expect((await crear()).status).toBe(401);
  });
});

describe('Aviso al equipo', () => {
  it('exige el secreto de la base', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json([]))),
    );
    const r = await pedir('/functions/v1/aviso-equipo', { method: 'POST', body: '{}' });
    expect(r.status).toBe(401);
  });
});

describe('Lo público no cuenta con qué está hecho', () => {
  it('estado y raíz solo dicen lo necesario', async () => {
    for (const ruta of ['/', '/api/health', '/api/status']) {
      const texto = await (await pedir(ruta)).text();
      expect(texto).not.toMatch(/supabase|kong|easypanel|inalambria|resend|wompi|anthropic|meta/i);
    }
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(new Response('[]', { headers: { 'x-kong-request-id': 'x', via: 'kong' } })),
      ),
    );
    const r = await pedir('/rest/v1/algo');
    expect([...r.headers.keys()].filter((h) => /kong|^via$/.test(h))).toEqual([]);
  });
});
