import { afterEach, describe, expect, it, vi } from 'vitest';
import { rpcPublica } from './borde';

const memoria = new Map<string, Response>();
const cache = {
  match: async (r: Request) => memoria.get(r.url)?.clone(),
  put: async (r: Request, x: Response) => void memoria.set(r.url, x),
};
const pendientes: Array<Promise<unknown>> = [];
const ctx = { waitUntil: (p: Promise<unknown>) => void pendientes.push(p) };
const pedir = (fn: string, cuerpo = '{}', token?: string) =>
  new Request(`https://api.domixmensajeria.com/rest/v1/rpc/${fn}`, {
    method: 'POST',
    body: cuerpo,
    headers: token ? { 'x-domix-token': token } : {},
  });

describe('copias en el borde', () => {
  afterEach(() => {
    memoria.clear();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('guarda lo público, lo renueva por detrás y separa por parámetros', async () => {
    vi.stubGlobal('caches', { default: cache });
    vi.useFakeTimers({ toFake: ['Date'] });
    let n = 0;
    const pasar = async () => new Response(String(++n));
    const leer = async (c?: string) =>
      (await rpcPublica(pedir('cali_salidas_publicas', c), ctx, pasar))!.text();
    expect(await leer()).toBe('1');
    await Promise.all(pendientes);
    expect(await leer()).toBe('1');
    expect(await leer('{"p_origen":"Cali"}')).toBe('2');
    vi.setSystemTime(Date.now() + 6000);
    expect(await leer()).toBe('1');
    await Promise.all(pendientes);
    expect(await leer()).toBe('3');
  });

  it('nunca guarda peticiones con sesión ni funciones privadas', async () => {
    vi.stubGlobal('caches', { default: cache });
    const pasar = async () => new Response('x');
    expect(await rpcPublica(pedir('cali_config', '{}', 'sesion'), ctx, pasar)).toBeNull();
    expect(await rpcPublica(pedir('mis_viajes'), ctx, pasar)).toBeNull();
  });

  it('no guarda errores', async () => {
    vi.stubGlobal('caches', { default: cache });
    const pasar = async () => new Response('no', { status: 500 });
    await rpcPublica(pedir('cali_config'), ctx, pasar);
    await Promise.all(pendientes);
    expect(memoria.size).toBe(0);
  });
});
