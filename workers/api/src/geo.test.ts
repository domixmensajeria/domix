import { afterEach, describe, expect, it, vi } from 'vitest';
import app from './index';
import { haversineKm } from './geo';
import { resetRateLimits } from './ratelimit';

const ENV = { ALLOWED_ORIGINS: 'https://domixmensajeria.com' } as unknown as Env;
const CTX = { waitUntil: () => undefined, passThroughOnException: () => undefined } as never;
const get = (path: string, ip = '1.1.1.1') =>
  app.fetch(
    new Request(`https://api.domixmensajeria.com${path}`, { headers: { 'cf-connecting-ip': ip } }),
    ENV,
    CTX,
  );

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  resetRateLimits();
});

describe('geocodificador', () => {
  it('usa Nominatim cuando Photon falla y normaliza la respuesta', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).includes('photon')) return new Response('x', { status: 403 });
        return new Response(
          JSON.stringify([
            {
              lat: '3.8800',
              lon: '-77.0300',
              name: 'Terminal de transporte',
              address: { suburb: 'Centro', city: 'Buenaventura' },
            },
          ]),
          { status: 200 },
        );
      }),
    );
    const res = await get('/api/geocode?q=ferreteria zzq');
    const body = (await res.json()) as {
      features: Array<{ geometry: { coordinates: number[] }; properties: { label: string } }>;
    };
    expect(res.status).toBe(200);
    expect(body.features[0]?.geometry.coordinates).toEqual([-77.03, 3.88]);
    expect(body.features[0]?.properties.label).toContain('Terminal de transporte');
  });

  it('responde 200 con lista vacía (no 502) si ningún proveedor responde', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('x', { status: 500 })),
    );
    const res = await get('/api/geocode?q=zzzz');
    expect(res.status).toBe(200);
    expect(((await res.json()) as { features: unknown[] }).features).toEqual([]);
  });
});

describe('ruta', () => {
  it('estima en línea recta × 1.3 si el ruteador falla', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('x', { status: 429 })),
    );
    const res = await get('/api/ruta?a=3.8801,-77.0267&b=3.8900,-77.0100');
    const body = (await res.json()) as {
      aproximada?: boolean;
      routes: Array<{ distance: number }>;
    };
    expect(res.status).toBe(200);
    expect(body.aproximada).toBe(true);
    const km = haversineKm([3.8801, -77.0267], [3.89, -77.01]) * 1.3;
    expect(body.routes[0]?.distance).toBeCloseTo(km * 1000, -1);
  });
});

describe('ruta con el servicio propio', () => {
  const bien = { code: 'Ok', routes: [{ distance: 10, duration: 5, geometry: {} }] };
  const pedir = async (falla: boolean) => {
    const vistos: Array<[string, string | null]> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (u: string, o?: RequestInit) => {
        vistos.push([new URL(u).host, new Headers(o?.headers).get('apikey')]);
        return falla && u.startsWith('https://propio.co')
          ? new Response('x', { status: 503 })
          : Response.json(bien);
      }),
    );
    const res = await app.fetch(
      new Request('https://api.domixmensajeria.com/api/ruta?a=3.8801,-77.0267&b=3.8900,-77.0100'),
      { ...ENV, OSRM_URL: 'https://propio.co/rutas/', SUPABASE_SERVICE_ROLE_KEY: 'k' },
      CTX,
    );
    return { vistos, cuerpo: await res.json() };
  };
  it('usa solo el de Domix, con su llave', async () => {
    const { vistos, cuerpo } = await pedir(false);
    expect(vistos).toEqual([['propio.co', 'k']]);
    expect(cuerpo).toEqual(bien);
  });
  it('si se cae pasa al público, sin mandarle la llave', async () => {
    expect((await pedir(true)).vistos).toEqual([
      ['propio.co', 'k'],
      ['router.project-osrm.org', null],
    ]);
  });
});

describe('ruta con parada', () => {
  it('pasa por la parada y suma los dos tramos', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('x', { status: 429 })),
    );
    const res = await get('/api/ruta?a=3.8801,-77.0267&b=3.8900,-77.0100&v=3.8750,-77.0000');
    const body = (await res.json()) as { routes: Array<{ geometry: { coordinates: number[][] } }> };
    expect(body.routes[0]?.geometry.coordinates).toHaveLength(3);
    expect((await get('/api/ruta?a=3.8801,-77.0267&b=3.8900,-77.0100&v=40,3')).status).toBe(400);
  });
});

describe('límite de uso', () => {
  it('devuelve 429 al superar el máximo por IP, sin afectar a otra IP', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('[]', { status: 200 })),
    );
    let last = 200;
    for (let i = 0; i < 155; i++) last = (await get(`/api/geocode?q=ab${i}`)).status;
    expect(last).toBe(429);
    expect((await get('/api/geocode?q=otro', '9.9.9.9')).status).toBe(200);
  });
});
